// Languages: the words tables and the SDK's words engine (Node), and on the board: each window's language from its
// menu, the default for new windows, and the pseudo language.
'use strict';
module.exports = T => {
  const { path, fs, ok, OUT, TESTS_DIR, BASE, boardUp, freeBoard, openSettings, lockBoard, unlockBoard, eventually, frameNamed, wordsOf, stubWeather, WX_AT } = T;
  const MINS = [1, 2, 3, 5, 10, 15];
  const NAMES = ['English', 'Español', 'Русский', 'Українська'], CODES = ['en', 'es', 'ru', 'uk'];
  // A window's frame name, its saved record, and whether it is up (the SDK's hello answered).
  const frameName = (p, ik) => { const f = frameNamed(p, ik); return f ? f.name() : null; };
  const instOf = (p, ik) => p.evaluate(ik => { const i = window.__board21.state.insts.get(ik); return i ? JSON.parse(JSON.stringify(i)) : null; }, ik);
  const up = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
  // Run fn in a window's page, found by its frame's name (with or without a language).
  const inWin = async (p, ik, fn, arg) => { let f = null; for (let i = 0; i < 60 && !(f = frameNamed(p, ik)); i++) await p.waitForTimeout(100); return f.evaluate(fn, arg); };
  // The board's own rows at the end of the window menu (after its last line), by label.
  const menuEnd = p => p.evaluate(() => { const k = Array.from(document.getElementById('menu').children); return k.slice(k.map(e => e.classList.contains('menu-sep')).lastIndexOf(true) + 1).map(e => (e.querySelector('.label') || e).textContent.trim()).join(' | '); });
  const openMenu = async (p, ik) => { await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForSelector('#menu.open'); };
  const flyout = p => p.evaluate(() => {
    const m = document.getElementById('menu'), f = document.getElementById('menu-sub'), row = m.querySelector('[data-act="lang"]');
    const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    return { open: f.classList.contains('open'), menuOpen: m.classList.contains('open'), expanded: row ? row.getAttribute('aria-expanded') : null, menu: box(m), sub: box(f), vw: innerWidth, vh: innerHeight,
      items: Array.from(f.querySelectorAll('[role="menuitemradio"]'), b => ({ label: b.textContent.trim(), lang: b.lang, id: b.dataset.id, checked: b.getAttribute('aria-checked'), tick: !!b.querySelector('svg.check') })) };
  });
  const choose = async (p, ik, code) => { await openMenu(p, ik); await p.click('#menu [data-act="lang"]'); await p.waitForSelector('#menu-sub.open'); await p.click(`#menu-sub [data-id="${code}"]`); };
  const words = (p, ik) => inWin(p, ik, () => Board21.__words());
  const clean = w => !!w && !w.missing.length && !w.fallback.length;
  // Setups a new window doesn't show: config and content as another tab sends them, at each content size. A config is
  // merged over the window's saved one, so the last Clock turns off the look and Quiz the one before it turned on.
  // at: the time of day it shows (hh, mm), fixed while it runs.
  const SETUPS = {
    stopwatch: [
      { what: 'the Lap list with 101 laps, stopped', config: { hundredths: true, laps: true, list: true, hide: false, record: false, goal: 'short' },
        data: { banked: 10100000, startedAt: null, laps: Array.from({ length: 101 }, (_, i) => (i + 1) * 100000) }, sizes: [[600, 380]] },
      { what: 'a run that missed the record', config: { hundredths: true, laps: true, list: false, hide: false, record: true, goal: 'short' },
        data: { banked: 48550, startedAt: null, laps: [], records: { short: 42100, long: null }, race: 'short' }, sizes: [[600, 380], [280, 200]] }],
    clock: [
      { what: 'Analog, Digital, and Date, the Teaching face, Time in words', config: { analog: true, digital: true, dateView: true, face: 'teaching', words: true }, sizes: [[600, 400]] },
      { what: 'Digital, choosing the time', config: { analog: false, digital: true, dateView: false }, data: { set: { at: 1356 } }, sizes: [[440, 200]] },
      { what: 'the LCD look and Quiz', config: { analog: true, digital: true, dateView: false, led: true, quiz: true }, sizes: [[300, 300]] },
      { what: 'Set the clock, with Choose the time', config: { analog: true, digital: true, dateView: false, led: false, quiz: false, setClock: true }, data: { set: { at: 1356 } }, sizes: [[520, 360], [360, 220]] },
      { what: 'Set the clock, with Time in words', config: { analog: true, digital: false, dateView: false, words: true, setClock: true }, sizes: [[100, 100], [400, 530]] },
      { what: 'Digital and Date', config: { analog: false, digital: true, dateView: true, led: false, quiz: false }, sizes: [[300, 300]] }].map(s => Object.assign(s, { at: [22, 36] })),
    calculator: [
      { what: 'History, In words, and Advanced keys', config: { history: true, words: true, advanced: true }, sizes: [[900, 600], [280, 400]],
        // (2 + 3 × 4 = 14 on the canvas and in words; History: 1,024 × 1, 10% of 50, and 2 + 3 × 4)
        data: { v: 2, expr: [{ n: '2' }, '+', { n: '3' }, '*', { n: '4' }], mode: 'done', pct: 'of', closed: 0,
          history: [{ expr: [{ n: '2' }, '+', { n: '3' }, '*', { n: '4' }], pct: 'of' }, { expr: [{ n: '10' }, '%of', { n: '50' }], pct: 'of' }, { expr: [{ n: '1024' }, '*', { n: '1' }], pct: 'of' }] } }],
    // check: a test of its own in the window, which answers { ok, what }.
    dice: [
      { what: 'Coin with 3 coins at 999,999 heads and 999,999 tails', config: { mode: 'coin', coinCount: 3 }, data: { coins: ['heads', 'tails', 'heads'], heads: 999999, tails: 999999 },
        check: () => { const c = document.getElementById('counts'), n = document.querySelectorAll('.coin').length; return { ok: n === 3 && !!c && /999,999.*999,999/.test(c.textContent), what: `3 coins and both counts at 999,999 (${n}; ${c && c.textContent})` }; } },
      { what: 'Coin with 3 coins before its first flip', config: { mode: 'coin', coinCount: 3 }, data: {},
        check: () => { const h = document.getElementById('hint'), px = h ? parseFloat(getComputedStyle(h).fontSize) : 0; return { ok: px >= 12 && !!h.textContent.trim(), what: `Tap to flip at ${px} px` }; } },
      { what: 'D20 with 3 dice and the total', config: { mode: 'd20', d20Count: 3, showTotal: true }, data: { d20: [7, 15, 3] },
        check: () => { const r = document.getElementById('readout'), t = r ? r.textContent.replace(/\s+/g, '') : ''; return { ok: t === '7+15+3=25', what: `7 + 15 + 3 = 25 under the D20s (${t})` }; } },
      // (300 × 200 is wide: Tap to roll has a column beside the D20)
      { what: 'D20 before its first roll', config: { mode: 'd20', d20Count: 1 }, data: {}, sizes: [[200, 160], [420, 380], [280, 480], [300, 200]],
        check: () => { const h = document.querySelector('#readout .hint'), n = window.__chance ? window.__chance.state().length : 0; return { ok: !!h && !!h.textContent.trim() && n === 1, what: `one D20 and Tap to roll (${n}; ${h && h.textContent})` }; } }
    ].map(s => Object.assign({ sizes: [[200, 160], [420, 380], [280, 480]] }, s)),
    weather: [
      { what: 'Large', config: {}, sizes: [[900, 560]] },
      { what: 'On a date, Jan 30, 2019', config: { date: '2019-01-30' }, sizes: [[480, 360], [900, 560]] },
      { what: 'Simple words', config: { date: null, simple: true }, sizes: [[260, 220]] }]
  };
  return [
  ['Languages: the Node check of every words table (tests/words.js)', async () => {
    const r = require('child_process').spawnSync(process.execPath, [path.join(TESTS_DIR, 'words.js')], { encoding: 'utf8', timeout: 60e3 });
    const m = /(\d+) passed, (\d+) failed/.exec(r.stdout || '');
    for (const line of String(r.stdout || '').split('\n').filter(l => /^FAIL /.test(l)).slice(0, 20)) console.log('   ' + line.trim());
    ok(r.status === 0 && m && +m[2] === 0 && +m[1] > 0, `tests/words.js: ${m ? `${m[1]} passed, ${m[2]} failed` : 'no result'}${!m ? ': ' + String(r.stderr || '').split('\n').slice(0, 4).join(' ') : ''}`);
  }],

  ['Languages: the Language row and its flyout, saved with the window, the default for new windows, two tabs, export and import, Lock, and the keyboard', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const B = (fn, arg) => page.evaluate(fn, arg);
    const ES = wordsOf('timer', 'es'), EN_TL = wordsOf('traffic-light', 'en'), RU_TL = wordsOf('traffic-light', 'ru');

    // 1. A Timer's menu: Zoom to fill, then Language with a globe and English, then Reset… and Close.
    await B(() => window.__board21.openWidget('timer')); await up(page, 'timer:1');
    await B(() => window.__board21.setRect('timer:1', { x: 200, y: 60, w: 400, h: 330 })); await page.waitForTimeout(300);
    await openMenu(page, 'timer:1');
    const row = await B(() => { const r = document.querySelector('#menu [data-act="lang"]'), v = r && r.querySelector('.value'), g = r && r.querySelector('.icon-slot svg');
      return r && { label: r.querySelector('.label').textContent, value: v && v.textContent, lang: v && v.lang, popup: r.getAttribute('aria-haspopup'), expanded: r.getAttribute('aria-expanded'), globe: !!g && /<circle cx="12" cy="12" r="9"/.test(g.innerHTML) && /M3 12h18/.test(g.innerHTML) }; });
    const end1 = await menuEnd(page);
    ok(end1 === 'Zoom to fill | Language | Pin… | Reset… | Close' && row && row.label === 'Language' && row.value === 'English' && row.lang === 'en' && row.popup === 'menu' && row.expanded === 'false' && row.globe,
      `a Timer’s menu ends Zoom to fill, Language, Pin…, Reset…, and Close; the row has the globe, “Language”, and English muted on its right (${end1}; ${JSON.stringify(row)})`);

    // 2. A tap on the row opens the four languages beside the menu, each in its own words, English checked.
    await page.click('#menu [data-act="lang"]'); await page.waitForSelector('#menu-sub.open'); await page.waitForTimeout(300);
    let fl = await flyout(page);
    ok(fl.open && fl.sub.l >= fl.menu.r && fl.items.map(i => i.label).join() === NAMES.join() && fl.items.map(i => i.lang).join() === CODES.join() &&
      fl.items.map(i => i.checked).join() === 'true,false,false,false' && fl.items[0].tick && !fl.items.slice(1).some(i => i.tick) && fl.expanded === 'true',
      `tapping Language opens English, Español, Русский, and Українська to the right of the menu, English checked (${JSON.stringify(fl)})`);
    await page.screenshot({ path: OUT + 'language-flyout.png' });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');

    // 3. A running Timer switched to Español: the menu closes, the window starts again in Spanish, still running.
    await inWin(page, 'timer:1', () => document.getElementById('go').click()); await page.waitForTimeout(400);
    const ends = (await B(() => window.__board21.state.data.get('timer:1'))).endsAt;
    await B(() => { window.__board21.state.wins.get('timer:1').iframe.dataset.old = '1'; });
    await choose(page, 'timer:1', 'es');
    const closed = await B(() => !document.getElementById('menu').classList.contains('open') && !document.getElementById('menu-sub').classList.contains('open'));
    ok(await eventually(async () => frameName(page, 'timer:1') === 'b21-board:timer:1;es') && await up(page, 'timer:1'), `(the Timer starts again as b21-board:timer:1;es: ${frameName(page, 'timer:1')})`);
    await page.waitForTimeout(400);
    const es = await inWin(page, 'timer:1', () => ({ language: Board21.language, context: Board21.context && Board21.context.language, name: window.name, html: document.documentElement.lang,
      chips: Array.from(document.querySelectorAll('#chips button[data-min]'), b => b.getAttribute('aria-label')).join(), go: document.getElementById('go').getAttribute('aria-label') }));
    const after = await B(() => ({ inst: window.__board21.state.insts.get('timer:1').language, data: window.__board21.state.data.get('timer:1'), fresh: !window.__board21.state.wins.get('timer:1').iframe.dataset.old,
      title: document.querySelector('.win[data-ikey="timer:1"] .win-label .name').textContent }));
    ok(closed && after.inst === 'es' && after.fresh && es.language === 'es' && es.context === 'es' && es.name === 'b21-board:timer:1;es' && es.html === 'es-US' &&
      es.chips === MINS.map(n => ES.t('chip.label', { n })).join() && es.go === ES.t('b21.pause') && after.data.endsAt === ends && after.title === 'Timer',
      `Español: the menu closes, the window starts again in Spanish (its name, Board21.language, and the context agree), still running, and its title bar stays “Timer” (${JSON.stringify({ es, after })})`);

    // 4. Its own language again: nothing starts again.
    await B(() => { window.__board21.state.wins.get('timer:1').iframe.dataset.old = '1'; });
    await choose(page, 'timer:1', 'es'); await page.waitForTimeout(600);
    ok(await B(() => !!window.__board21.state.wins.get('timer:1').iframe.dataset.old && !document.getElementById('menu').classList.contains('open')), 'choosing Español again closes the menu, and the window doesn’t start again');

    // 5. A second Timer opens in English.
    await B(() => window.__board21.openWidget('timer')); await up(page, 'timer:2');
    const t2 = await instOf(page, 'timer:2');
    ok(t2 && !('language' in t2) && frameName(page, 'timer:2') === 'b21-board:timer:2', `a second Timer opens in English: no language saved, frame b21-board:timer:2 (${frameName(page, 'timer:2')})`);

    // 6. Another tab of the board: Українська chosen there reaches this one.
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2); await up(p2, 'timer:1');
    await choose(p2, 'timer:1', 'uk');
    ok(await eventually(async () => frameName(page, 'timer:1') === 'b21-board:timer:1;uk'), `Українська chosen in another tab: this tab’s Timer follows (${frameName(page, 'timer:1')})`);
    await p2.close();

    // 7. A reload keeps both. Reset, then its Undo (Board history's Put back): still Українська.
    await page.reload(); await boardUp(page); await up(page, 'timer:1'); await up(page, 'timer:2');
    ok(frameName(page, 'timer:1') === 'b21-board:timer:1;uk' && frameName(page, 'timer:2') === 'b21-board:timer:2', `after a reload: Timer 1 in Українська, Timer 2 in English (${frameName(page, 'timer:1')}, ${frameName(page, 'timer:2')})`);
    await openMenu(page, 'timer:1'); await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]');
    const undo = page.locator('#toasts .toast', { hasText: 'was reset.' }).locator('button', { hasText: 'Undo' });
    await undo.waitFor({ timeout: 8000 }); await page.waitForTimeout(300); await undo.click();
    await page.waitForTimeout(1500); await up(page, 'timer:1');
    ok(await eventually(async () => frameName(page, 'timer:1') === 'b21-board:timer:1;uk') && (await instOf(page, 'timer:1')).language === 'uk',
      `Reset, then its Undo: the window comes back in Українська (${frameName(page, 'timer:1')}, ${(await instOf(page, 'timer:1')).language})`);

    // 8. Settings › Classroom › Default widget language, the first row: English, then Русский.
    await openSettings(page);
    const first = await B(() => { const h = Array.from(document.querySelectorAll('#settings .sheet-body > h3')).find(e => e.textContent === 'Classroom'), r = h && h.nextElementSibling;
      return r && { label: r.querySelector('.lbl').textContent, value: r.querySelector('.v').textContent, act: r.dataset.val }; });
    ok(first && first.label === 'Default widget language' && first.value === 'English' && first.act === 'widget-language', `Settings › Classroom: the first row is Default widget language, English (${JSON.stringify(first)})`);
    await openSettings(page, ['widget-language']);
    const grp = await B(() => { const g = document.getElementById('grp-widget-language');
      return { hint: g.querySelector('.hint').textContent, cards: Array.from(g.querySelectorAll('.lang-opt'), c => ({ b: c.querySelector('b').textContent, lang: c.querySelector('b').lang, small: c.querySelector('small') ? c.querySelector('small').textContent : null, checked: c.getAttribute('aria-checked') })),
        group: g.querySelector('[role="radiogroup"]').getAttribute('aria-label') }; });
    ok(grp.hint === 'New windows start in this language.' && grp.cards.map(c => c.b).join() === NAMES.join() && grp.cards.map(c => c.lang).join() === CODES.join() &&
      grp.cards.map(c => c.small).join() === ',Spanish,Russian,Ukrainian' && grp.cards[0].small === null && grp.cards[0].checked === 'true' && grp.group === 'Default widget language',
      `open: “New windows start in this language.”, four cards in their own words, Spanish, Russian, and Ukrainian under the last three (${JSON.stringify(grp)})`);
    await page.click('#settings [data-act="widget-language"][data-val="ru"]');
    ok(await eventually(() => B(() => window.__board21.state.settings.widgetLanguage === 'ru' && document.querySelector('#settings [data-val="widget-language"] .v').textContent === 'Русский')),
      'Русский chosen: the setting is saved, and the row reads Русский');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // 9. A new Traffic Light opens in Русский; its title bar stays English. A widget with no languages stays English.
    await B(() => window.__board21.openWidget('traffic-light')); await up(page, 'traffic-light:1');
    await B(() => window.__board21.setRect('traffic-light:1', { x: 700, y: 60, w: 220, h: 420 })); await page.waitForTimeout(300);
    const red = await inWin(page, 'traffic-light:1', () => document.querySelector('.lamp.red').getAttribute('aria-label'));
    await inWin(page, 'traffic-light:1', () => document.querySelector('.lamp.red').click());
    const said = await eventually(async () => await B(() => document.querySelector('.win[data-ikey="traffic-light:1"] .sub').textContent) === EN_TL.t('red'));
    ok(said && (await instOf(page, 'traffic-light:1')).language === 'ru' && red === RU_TL.t('red'),
      `a new Traffic Light opens in Русский, its red lamp named ${RU_TL.t('red')}; tapped, its title bar says ${EN_TL.t('red')} (${red})`);
    // Following the running Timer, a color tapped stays through a switch of language (the window starts again).
    const lamp = () => inWin(page, 'traffic-light:1', () => (document.querySelector('.lamp.on') || { dataset: {} }).dataset.c || null);
    await openMenu(page, 'traffic-light:1'); await page.click('#menu [data-act="widget"][data-id="follow"]');
    const follows = await eventually(async () => await lamp() === 'green');
    await inWin(page, 'traffic-light:1', () => document.querySelector('.lamp.red').click());
    const tapped = await eventually(async () => await lamp() === 'red');
    await choose(page, 'traffic-light:1', 'es');
    ok(follows && tapped && await eventually(async () => frameName(page, 'traffic-light:1') === 'b21-board:traffic-light:1;es') && await up(page, 'traffic-light:1') &&
      await eventually(async () => await lamp() === 'red') && (await page.waitForTimeout(1200), await lamp()) === 'red' &&
      await B(() => document.querySelector('.win[data-ikey="traffic-light:1"] .sub').textContent) === EN_TL.t('red'),
      `following the running Timer, red tapped stays red when the Traffic Light switches to Español (${follows}, ${tapped}, ${await lamp()})`);
    // A widget with no languages: the SDK Playground, which lists none.
    const plain = await B(() => { const w = window.__board21.catalog().find(w => !w.external && !w.dev && w.languages.length < 2); return w && { id: w.id, name: w.name }; });
    const pk = plain.id + ':1';
    await B(id => window.__board21.openWidget(id), plain.id); await up(page, pk);
    await openMenu(page, pk);
    const none = { inst: await instOf(page, pk), row: await page.locator('#menu [data-act="lang"]').count(), name: frameName(page, pk) };
    await page.keyboard.press('Escape');
    ok(!('language' in none.inst) && none.row === 0 && none.name === 'b21-board:' + pk, `${plain.name}, which has no languages: none saved, no Language row, and a plain frame name (${JSON.stringify({ row: none.row, name: none.name })})`);

    // 10. Timer 2 closed, then opened again from the Widget Picker: it keeps its English.
    await B(() => window.__board21.closeWin('timer:2')); await page.waitForTimeout(400);
    await page.click('.picker-btn.left'); await page.click('#panel [data-widget="timer"]'); await up(page, 'timer:2');
    ok(!('language' in (await instOf(page, 'timer:2'))) && frameName(page, 'timer:2') === 'b21-board:timer:2', `Timer 2 opened again from the Widget Picker keeps its English (${frameName(page, 'timer:2')})`);

    // 11. Words the board shows that a teacher or student wrote are kept from the browser's translation.
    await page.click('.picker-btn.left'); await page.click('[data-ctl="pages"]'); await page.waitForSelector('#pages-menu.open');
    const tr = await B(() => ({ sub: document.querySelector('.win[data-ikey="traffic-light:1"] .win-label .sub').getAttribute('translate'),
      pages: Array.from(document.querySelectorAll('#pages-menu .page-item .label'), l => l.getAttribute('translate')) }));
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    ok(tr.sub === 'no' && tr.pages.length && tr.pages.every(t => t === 'no'), `translate="no" on a title bar’s status and on the page names in the Pages menu (${JSON.stringify(tr)})`);

    // 12. Export and import carry each window's language, and the default widget language.
    const exp = await B(async () => ({ full: await window.__board21.buildExport('full'), tpl: await window.__board21.buildExport('template') }));
    const langOf = (e, w, n) => { const i = e.instances.find(x => x.widgetId === w && x.instance === n); return i ? i.language || 'en' : null; };
    ok(langOf(exp.full, 'timer', 1) === 'uk' && langOf(exp.full, 'traffic-light', 1) === 'es' && !exp.full.instances.filter(i => i.widgetId === plain.id || (i.widgetId === 'timer' && i.instance === 2)).some(i => 'language' in i) &&
      exp.full.widgetLanguage === 'ru' && langOf(exp.tpl, 'timer', 1) === 'uk' && langOf(exp.tpl, 'traffic-light', 1) === 'es',
      `a full backup and a template keep each window’s language (none for English), and the backup the default widget language (${JSON.stringify(exp.full.instances.map(i => [i.widgetId, i.instance, i.language]))}; ${exp.full.widgetLanguage})`);
    await openSettings(page, ['widget-language']); await page.click('#settings [data-act="widget-language"][data-val="en"]');
    await eventually(() => B(() => window.__board21.state.settings.widgetLanguage === 'en')); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    fs.writeFileSync(OUT + 'languages-backup.21board', JSON.stringify(exp.full));
    const before = new Set(await B(() => Array.from(window.__board21.state.insts.keys())));
    await page.setInputFiles('#import-input', OUT + 'languages-backup.21board');
    const sub = (await page.locator('#modal.open .btn', { hasText: 'Replace this page' }).innerText()).replace(/\s+/g, ' ');
    await page.locator('#modal.open .btn', { hasText: 'Add to this page' }).click();
    await page.locator('#toasts .toast', { hasText: /^Added \d+ windows?\./ }).first().waitFor();
    await page.waitForTimeout(1200);
    const added = (await B(() => Array.from(window.__board21.state.insts.entries(), ([k, i]) => [k, i.widgetId, i.language || 'en']))).filter(([k]) => !before.has(k));
    const addedLangs = w => added.filter(a => a[1] === w).map(a => a[2]).sort().join();
    ok(/So is the default widget language\./.test(sub) && addedLangs('timer') === 'en,uk' && addedLangs('traffic-light') === 'es' && await B(() => window.__board21.state.settings.widgetLanguage) === 'en' &&
      await eventually(async () => added.filter(a => a[2] !== 'en').every(a => frameName(page, a[0]) === `b21-board:${a[0]};${a[2]}`)),
      `Import: Replace says “So is the default widget language.”; Add opens the windows in the file’s languages, and the default stays English (${sub}; ${JSON.stringify(added)})`);
    // A stored default that isn't one of the four reads as English in Settings, and goes into a backup as English too.
    const junk = await B(async () => { const s = window.__board21.state, was = s.settings; s.settings = Object.assign({}, was, { widgetLanguage: 'xx' });
      try { return (await window.__board21.buildExport('full')).widgetLanguage; } finally { s.settings = was; } });
    ok(junk === 'en', `a stored default widget language that isn’t one of the four is exported as English (${junk})`);

    // 13. Locked from another tab with the flyout open: both close. Locked, no Language row. Unlocked with the menu open:
    // the row is back, and the flyout stays closed.
    const p3 = await ctx.newPage(); p3.on('pageerror', e => errors.push('tab 3: ' + e.message));
    await p3.goto(BASE); await boardUp(p3);
    await openMenu(page, 'timer:1'); await page.click('#menu [data-act="lang"]'); await page.waitForSelector('#menu-sub.open');
    await lockBoard(p3, 'widgets');
    ok(await eventually(() => B(() => !document.getElementById('menu').classList.contains('open') && !document.getElementById('menu-sub').classList.contains('open'))), 'locked from another tab: the menu and its flyout close');
    await openMenu(page, 'timer:1');
    const lockedRow = await page.locator('#menu [data-act="lang"]').count();
    await unlockBoard(p3);
    ok(lockedRow === 0 && await eventually(async () => await page.locator('#menu.open [data-act="lang"]').count() === 1) && !(await flyout(page)).open,
      `locked, the menu has no Language row; unlocked with it open, the row is back and the flyout stays closed (${lockedRow})`);
    await page.keyboard.press('Escape'); await p3.close();

    // 14. The keyboard: Enter on the name, down to Language, Enter, the arrows, Escape twice; then English with Enter.
    const focus = () => B(() => { const a = document.activeElement; return a ? (a.closest('#menu-sub') ? 'sub:' + a.dataset.id : a.closest('#menu') ? 'menu:' + (a.dataset.act === 'lang' ? 'lang' : a.dataset.act) : a.classList.contains('win-label') ? 'name:' + a.closest('.win').dataset.ikey : a.tagName) : null; });
    const toLang = async () => { for (let i = 0; i < 30 && await focus() !== 'menu:lang'; i++) await page.keyboard.press('ArrowDown'); };
    await page.focus('.win[data-ikey="timer:1"] .win-label'); await page.keyboard.press('Enter'); await page.waitForSelector('#menu.open');
    await toLang();
    const keys = [await focus()];
    await page.keyboard.press('Enter'); await page.waitForTimeout(200); keys.push(await focus(), (await flyout(page)).open);
    await page.keyboard.press('ArrowDown'); keys.push(await focus());
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(100); keys.push(await focus(), (await flyout(page)).open);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200); keys.push(await focus(), (await flyout(page)).open);
    await page.keyboard.press('Escape'); await page.waitForTimeout(100); keys.push(await focus(), (await flyout(page)).open, (await flyout(page)).menuOpen);
    await page.keyboard.press('Escape'); await page.waitForTimeout(100); keys.push(await focus(), (await flyout(page)).menuOpen);
    ok(keys.join() === 'menu:lang,sub:uk,true,sub:en,menu:lang,false,sub:uk,true,menu:lang,false,true,name:timer:1,false',
      `the keyboard: Enter opens the flyout at Українська, ArrowDown moves, ArrowLeft closes it on the row, ArrowRight opens it, Escape closes only it, then the menu (${keys.join()})`);
    await page.keyboard.press('Enter'); await page.waitForSelector('#menu.open'); await toLang();
    await page.keyboard.press('Enter'); await page.waitForTimeout(200); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    ok(await eventually(async () => frameName(page, 'timer:1') === 'b21-board:timer:1') && !('language' in (await instOf(page, 'timer:1'))) && await focus() === 'name:timer:1',
      `English chosen with Enter: the window starts again in English, nothing saved, the keyboard on its name (${frameName(page, 'timer:1')}; ${await focus()})`);

    // 15. Near the board's right edge, the flyout opens on the menu's left, on screen. (At Size 70% the menu opens under
    // the window's name, so it is at the edge too.)
    await B(() => window.__board21.setBoardScale(0.7)); await page.waitForTimeout(400);
    await B(() => window.__board21.setRect('timer:1', { x: innerWidth / 0.7 - 410, y: 60, w: 400, h: 330 })); await page.waitForTimeout(400); await up(page, 'timer:1');
    await openMenu(page, 'timer:1'); await page.click('#menu [data-act="lang"]'); await page.waitForSelector('#menu-sub.open'); await page.waitForTimeout(300);
    fl = await flyout(page);
    ok(fl.sub.r <= fl.menu.l + 0.5 && fl.sub.l >= 0 && fl.sub.t >= 0 && fl.sub.r <= fl.vw && fl.sub.b <= fl.vh, `at the right edge the flyout opens on the menu’s left, fully on screen (${JSON.stringify({ menu: fl.menu, sub: fl.sub })})`);
    await page.screenshot({ path: OUT + 'language-flyout-edge.png' });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    // At Size 200%, the menu in two columns: the flyout beside it, as compact and tight as the menu, fully on screen. (A
    // Calendar's menu is long enough for two columns.)
    await B(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(400);
    await B(() => window.__board21.openWidget('calendar')); await up(page, 'calendar:1');
    await B(() => window.__board21.setRect('calendar:1', { x: 10, y: 10, w: 300, h: 250 })); await page.waitForTimeout(400); await up(page, 'calendar:1');
    await openMenu(page, 'calendar:1'); await page.click('#menu [data-act="lang"]'); await page.waitForSelector('#menu-sub.open'); await page.waitForTimeout(300);
    fl = await flyout(page);
    const cls = await B(() => ['menu', 'menu-sub'].map(id => ['compact', 'tight', 'cols'].filter(c => document.getElementById(id).classList.contains(c)).join(' ')));
    ok(cls[0] === 'compact tight cols' && cls[1] === 'compact tight' && (fl.sub.l >= fl.menu.r - 0.5 || fl.sub.r <= fl.menu.l + 0.5) && fl.sub.l >= 0 && fl.sub.t >= 0 && fl.sub.r <= fl.vw && fl.sub.b <= fl.vh,
      `at Size 200%, beside the menu in two columns, as compact and tight, fully on screen (${JSON.stringify({ cls, menu: fl.menu, sub: fl.sub })})`);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await B(() => window.__board21.setBoardScale(1)); await page.waitForTimeout(300);

    // 16. No page errors, and every window found all its words.
    const ws = {};
    for (const ik of await B(() => Array.from(window.__board21.state.wins.keys()))) ws[ik] = await words(page, ik);
    ok(Object.values(ws).every(clean), `every window found all its words (${JSON.stringify(ws)})`);

    // 17. A page deleted: the toast that names it is kept from the browser's translation too.
    await B(() => window.__board21.pages.create({ end: true, name: 'Spelling' })); await page.waitForTimeout(700);
    await B(() => { window.__board21.pages.remove(); });
    await page.locator('#modal.open .btn', { hasText: 'Delete page' }).click();
    const gone = page.locator('#toasts .toast', { hasText: 'Spelling' });
    await gone.waitFor({ timeout: 8000 });
    ok(await gone.getAttribute('translate') === 'no', `translate="no" on the toast that names a deleted page (${(await gone.innerText()).replace(/\s+/g, ' ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Languages: every converted widget in the pseudo language and in Russian from its menu, inside the board: no English left, its words, its menu in English, and nothing cut off', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // (Weather's sites answer from tests/fixtures/weather/, and its part runs at their moment, WX_AT: Mon Nov 23, 11:50 AM
    // in Wheeling. So it draws the same day, hour, sky, and What to wear on every run.)
    await stubWeather(ctx);
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const B = (fn, arg) => page.evaluate(fn, arg);
    await B(() => window.__board21.openWidget('timer')); await up(page, 'timer:1');
    await B(() => window.__board21.pseudo && window.__board21.pseudo('timer:1', true)); await page.waitForTimeout(800);
    ok(frameName(page, 'timer:1') === 'b21-board:timer:1' && await B(() => typeof window.__board21.pseudo) === 'function', `with Developer mode off, the pseudo language does nothing (${frameName(page, 'timer:1')})`);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // Every built-in widget with a words.js in its folder, as tests/words.js finds them.
    const cat = await B(() => window.__board21.catalog().filter(w => !w.external).map(w => ({ id: w.id, win: w.win, languages: w.languages })));
    const conv = cat.filter(w => fs.existsSync(path.join(TESTS_DIR, '..', 'widgets', w.id, 'words.js')));
    const ATTRS = [['data-t', null], ['data-t-aria-label', 'aria-label'], ['data-t-title', 'title'], ['data-t-placeholder', 'placeholder'], ['data-t-alt', 'alt'], ['data-t-aria-description', 'aria-description']];
    const rows = ik => B(ik => { const w = window.__board21.state.wins.get(ik), one = i => [i.label, ...(i.choices || []).map(c => c.label), ...(i.swatches || []).map(c => c.label)];
      return w ? w.menuItems.flatMap(i => i.separator ? ['—'] : one(i)) : null; }, ik);
    for (const { id, win: w, languages } of conv) {
      const ik = id + ':1';
      if (id === 'weather') await page.clock.setFixedTime(WX_AT);
      if (!(await B(ik => window.__board21.state.wins.has(ik), ik))) { await B(id => window.__board21.openWidget(id), id); await up(page, ik); }
      const sizes = [[w.width, w.aspectRatio ? w.width / w.aspectRatio : w.height], [w.minWidth, w.minHeight]];
      const at = async ([cw, ch]) => { await B(([ik, r]) => window.__board21.setRect(ik, r), [ik, { x: 120, y: 60, w: Math.round(cw), h: Math.round(ch) + 40 }]); await page.waitForTimeout(500); };
      await at(sizes[0]); await page.waitForTimeout(300);
      const en = await rows(ik);
      ok(languages.join() === CODES.join(), `${id} lists English, Spanish, Russian, and Ukrainian (${languages.join()})`);
      // The pseudo language: every word from its table, nothing cut off.
      await B(ik => window.__board21.pseudo(ik, true), ik);
      ok(await eventually(async () => frameName(page, ik) === `b21-board:${ik};qps`) && await up(page, ik), `${id}: the pseudo language starts it again as b21-board:${ik};qps (${frameName(page, ik)})`);
      for (const s of sizes) {
        await at(s);
        const a = await inWin(page, ik, () => ({ html: document.documentElement.lang, size: innerWidth + ' × ' + innerHeight, audit: Board21.__audit(), words: Board21.__words() }));
        ok(a.html === 'en-XA' && !a.audit.missed.length && !a.audit.cut.length && clean(a.words), `${id} at ${a.size} in the pseudo language: no English left, nothing cut off, and no word missing (${JSON.stringify(a)})`);
      }
      // Русский from its menu, which ends the pseudo language: its words in Russian, its menu still English, nothing cut off.
      await at(sizes[0]);
      await openMenu(page, ik);
      if (!(await page.locator('#menu [data-act="lang"]').count())) { await page.keyboard.press('Escape'); ok(false, `${id} has a Language row in its menu`); if (id === 'weather') await page.clock.setSystemTime(new Date()); continue; }
      await page.keyboard.press('Escape');
      await choose(page, ik, 'ru');
      ok(await eventually(async () => frameName(page, ik) === `b21-board:${ik};ru`) && await up(page, ik) && (await instOf(page, ik)).language === 'ru', `${id}: Русский from its menu starts it again as b21-board:${ik};ru (${frameName(page, ik)})`);
      const RU = wordsOf(id, 'ru');
      for (const s of sizes) {
        await at(s);
        const a = await inWin(page, ik, ATTRS => ({ html: document.documentElement.lang, language: Board21.language, size: innerWidth + ' × ' + innerHeight, audit: Board21.__audit(), words: Board21.__words(),
          shown: Array.from(document.querySelectorAll('*')).flatMap(el => ATTRS.filter(([d]) => el.hasAttribute(d)).map(([d, to]) => [el.getAttribute(d), to ? el.getAttribute(to) : el.textContent])) }), ATTRS);
        const wrong = a.shown.filter(([k, v]) => v !== RU.t(k));
        ok(a.html === 'ru-RU' && a.language === 'ru' && !a.audit.cut.length && clean(a.words) && !wrong.length,
          `${id} at ${a.size} in Русский: every word from its table in Russian (${a.shown.length}), nothing cut off, and no word missing (${JSON.stringify({ wrong, cut: a.audit.cut, words: a.words })})`);
      }
      await page.waitForTimeout(300);
      await openMenu(page, ik);
      const val = await B(() => document.querySelector('#menu [data-act="lang"] .value').textContent);
      await page.keyboard.press('Escape');
      const ru = await rows(ik);
      ok(val === 'Русский' && JSON.stringify(ru) === JSON.stringify(en), `${id} in Русский: its Language row says so, and its own menu rows stay English (${val}; ${JSON.stringify(ru)})`);
      // Its SETUPS, in Русский and then in the pseudo language: nothing cut off, no word missing, and in the pseudo
      // language no English left.
      for (const lang of SETUPS[id] ? ['ru', 'qps'] : []) {
        if (lang === 'qps') {
          await B(ik => window.__board21.pseudo(ik, true), ik);
          ok(await eventually(async () => frameName(page, ik) === `b21-board:${ik};qps`) && await up(page, ik), `${id}: the pseudo language again, for its setups (${frameName(page, ik)})`);
        }
        for (const s of SETUPS[id]) {
          if (s.at) await page.clock.setFixedTime(new Date(2026, 10, 20, s.at[0], s.at[1]));
          await B(async ([ik, s]) => {
            const w = window.__board21.state.wins.get(ik), F = w.iframe.contentWindow.Board21, c = Object.assign({}, window.__board21.state.conf.get(ik) || {}, s.config), d = s.data || {};
            await F.saveConfig(c); w.post('config', { config: c, reason: 'remote' });
            await F.save(d); w.post('data', { data: d, reason: 'remote' });
          }, [ik, Object.assign({}, s, { check: null })]);
          for (const sz of s.sizes) {
            await at(sz);
            const a = await inWin(page, ik, () => ({ html: document.documentElement.lang, size: innerWidth + ' × ' + innerHeight, audit: Board21.__audit(), words: Board21.__words() }));
            ok((lang === 'ru' || !a.audit.missed.length) && !a.audit.cut.length && clean(a.words),
              `${id}, ${s.what}, at ${a.size} in ${lang === 'ru' ? 'Русский' : 'the pseudo language'}: ${lang === 'ru' ? '' : 'no English left, '}nothing cut off, and no word missing (${JSON.stringify(a)})`);
            if (s.check) { const c = await inWin(page, ik, s.check); ok(c.ok, `${id}, ${s.what}, at ${a.size} in ${lang === 'ru' ? 'Русский' : 'the pseudo language'}: ${c.what}`); }
          }
          if (s.at) await page.clock.setSystemTime(new Date());
        }
      }
      if (id === 'weather') await page.clock.setSystemTime(new Date());
    }
    if (errors.length) ok(false, 'no page or console errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // The board's own words in the pseudo language (design §3.5, §11.4). Developer mode on, __board21.boardPseudo(true),
  // then each scene a teacher opens: in each, any Latin word of two or more letters outside ［ ］ is English left as a
  // literal. Names are allowed as whole phrases: a page's, a device's, a pin's, a district app's (21Sketch), 21Board,
  // Google Drive, and the test's own words. More are allowed only exactly, where they show: a widget's name as the whole
  // text of a title bar, a Widget Picker tile, a row of Settings › Windows, or Board history's map, as a window's or a
  // tile's name for a screen reader, or before a status line's dot (Timer · ［…］); a font or license name in About; a
  // language's own name on an element marked with that language; a Widget Picker tile's tooltip as registry.js gives it;
  // a test widget's name, as it was uploaded; and a time or date as the browser writes it (8:10 PM, Dec 6, Sun, Dec 6). A
  // license's own text is skipped. Each scene is tagged with the phase 5 chunk that moves its words. PSEUDO_LANDED is the
  // last chunk on main, and PSEUDO_UPTO=N overrides it: those chunks' scenes must be clean, and the later ones only list
  // what's left. Cut-offs are warnings for now. At the end, nothing saved may hold the pseudo language: the board saves
  // keys and data, never the words it shows. tests/output/board-pseudo.json keeps every finding, and PSEUDO_SHOTS=folder
  // saves a screenshot of each part as it's checked. The pseudo language can't reach the note once 21Board has updated,
  // sw.js's offline pages, or the start-up card. tools/words.js and the Updating and Offline suites check their words.
  ['Languages: the board’s own words in the pseudo language', async (browser) => {
    // The chunks landed on main. Each drop sets it to its last chunk: 2, then 6, then 9, then 10.
    const PSEUDO_LANDED = 10;
    const { DRIVE_PICK, CLOCK, STORAGE_FAULTS, fillNote, linkFolder, deploy, marked, updateCheck, UPDATE_WAITS, driveDevice, nameDevice, syncWaits, addNote, seedFolder, deliver, syncNow,
      setupStep, drawPic, sendFiles, picFile } = T;
    const env = process.env.PSEUDO_UPTO, UPTO = env == null || env === '' ? PSEUDO_LANDED : Number(env);
    if (!Number.isInteger(UPTO) || UPTO < 0 || UPTO > 10) { ok(false, `PSEUDO_UPTO is a chunk from 0 to 10 (it is ${env})`); return; }
    // Settings' groups, by key, and its sections, by their English heading: the chunk that moves their words. A group
    // or section not listed here is chunk 10's, the last. Board history's rows in Classroom and Advanced wait for chunk 8,
    // so they are a part of their own (HISTORY_ROWS).
    const GROUP_CHUNK = { pinned: 2, 'widget-language': 3, saved: 3, bg: 3, advanced: 6, about: 3, 'code-license': 3, 'docs-license': 3 };
    const SECTION_CHUNK = { 'the top': 9, 'Board Sync': 6, Classroom: 4, 'This page': 3, Appearance: 3, 'Advanced and About': 3 };
    const HISTORY_ROWS = ['.row:has(> [data-act="hist-open"])', 'h4:has(+ .row [data-act="hist-every"])', '.row:has([data-act="hist-every"])', '.row:has([data-act="hist-delete"])'];
    // The test's own words: a note's text, a page's name, the files it imports, a pin's name, this device's name, a
    // version's name, and a folder's.
    const NOTE = 'Ten words to learn', PAGE2 = 'Spelling', FILES = ['board-pseudo-full', 'board-pseudo-template'], PIN = 'Morning work', DEVICE = 'Room 12 board', VERSION = 'Friday setup', FOLDER = 'Room 6';
    // Where a widget's name shows on its own, as an element's whole text (a number may follow it): a title bar, a
    // Widget Picker tile, a row of Settings › Windows, Board history's map. Many names are plain words (Notes, Clock,
    // Dice), so they are allowed only there. And the font and license names About keeps as written (inventory: "Never
    // translated").
    const NAME_SPOTS = '.win-label .name, .widget-tile .widget-name, .inst .meta b, .minimap text';
    const NOT_WORDS = ['Apache 2.0', 'CC BY 4.0', 'SIL Open Font License 1.1', 'Inter', 'Excalifont', 'Crayon Libre', 'CC0 1.0', 'MIT', 'Unicode License v3'];
    const TOAST = '#toasts .toast:not(.out):last-child';
    const SHOTS = process.env.PSEUDO_SHOTS;
    let shot = 0;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(DRIVE_PICK);   // (Board Sync's set-up can open, and a folder can be linked)
    await ctx.addInitScript(STORAGE_FAULTS);   // (saving can fail, for "Not saved")
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const B = (fn, arg) => page.evaluate(fn, arg);
    const esc = async (n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(120); } };
    await B(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));

    // Every finding, by scene, in the order the scenes first open.
    const scenes = new Map();
    let lastLook = Date.now();
    // One part of a scene: its elements (sel, or a Settings section by number), less skip (a widget's own menu rows,
    // a title bar's status). Its English, and what's cut off. pg: another tab (kiosk mode, a release under test).
    const look = async (name, chunk, part, pg = page) => {
      const r = await pg.evaluate(([part, own, spots, notWords]) => {
        const B21 = window.__board21, S = B21.state;
        let els = part.sel ? Array.from(document.querySelectorAll(part.sel)) : [];
        if (part.section != null) {   // (Settings: the rows from one heading, or the gap before Advanced, to the next)
          let i = 0; els = [];
          for (const c of document.querySelector('#settings .sheet-body').children) {
            if ((c.tagName === 'H3' || c.classList.contains('gap')) && c.previousElementSibling) i++;
            if (i === part.section) els.push(c);
          }
        }
        const shown = e => e && (getComputedStyle(e).display === 'contents' ? shown(e.parentElement) : e.checkVisibility({ visibilityProperty: true }));
        els = els.filter(shown);
        // (A part of Settings is scrolled to the top of the column it's in, the list or a group's, so its screenshot shows
        // it. Its words don't change. The sheet is drawn zoomed by --ui, as Settings' own scrolling allows for.)
        const sheet = els[0] && els[0].closest('.sheet-body, .level-body'), zoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
        if (sheet) sheet.scrollTop += (els[0].getBoundingClientRect().top - sheet.getBoundingClientRect().top) / zoom - 8;
        // The names allowed outside ［ ］ as whole phrases, longest first. Names only: a phrase that is also plain
        // English (a widget's name or tooltip, a month, "English") is allowed only exactly, where it shows (below).
        const names = new Set(['21Board', 'Google Drive'].concat(own));
        const widgets = B21.catalog(), byId = new Map(widgets.map(w => [w.id, w]));
        const widgetNames = new Set(widgets.filter(w => !w.dev).map(w => w.name));
        for (const n of widgetNames) if (/\d/.test(n)) names.add(n);   // (a district app's name, such as 21Sketch, anywhere)
        for (const w of widgets) if (w.dev) names.add(w.name);   // (a widget under test: its saved name, with “ (test)”, is data)
        for (const p of B21.pages.info.values()) if (p && p.name) names.add(p.name);
        if (S.board && S.board.name) names.add(S.board.name);
        const L = B21.link;
        for (const n of Object.values(L.names())) names.add(n);
        if (L.st && L.st.device && L.st.device.label) names.add(L.st.device.label);
        for (const e of S.pins.values()) if (e && e.inst && e.inst.name) names.add(e.inst.name);
        const res = Array.from(names).filter(Boolean).sort((a, b) => b.length - a.length)
          .map(n => new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'));
        // Exactly, where they show. A time or a date as the browser writes it in en-US, in the board's three forms
        // (phase 5 doesn't change the date code): 8:10 PM, Dec 6, and Sun, Dec 6.
        const months = Array.from({ length: 12 }, (_, k) => new Date(2026, k, 1).toLocaleDateString('en-US', { month: 'short' }));
        const days = Array.from({ length: 7 }, (_, k) => new Date(2026, 0, 4 + k).toLocaleDateString('en-US', { weekday: 'short' }));
        const WHEN = new RegExp(`(?<![\\p{L}\\p{N}])(?:(?:(?:${days.join('|')}), )?(?:${months.join('|')}) \\d{1,2}|\\d{1,2}:\\d{2} ?[AP]M)(?![\\p{L}\\p{N}])`, 'gu');
        // A language's own name, on an element marked with that language. And a Widget Picker tile's tooltip, as
        // registry.js gives it (registry.js stays as it is in phase 5): its name, then what the widget does.
        const OWN = { en: 'English', es: 'Español', ru: 'Русский', uk: 'Українська' };
        const ownName = e => e.hasAttribute('lang') && OWN[e.getAttribute('lang')] === e.textContent.trim();

        const tip = (e, a, v) => {
          const w = e.matches('.widget-tile[data-widget]') && byId.get(e.dataset.widget);
          if (!w || w.dev) return false;   // (a widget under test: the board writes what it does)
          const about = w.description && w.description !== w.name ? w.description : '';
          return a === 'title' ? v === (about ? `${w.name}\n${about}` : w.name) : a === 'aria-description' && !!about && v === about;
        };
        // What a screen reader calls a window or a Widget Picker tile: its widget's name (a pinned window's: the pin's
        // name, then the widget's). And a pinned tile's description and tooltip: the widget's name, under the pin's.
        const isName = v => widgetNames.has(v.replace(/\s+\d+$/, ''));
        const nameAttr = (e, a, v) => (a === 'aria-label' && e.matches('.win, .widget-tile') && v.split(', ').every(x => isName(x) || names.has(x)))
          || (a === 'aria-description' && e.matches('[data-pin]') && isName(v))
          || (a === 'title' && e.matches('[data-pin]') && v.split('\n').every(x => isName(x) || names.has(x)));
        // A widget's name as the whole text of a spot where names show (a number may follow), and a font or license name
        // as the whole text of its own element in About.
        const spotName = e => e.matches(spots) && isName(e.textContent.trim());
        // And a widget's name before a status line's dot, the status itself in ［ ］: "Timer · ［Open］" in Settings › Pinned.
        const dotName = l => /\s·$/.test(l) && isName(l.replace(/\s·$/, ''));
        const notWord = e => !e.children.length && notWords.includes(e.textContent.trim()) && !!e.closest('#grp-about');
        // A window's line in a version, as it was saved: data, in the words of the day it was saved.
        const lines = new Set(((B21.history && B21.history.metas) || []).flatMap(m => Object.values(m.wins || {}).map(w => w[5]).filter(Boolean)));
        const savedLine = e => !e.children.length && !!e.closest('#history-detail .inst .meta') && lines.has(e.textContent.trim());
        // The SDK's auditText: rows inside rows go first. What's left, line by line, less the names.
        const english = [];
        const check = text => {
          let s = String(text), was;
          do { was = s; s = s.replace(/［[^［］]*］/g, '\n'); } while (s !== was);
          for (const line of s.replace(/［[^］]*$/, '\n').split('\n')) {
            const l = line.replace(/\s+/g, ' ').trim();
            if (!l || dotName(l)) continue;
            if (/[A-Za-zÀ-ɏ]{2,}/.test(res.reduce((t, re) => t.replace(re, ' '), l.replace(WHEN, ' ')))) english.push(l);
          }
        };
        const skipSel = [part.skip, '.license-text > :not(.hint)'].filter(Boolean).join(', ');   // (a license's own text stays as written)
        const skip = els.flatMap(e => (e.matches(skipSel) ? [e] : []).concat(Array.from(e.querySelectorAll(skipSel))));
        const all = els.flatMap(e => [e, ...e.querySelectorAll('*')]).filter(e => !skip.some(s => s.contains(e)) && shown(e));
        // Cut off: as the SDK's audit, an element with letters of its own that's wider or taller than its box, or past
        // the window, outside anything that scrolls. Or past a side of the box that clips it.
        const cut = [];
        for (const el of all) {
          let t = '';
          for (const c of el.childNodes) if (c.nodeType === 3) t += c.nodeValue;
          t = t.replace(/\s+/g, ' ').trim();
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          if (!/\p{L}/u.test(t) || /inset\(50%/.test(cs.clipPath) || (r.width <= 1 && r.height <= 1)) continue;
          const scrolls = /auto|scroll/.test(cs.overflowX + ' ' + cs.overflowY), spills = el.scrollHeight - el.clientHeight, why = [];
          let inScroll = false;
          for (let up = el.parentElement; up && !inScroll; up = up.parentElement) { const us = getComputedStyle(up); inScroll = /auto|scroll/.test(us.overflowX + ' ' + us.overflowY); }
          let wide = el.scrollWidth > el.clientWidth + 1, tall = spills > 1 && !(cs.overflowY === 'visible' && spills < parseFloat(cs.fontSize) / 2);
          // (A bigger tap area drawn past the box by ::before or ::after, such as Edit's beside Pinned, adds to scrollWidth
          // and scrollHeight but isn't the words. There the words' own box is measured against the element's.)
          if ((wide || tall) && ['::before', '::after'].some(p => { const ps = getComputedStyle(el, p); return ps.position === 'absolute' && !/^(none|normal)$/.test(ps.content); })) {
            const rg = document.createRange(); rg.selectNodeContents(el); const w = rg.getBoundingClientRect();
            wide = w.left < r.left - 1 || w.right > r.right + 1; tall = w.top < r.top - 1 || w.bottom > r.bottom + 1;
          }
          if (!scrolls && wide) why.push('wider than its box');
          if (!scrolls && tall) why.push('taller than its box');
          if (!inScroll && (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)) why.push('outside the window');
          // Past a side of the nearest box that clips or scrolls it, such as a row of choices run past Settings' edge.
          let clip = el.parentElement;
          while (clip && getComputedStyle(clip).overflowX === 'visible') clip = clip.parentElement;
          if (clip) {
            // (Its box on screen: Settings is zoomed by the Size, and clientWidth isn't.)
            const c = clip.getBoundingClientRect(), k = clip.offsetWidth ? c.width / clip.offsetWidth : 1, x0 = c.left + clip.clientLeft * k, x1 = x0 + clip.clientWidth * k;
            if (r.left < x0 - 0.5 || r.right > x1 + 0.5) why.push('past the side of the box around it');
          }
          if (why.length) cut.push(`“${t.slice(0, 60)}”: ${why.join(', ')}`);
        }
        // The words shown (skip and the languages' own names hidden a moment, so the lines read as on screen), then what
        // screen readers and tooltips say.
        const hide = skip.concat(all.filter(e => ownName(e) || spotName(e) || notWord(e) || savedLine(e))), was = hide.map(e => e.style.display);
        try { hide.forEach(e => { e.style.display = 'none'; }); for (const e of els) if (!skip.includes(e)) check(e.innerText); }   // (hidden, its innerText would be all its text)
        finally { hide.forEach((e, i) => { e.style.display = was[i]; }); }
        const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-valuetext', 'aria-roledescription'];
        for (const e of all) if (!e.closest('[aria-hidden="true"]')) for (const a of ATTRS) { const v = e.getAttribute(a); if (v && !tip(e, a, v) && !nameAttr(e, a, v)) check(v); }
        return { english, cut, seen: els.length };
      }, [part, [NOTE, PAGE2, ...FILES, PIN, DEVICE, VERSION, FOLDER], NAME_SPOTS, NOT_WORDS]);
      // (A Settings section can be empty, such as the top's notes, unless part.must.)
      if (!r.seen) { if (part.section == null || part.must) ok(false, `${name}: ${part.sel || `Settings section ${part.section}`} shows`); return; }
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${String(++shot).padStart(2, '0')} ${name.replace(/[^\w ]+/g, '-')}.png`) }); }
      const s = scenes.get(name) || { chunk, english: new Set(), cut: new Set(), seen: 0, ms: 0 };
      r.english.forEach(x => s.english.add(x)); r.cut.forEach(x => s.cut.add(x)); s.seen += r.seen;
      s.ms += Date.now() - lastLook; lastLook = Date.now();   // (the time since the part before: what it took to open this one)
      scenes.set(name, s);
    };
    const open = sel => page.waitForSelector(sel, { timeout: 8000 }).then(() => true, () => false);
    const picker = async () => { if (!await page.locator('#panel.open').count()) await page.click('.picker-btn.left'); await open('#panel.open'); await page.waitForTimeout(250); };
    const modalShown = async what => { const shows = await open('#modal.open'); ok(shows, `${what} opens`); await page.waitForTimeout(250); return shows; };
    const closeModal = async () => { await esc(); if (await page.locator('#modal.open').count()) await page.click('#modal.open .modal-actions .btn:last-child'); await page.waitForTimeout(250); };
    // A message that wasn't showing before: the ones showing are marked first.
    const NEW_TOAST = '#toasts .toast:not(.out):not([data-pseudo-old])';
    const markToasts = (pg = page) => pg.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => { t.dataset.pseudoOld = '1'; }));

    // A row only this test has, on an element only it adds: boardPseudo does to it what it does to every data-t, so the
    // checks below mean something before index.html has any. It's taken out again at the end.
    const PROBE = 'Words to check';
    await B(en => {
      self.BOARD21_WORDS.board['test.pseudoProbe'] = { en, note: 'Only the pseudo language suite shows it.' };
      const e = document.createElement('span'); e.id = 'pseudo-probe'; e.hidden = true; e.setAttribute('data-t', 'test.pseudoProbe'); e.textContent = en; document.body.appendChild(e);
    }, PROBE);
    // With Developer mode off, it does nothing.
    const said = () => B(() => [document.querySelector('.picker-btn.left').getAttribute('aria-label'), document.querySelector('#desk').getAttribute('aria-label'),
      document.querySelector('#panel').getAttribute('aria-label'), document.querySelector('#empty-hint [data-t="desk.tap"]').textContent, document.querySelector('#settings .sheet-head h2').textContent,
      document.getElementById('pseudo-probe').textContent]);
    const before = await said();
    await B(() => window.__board21.boardPseudo(true)); await page.waitForTimeout(300);
    const unchanged = JSON.stringify(await said()) === JSON.stringify(before);
    await B(() => window.__board21.boardPseudo(false));
    ok(unchanged && before[5] === PROBE && await B(() => typeof window.__board21.boardPseudo === 'function' && typeof window.__board21.wordsReport === 'function'), `with Developer mode off, boardPseudo does nothing (${JSON.stringify(before)})`);

    // Developer mode on, and Settings' headings in English (a section is found by its place, which the pseudo
    // language doesn't change). Then the board's words in the pseudo language.
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.waitForTimeout(300);
    const heads = await B(() => { const out = []; let i = 0;
      for (const c of document.querySelector('#settings .sheet-body').children) {
        if ((c.tagName === 'H3' || c.classList.contains('gap')) && c.previousElementSibling) i++;
        if (c.tagName === 'H3') out[i] = c.textContent.trim(); else if (c.classList.contains('gap')) out[i] = 'Advanced and About';
      }
      return Array.from({ length: i + 1 }, (_, k) => out[k] || (k ? `section ${k}` : 'the top')); });
    const labels = await B(() => Object.fromEntries(Array.from(document.querySelectorAll('#settings [data-act="group"]'), b => [b.dataset.val, b.querySelector('.lbl').textContent.trim()])));
    await esc();
    ok(await B(() => window.__board21.state.settings.devMode === true), 'Developer mode is on');
    const english = await said();
    await B(() => window.__board21.boardPseudo(true)); await page.waitForTimeout(400);
    const probe = await B(() => document.getElementById('pseudo-probe').textContent);
    ok(/^［[^A-Za-z］]+］$/.test(probe), `boardPseudo(true) puts a data-t row in the pseudo language (${probe})`);

    // W18: boardPseudo puts the page's words first and redraws after, so a label code sets stays. With a new version
    // waiting, the ▦ buttons and the gear say so: what boardPseudo leaves must be what a redraw draws.
    const controls = () => B(() => Array.from(document.querySelectorAll('.picker-btn, #panel [data-ctl]'), b => `${b.getAttribute('aria-label')} | ${b.getAttribute('title')}`));
    const ready = await B(() => window.__board21.state.sw.updateReady), plain = await controls();
    await B(() => { window.__board21.state.sw.updateReady = true; window.__board21.boardPseudo(true); });
    const kept = await controls();
    await B(() => document.dispatchEvent(new Event('fullscreenchange')));   // (the board redraws its controls, as on full screen)
    const drawn = await controls();
    const moved = kept.map((x, i) => [x, drawn[i]]).filter(([a, b]) => a !== b);
    ok(JSON.stringify(kept) !== JSON.stringify(plain) && !moved.length, `W18: boardPseudo keeps the labels code sets, such as a new version ready${moved.map(([a, b]) => `: “${a}”, where a redraw draws “${b}”`).join('')}`);
    await B(was => { window.__board21.state.sw.updateReady = was; document.dispatchEvent(new Event('fullscreenchange')); }, ready);

    // ---- The desk, empty.
    await look('The desk, empty', 1, { sel: '#desk, #empty-hint, .picker-btn' });
    // The screen shade's pull tabs: their names and tooltips. (Its rows in Appearance and Advanced: Settings, below.)
    const tabs = await B(() => Array.from(document.querySelectorAll('.shade-tab'), b => [b.getAttribute('aria-label'), b.getAttribute('title')]));
    ok(tabs.length === 2 && tabs.every(t => t.every(v => /^［[^A-Za-z］]+］$/.test(v || ''))), `the screen shade’s pull tabs: their names and tooltips (${JSON.stringify(tabs)})`);

    // ---- The shape hint, in a window much taller than the 16:9 board.
    await page.setViewportSize({ width: 1024, height: 1000 });
    if (await open('#shape-hint:not([hidden])')) { await page.waitForTimeout(250); await look('The shape hint', 3, { sel: '#shape-hint' }); }
    else ok(false, 'the shape hint shows in a tall window');
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(600);

    // ---- A Notes window with the test's words, and a Timer, then a version in Board history.
    await B(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await fillNote(page.frameLocator('.win[data-ikey="notes:1"] iframe'), NOTE);
    await B(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    await B(() => window.__board21.setRect('timer:1', { x: 600, y: 80, w: 400, h: 330 })); await page.waitForTimeout(1800);

    // ---- The Widget Picker. Its page buttons move with Pages.
    await picker();
    await look('Widget Picker', 1, { sel: '#panel', skip: '.page-ctl' });
    await look('Widget Picker: the page buttons', 2, { sel: '#panel .page-ctl' });
    await esc();

    // ---- A window menu and its title bar, less the widget's own rows and status; then its Language flyout.
    await page.click('.win[data-ikey="timer:1"] .win-label');
    if (await open('#menu.open')) {
      await page.waitForTimeout(250);
      await look('A window menu', 1, { sel: '#menu', skip: '.menu-group, .menu-heading, .menu-swatches, .menu-choices, [data-act="widget"], [data-act="sub"]' });
      await look('A window’s title bar', 1, { sel: '.win[data-ikey="timer:1"]', skip: '.sub, .copy-label, iframe' });
      await page.click('#menu [data-act="lang"]');
      if (await open('#menu-sub.open')) { await page.waitForTimeout(250); await look('A window menu', 1, { sel: '#menu-sub' }); }
    } else ok(false, 'a window menu opens');
    await esc(2);

    // ---- Export, with one page (and with two, below).
    await picker(); await page.click('#panel.open [data-ctl="export"]');
    if (await modalShown('Export')) await look('Export', 5, { sel: '#modal' });
    await closeModal();

    // ---- Import: a page's backup, and a template.
    for (const kind of ['full', 'template']) {
      const file = OUT + `board-pseudo-${kind}.21board`;
      fs.writeFileSync(file, JSON.stringify(await B(k => window.__board21.buildExport(k), kind)));
      await page.setInputFiles('#import-input', file);
      if (await modalShown(`Import, ${kind === 'full' ? 'a backup' : 'a template'},`)) await look('Import', 5, { sel: '#modal' });
      await closeModal();
    }

    // ---- A reset, asked in the window menu, then its Undo toast.
    await page.click('.win[data-ikey="timer:1"] .win-label'); await open('#menu.open');
    await page.click('#menu [data-act="reset"]'); await page.waitForTimeout(250);
    await look('A reset, asked', 1, { sel: '#menu' });
    await page.click('#menu [data-act="reset-yes"]');
    if (await open('#toasts .toast button')) { await page.waitForTimeout(250); await look('An Undo toast', 1, { sel: '#toasts .toast:last-child' }); }
    else ok(false, 'Reset shows a toast with Undo');

    // ---- Lock: its question, the notice, the padlock, and Unlock’s question.
    await picker(); await page.click('#panel.open [data-ctl="lock"]');
    if (await modalShown('Lock’s question')) {
      await look('Lock and the lock notice', 4, { sel: '#modal' });
      await page.click('#modal.open .btn[data-i="1"]');
      if (await open('.lock-notice:not(.out)')) { await page.waitForTimeout(300); await look('Lock and the lock notice', 4, { sel: '.lock-notice' }); }
      else ok(false, 'the lock notice shows');
      await esc(); await page.waitForTimeout(500);
      await look('Lock and the lock notice', 4, { sel: '.lock-pad' });
      await page.locator('.lock-pad:not([hidden])').first().focus(); await page.keyboard.press('Enter');
      if (await modalShown('Unlock’s question')) await look('Lock and the lock notice', 4, { sel: '#modal' });
      await page.click('#modal.open .btn[data-i="0"]'); await page.waitForTimeout(400);
      ok(await B(() => !window.__board21.state.settings.locked), 'unlocked again');
    }

    // ---- The Pages menu, with a second page.
    await B(name => window.__board21.pages.create({ end: true, name }), PAGE2); await page.waitForTimeout(800);
    // ---- That page, empty and locked: its line in place of the desk's.
    await picker(); await page.click('#panel.open [data-ctl="lock"]');
    if (await modalShown('Lock’s question, on an empty page,')) {
      await page.click('#modal.open .btn[data-i="1"]'); await page.waitForTimeout(300);
      await esc(); await page.waitForTimeout(500);
      if (await open('#empty-hint .lock-hint')) await look('Lock and the lock notice', 4, { sel: '#empty-hint' });
      else ok(false, 'a locked empty page says so');
      await page.locator('.lock-pad:not([hidden])').first().focus(); await page.keyboard.press('Enter');
      if (await modalShown('Unlock’s question, on an empty page,')) await page.click('#modal.open .btn[data-i="0"]');
      await page.waitForTimeout(400);
      ok(await B(() => !window.__board21.state.settings.locked), 'unlocked again, on the empty page');
    }
    await B(() => window.__board21.pages.go(window.__board21.pages.ids()[0])); await page.waitForTimeout(800);
    await picker(); await page.click('#panel.open [data-ctl="pages"]');
    if (await open('#pages-menu.open')) { await page.waitForTimeout(250); await look('Pages menu', 2, { sel: '#pages-menu' }); }
    else ok(false, 'the Pages menu opens');
    await esc(2);
    await picker(); await page.click('#panel.open [data-ctl="export"]');
    if (await modalShown('Export, with two pages,')) await look('Export', 5, { sel: '#modal' });
    await closeModal();

    // ---- Delete page, asked (from the Pages menu, on the first page), then Cancel.
    await picker(); await page.click('#panel.open [data-ctl="pages"]');
    if (await open('#pages-menu.open')) {
      await page.click('#pages-menu [data-act="delete"]');
      if (await modalShown('Delete page’s question')) await look('Delete page, asked', 2, { sel: '#modal' });
      await closeModal();
    } else ok(false, 'the Pages menu opens for Delete this page…');
    await esc(2);

    // ---- The Pin box, from the Timer's window menu, and its toast. Then the Widget Picker's Pinned section, with one pin.
    await page.click('.win[data-ikey="timer:1"] .win-label');
    if (await open('#menu.open')) {
      await page.click('#menu [data-act="pin"]');
      if (await modalShown('The Pin box')) {
        await look('The Pin box', 2, { sel: '#modal' });
        await page.fill('#modal.open input', PIN); await page.click('#modal.open .btn.primary'); await page.waitForTimeout(600);
        if (await open(TOAST)) await look('A pin’s toast', 2, { sel: TOAST });
        else ok(false, 'Pin shows its toast');
      }
    } else ok(false, 'the Timer’s window menu opens for Pin…');
    await esc();
    await picker();   // (its heading, Edit, and the open count are chunk 1's rows, as the rest of the Widget Picker)
    if (await open('#panel.open .pin-sec')) await look('Widget Picker: Pinned', 1, { sel: '#panel .pin-sec' });
    else ok(false, 'the Widget Picker has a Pinned section');
    await esc();

    // ---- Settings: its title, each section with every group closed, then each group open (and the groups inside it).
    await openSettings(page);
    await look('Settings: its title', 1, { sel: '#settings .sheet-head' });
    const count = await B(() => { let i = 0; for (const c of document.querySelector('#settings .sheet-body').children) if ((c.tagName === 'H3' || c.classList.contains('gap')) && c.previousElementSibling) i++; return i + 1; });
    ok(count === heads.length, `Settings has the ${heads.length} sections it had in English, so each keeps its name (${count})`);
    for (const [i, h] of heads.entries()) await look(`Settings › ${h}`, SECTION_CHUNK[h] ?? 10, { section: i, skip: HISTORY_ROWS.join(', ') });
    const done = new Set();
    for (let k = 0; k < 40; k++) {
      const key = await B(done => { const b = Array.from(document.querySelectorAll('#settings [data-act="group"]')).find(b => !done.includes(b.dataset.val) && b.checkVisibility()); return b ? b.dataset.val : null; }, Array.from(done));
      if (!key) break;
      done.add(key);
      const row = page.locator(`#settings [data-act="group"][data-val="${key}"]`);
      if (await row.getAttribute('aria-expanded') !== 'true') await row.click();
      await page.waitForTimeout(350);
      await look(`Settings › ${labels[key] || { pinned: 'Pinned' }[key] || key} (open)`, GROUP_CHUNK[key] ?? 10, { sel: `#grp-${key}`, skip: HISTORY_ROWS.join(', ') });
    }
    await look('Settings › Board history’s rows', 8, { sel: HISTORY_ROWS.map(s => '#settings ' + s).join(', ') });
    ok(done.size >= 6, `Settings: every group opened (${Array.from(done).join(', ')})`);
    // Settings' top, with a new version ready (as the offline copy says when one has arrived).
    const wasReady = await B(() => window.__board21.state.sw.updateReady);
    await B(() => { window.__board21.state.sw.updateReady = true; window.__board21.boardPseudo(true); }); await page.waitForTimeout(400);
    await look('Settings › the top: a new version ready', 3, { section: 0, must: true });
    await B(was => { window.__board21.state.sw.updateReady = was; window.__board21.boardPseudo(true); }, wasReady); await page.waitForTimeout(300);
    // Erase everything's question, from Advanced.
    await openSettings(page, ['advanced']);
    await page.click('#settings [data-act="erase"]');
    if (await modalShown('Erase everything’s question')) await look('Erase everything, asked', 3, { sel: '#modal' });
    await closeModal();
    await esc();

    // ---- Board Sync's set-up: its first two steps.
    await openSettings(page);
    if (await page.locator('#settings [data-act="link-setup"]').count()) {
      await page.click('#settings [data-act="link-setup"]');
      if (await open('#sync-setup.open[data-step="start"]')) {
        await page.waitForTimeout(300);
        await look('Board Sync set-up: the first steps', 7, { sel: '#sync-setup' });
        await page.locator('#sync-setup .ss-tile').nth(1).click();
        if (await open('#sync-setup.open[data-step="pick"]')) { await page.waitForTimeout(300); await look('Board Sync set-up: the first steps', 7, { sel: '#sync-setup' }); }
        else ok(false, 'set-up’s second step shows');
      } else ok(false, 'Board Sync’s set-up opens');
      for (let i = 0; i < 4 && await page.locator('#sync-setup.open').count(); i++) await esc();
    } else ok(false, 'Settings has Set up… for Board Sync');
    await esc();

    // ---- Board history: the list, and the newest version beside it.
    await B(() => window.__board21.historySheet.open('left'));
    if (await open('#history.open .hist-row')) {
      await page.waitForTimeout(400);
      await look('Board history', 8, { sel: '#history' });
      await page.locator('#history .hist-row').first().click();
      if (await open('#history-detail.open')) { await page.waitForTimeout(600); await look('Board history', 8, { sel: '#history-detail' }); }
      else ok(false, 'a version opens beside Board history');
    } else ok(false, 'Board history opens with a version in it');
    await B(() => window.__board21.historySheet.close()); await page.waitForTimeout(300);

    // ---- A window closed: its toast. Then Close all (Settings › Classroom): its toast, and the empty desk offering Board
    // history. Its Undo brings the windows back.
    await B(() => window.__board21.closeWin('notes:1'));
    if (await open(TOAST)) { await page.waitForTimeout(250); await look('A window closed: its toast', 1, { sel: TOAST }); }
    else ok(false, 'closing a window shows a toast');
    await openSettings(page); await page.click('#settings [data-act="close-all"]'); await page.waitForTimeout(800); await esc();
    if (await open(TOAST)) {
      await page.waitForTimeout(250); await look('Close all: its toast', 1, { sel: TOAST });
      if (await open('#empty-hint:not([hidden]) .rescue:not([hidden])')) await look('The empty desk: Board history’s rescue', 1, { sel: '#empty-hint' });
      else ok(false, 'the empty desk offers Board history');
      await page.click(`${TOAST} button`); await page.waitForTimeout(1200);
    } else ok(false, 'Close all shows a toast');

    // ---- Not saved: the device refuses to save, so a toast, the note above ▦, Settings' top, and the note's question
    // say so. Then saving works again (Try again now), and a toast says that.
    // (Board history makes room first, and says so in a toast of its own, before Not saved's. Toasts already up are marked.)
    await B(() => { document.querySelectorAll('#toasts .toast').forEach(t => { t.dataset.pseudoOld = '1'; }); window.__failPut = 'disk'; window.__board21.openWidget('dice'); });
    if (await page.waitForFunction(() => !!window.__board21.writer.failing, null, { timeout: 5000 }).then(() => true, () => false)) {
      if (await open(TOAST)) { await page.waitForTimeout(250); await look('Not saved', 6, { sel: TOAST }); }
      else ok(false, 'a failed save shows a toast');
      const THINNED = '#toasts .toast:not(.out):not([data-pseudo-old]):not(:last-child)';
      if (await page.locator(THINNED).count()) await look('Board history: space is low', 8, { sel: THINNED });
      if (await open('.save-note.left:not([hidden])')) await look('Not saved', 6, { sel: '.save-note.left' });
      else ok(false, 'Not saved shows above ▦');
      await openSettings(page); await look('Not saved', 6, { section: 0, must: true });
      await look('Board history: space is low', 8, { sel: '#settings .row:has(> [data-act="hist-open"]) .warn-line', must: true }); await esc();
      await page.click('.save-note.left');
      if (await modalShown('Not saved’s question')) {
        await look('Not saved', 6, { sel: '#modal' });
        await B(() => { window.__failPut = null; });
        await page.click('#modal.open .btn.primary');
        const saved = await page.waitForFunction(() => !window.__board21.writer.failing, null, { timeout: 6000 }).then(() => true, () => false);
        if (saved && await open(TOAST)) { await page.waitForTimeout(250); await look('Not saved', 6, { sel: TOAST }); }
        else ok(false, 'saving works again, and a toast says so');
      }
    } else ok(false, 'a save the device refuses is noticed');
    await B(() => { window.__failPut = null; });
    await closeModal();

    // ---- Offline: a district app opened with no connection says so, in a toast and on its title bar.
    await page.route(/doccamapp\.ccsd21\.org/, r => r.abort('internetdisconnected').catch(() => {}));
    await ctx.setOffline(true);
    await B(() => window.__board21.openWidget('21doccam')); await page.waitForTimeout(1200);
    if (await open(TOAST)) await look('Offline: a district app', 2, { sel: TOAST });
    else ok(false, 'offline, a district app says so in a toast');
    await look('Offline: a district app', 2, { sel: '.win[data-ikey="21doccam:1"] .win-title', skip: '.copy-label' });
    await B(() => window.__board21.closeWin('21doccam:1', { quiet: true })); await page.waitForTimeout(300);
    await ctx.setOffline(false);

    // ---- The welcome a brand-new board shows, drawn again so that its words come from the pseudo language.
    // (Held open while it's checked: on a board with windows, any change would end it at once.)
    const welcome = pg => pg.evaluate(() => { const W = window.__board21.welcome; if (W.el) { W.el.remove(); W.el = null; } W.held = [W.hide, W.done]; W.hide = W.done = () => {}; W.show(); });
    const welcomeEnds = pg => pg.evaluate(() => { const W = window.__board21.welcome; [W.hide, W.done] = W.held; delete W.held; W.done('skip'); });
    await welcome(page);
    if (await open('#welcome:not([hidden])')) { await page.waitForTimeout(450); await look('The welcome', 7, { sel: '#welcome' }); }
    else ok(false, 'the welcome shows');
    await welcomeEnds(page); await page.waitForTimeout(200);

    // ---- Kiosk mode (?kiosk=yes), in a second tab of this board (Developer mode is saved): Quit in the Widget Picker,
    // Quit's question, Settings › Advanced's kiosk lines, and the welcome's tile for a USB drive.
    const kiosk = await ctx.newPage();
    kiosk.on('pageerror', e => errors.push('kiosk: ' + e.message));
    await kiosk.goto(BASE + '?kiosk=yes'); await boardUp(kiosk);
    await kiosk.evaluate(() => window.__board21.boardPseudo(true)); await kiosk.waitForTimeout(300);
    await kiosk.click('.picker-btn.left');
    if (await kiosk.waitForSelector('#panel.open [data-ctl="quit"]', { timeout: 8000 }).then(() => true, () => false)) {
      await kiosk.waitForTimeout(250);
      await look('Kiosk mode', 4, { sel: '#panel [data-ctl="quit"]' }, kiosk);
      await kiosk.click('#panel.open [data-ctl="quit"]');
      if (await kiosk.waitForSelector('#modal.open', { timeout: 8000 }).then(() => true, () => false)) { await kiosk.waitForTimeout(250); await look('Kiosk mode', 4, { sel: '#modal' }, kiosk); }
      else ok(false, 'kiosk mode: Quit asks first');
      await kiosk.keyboard.press('Escape'); await kiosk.waitForTimeout(250);
    } else ok(false, 'kiosk mode: the Widget Picker has Quit');
    await openSettings(kiosk, ['advanced']);
    await look('Kiosk mode', 4, { sel: '#grp-advanced .status-block + .row, #st-persist-hint' }, kiosk);
    await kiosk.keyboard.press('Escape'); await kiosk.waitForTimeout(200);
    await welcome(kiosk);
    if (await kiosk.waitForSelector('#welcome:not([hidden])', { timeout: 8000 }).then(() => true, () => false)) { await kiosk.waitForTimeout(450); await look('The welcome', 7, { sel: '#welcome' }, kiosk); }
    else ok(false, 'kiosk mode: the welcome shows');
    await welcomeEnds(kiosk);
    await kiosk.close();

    // ---- A new version ready: its toast. A release of this board, then a newer one, in a context of its own (its own
    // offline copy, as the Updating suites do).
    deploy('pseudo', { version: 'PSEUDO-1' });
    const uctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await uctx.addInitScript(STORAGE_FAULTS);   // (saving can fail, for Update's question)
    await uctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (a tab open 3 days or more: the toast shows as soon as the version downloads)
    const up = await uctx.newPage();
    up.on('pageerror', e => errors.push('update: ' + e.message));
    await up.goto(BASE + '__site/pseudo/');
    if (await up.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).then(() => true, () => false)) {
      await boardUp(up);
      await openSettings(up, ['advanced']); await up.click('#settings [data-act="devmode"]'); await up.waitForTimeout(300); await up.keyboard.press('Escape');
      await up.evaluate(() => window.__board21.boardPseudo(true));
      deploy('pseudo', { version: 'PSEUDO-2', change: marked('pseudo-2') });
      await updateCheck(up);
      const ready = '#toasts .toast:not(.out):has(button.quiet)';
      if (await up.waitForSelector(ready, { timeout: 15000 }).then(() => true, () => false)) { await up.waitForTimeout(250); await look('A new version is ready', 9, { sel: ready }, up); }
      else ok(false, 'a new version shows its toast');
      // Update (Settings' top), with the latest changes not saved: its question. Then Later.
      await up.evaluate(() => { window.__failPut = 'disk'; window.__board21.openWidget('dice'); });
      if (await up.waitForFunction(() => !!window.__board21.writer.failing, null, { timeout: 5000 }).then(() => true, () => false)) {
        await openSettings(up); await up.click('#settings [data-act="update"]');
        if (await up.waitForSelector('#modal.open', { timeout: 8000 }).then(() => true, () => false)) { await up.waitForTimeout(250); await look('Update’s question', 9, { sel: '#modal' }, up); }
        else ok(false, 'Update asks first while the latest changes aren’t saved');
        await up.click('#modal.open .btn[data-i="1"]').catch(() => {});
        await up.evaluate(() => { window.__failPut = null; });
      } else ok(false, 'saving can fail in the release under test');
    } else ok(false, 'the release under test gets its offline copy');
    await uctx.close();

    // ---- The full desk: a board with many windows at 1366 × 768, then at 1024 × 768 with the Widget Picker open.
    await B(ids => { for (const id of ids) window.__board21.openWidget(id); }, ['clock', 'calendar', 'todo', 'traffic-light', 'name-picker', 'stopwatch', 'calculator', 'weather']);
    await page.waitForTimeout(2500);
    const DESK = { sel: '#desk, .picker-btn', skip: '.win .sub, .win .copy-label, iframe' };
    await look('The full desk, 1366 × 768', 1, DESK);
    await page.setViewportSize({ width: 1024, height: 768 }); await page.waitForTimeout(800);
    await look('The full desk, 1024 × 768', 1, DESK);
    await picker(); await look('The full desk, 1024 × 768', 1, { sel: '#panel', skip: '.page-ctl, .pin-sec' }); await esc();
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(600);

    // ---- Board Sync, linked: Settings › Board Sync (the folder and how syncing is going, this device's name, history
    // copies). Then the folder can't be found: the note above ▦, Settings' warning, and the note's question.
    ok(!!await linkFolder(page, DEVICE), 'Board Sync: a folder is linked');
    const SYNC = heads.indexOf('Board Sync');
    await openSettings(page); await page.waitForTimeout(300);
    await look('Settings › Board Sync, linked', 6, { section: SYNC, must: true });
    // (Linked, a setting says where it applies: On all your devices, This device only.)
    for (const h of ['Classroom', 'Appearance']) await look(`Settings › ${h}`, SECTION_CHUNK[h], { section: heads.indexOf(h), must: true, skip: HISTORY_ROWS.join(', ') });
    await esc();
    await B(async () => { window.__drive = { gone: true }; await window.__board21.link.check(true); }); await page.waitForTimeout(300);
    if (await open('.folder-note.left:not([hidden])')) {
      await look('Board Sync: the folder can’t be found', 6, { sel: '.folder-note.left' });
      // The note follows the language both ways while it shows, as Not saved does: its words and its name.
      const noteSays = () => B(() => { const b = document.querySelector('.folder-note.left'); return `${b.textContent.trim()} | ${b.getAttribute('aria-label')}`; });
      const inPseudo = await noteSays();
      await B(() => window.__board21.boardPseudo(false)); const inEnglish = await noteSays();
      await B(() => window.__board21.boardPseudo(true)); const again = await noteSays();
      const pseudoOnly = s => /^［[^A-Za-z］]+］ \| ［[^A-Za-z］]+］$/.test(s);
      ok(pseudoOnly(inPseudo) && !/［/.test(inEnglish) && /[A-Za-z]{3} \| [A-Za-z]{3}/.test(inEnglish) && again === inPseudo,
        `the folder note switches to English and back with the note showing (${inPseudo}; ${inEnglish}; ${again})`);
    } else ok(false, 'Board Sync: a missing folder shows a note above ▦');
    await openSettings(page); await page.waitForTimeout(300);
    await look('Board Sync: the folder can’t be found', 6, { section: SYNC, must: true }); await esc();
    await page.click('.folder-note.left');
    if (await modalShown('the missing folder’s question')) await look('Board Sync: the folder can’t be found', 6, { sel: '#modal' });
    await closeModal();
    await B(async () => { window.__drive = {}; await window.__board21.link.check(true); });
    // Unlink's question, then Unlink: Board Sync is off again, as it was before this part.
    await openSettings(page);
    if (await page.locator('#settings [data-act="link-unlink"]').count()) {
      await page.click('#settings [data-act="link-unlink"]');
      if (await modalShown('Unlink’s question')) { await look('Unlink, asked', 3, { sel: '#modal' }); await page.click('#modal.open .btn[data-i="0"]'); }
    } else ok(false, 'Settings › Board Sync has Unlink');
    await page.waitForFunction(() => !window.__board21.link.dir, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(400);
    ok(await B(() => !window.__board21.link.dir && !!document.querySelector('#settings [data-act="link-setup"]')), 'Board Sync: unlinked again, Settings offers Set up…');
    await esc();

    // ---- An Undo goes when another page is shown, as in English, also one whose button still says Undo in English
    // (Delete in Settings › This page › Windows).
    await openSettings(page, ['saved']);
    await page.click('#settings [data-act="inst-delete"][data-val="clock:1"]'); await page.click('#modal.open .btn.danger'); await page.waitForTimeout(400);
    const undo = () => page.locator('#toasts .toast:not(.out)', { hasText: 'Clock' }).locator('button').count();
    const offered = await undo();
    await esc();
    await B(() => window.__board21.pages.go(window.__board21.pages.ids()[1])); await page.waitForTimeout(800);
    const elsewhere = await undo();
    await B(() => window.__board21.pages.go(window.__board21.pages.ids()[0])); await page.waitForTimeout(800);
    ok(offered === 1 && elsewhere === 0, `an Undo goes when another page is shown (${offered} offered, ${elsewhere} left on the other page)`);

    // ---- Developer mode: a file that isn't a widget, refused; a widget uploaded, its Widget Picker tile; and uploaded
    // again, its message. Then its window goes.
    const TXT = OUT + 'board-pseudo.txt';
    fs.writeFileSync(TXT, 'Just text');
    await page.setInputFiles('#widget-input', TXT);
    if (await modalShown('A file that isn’t a widget, refused,')) await look('Developer mode', 9, { sel: '#modal' });
    await closeModal();
    const TEMPLATE = path.join(TESTS_DIR, '..', 'widgets', '_template', 'index.html');
    await page.setInputFiles('#widget-input', TEMPLATE);
    const dev = await page.waitForFunction(() => Array.from(window.__board21.state.wins.keys()).find(k => k.startsWith('dev-')) || false, null, { timeout: 8000 }).then(h => h.jsonValue(), () => null);
    if (dev) {
      await page.waitForTimeout(1500);
      await picker();
      const tile = `#panel .widget-tile[data-widget="${dev.split(':')[0]}"]`;
      if (await open(tile)) await look('Developer mode', 9, { sel: tile });
      else ok(false, 'Developer mode: the widget uploaded has a tile in the Widget Picker');
      await esc();
      await markToasts();
      await page.setInputFiles('#widget-input', TEMPLATE);
      if (await open(NEW_TOAST)) { await page.waitForTimeout(250); await look('Developer mode', 9, { sel: NEW_TOAST }); }
      else ok(false, 'Developer mode: a widget uploaded again says so');
      await B(ik => window.__board21.deleteInstance(ik, { history: false }), dev); await page.waitForTimeout(400);
    } else ok(false, 'Developer mode: a widget uploaded opens in a window');

    // ---- Pictures: 11 pasted, then 11 dropped. 10 open, and a message says to paste, or drop, the rest again. Their
    // windows go again.
    const pic = await drawPic(page, 64, 48), pics = Array.from({ length: 11 }, (_, i) => picFile(`p${i + 1}.png`, pic, 'image/png'));
    for (const kind of ['paste', 'drop']) {
      const had = await B(() => Array.from(window.__board21.state.insts.keys()));
      await markToasts();
      await B(() => { const a = document.activeElement; if (a && a !== document.body) a.blur(); });
      await sendFiles(page, page, kind, pics, { x: 683, y: 120 });
      if (await open(NEW_TOAST)) { await page.waitForTimeout(250); await look('Paste and drop', 9, { sel: NEW_TOAST }); }
      else ok(false, `11 pictures: a ${kind} says to ${kind} the rest again`);
      await page.waitForTimeout(1000);
      await B(had => { for (const k of Array.from(window.__board21.state.insts.keys())) if (!had.includes(k)) window.__board21.deleteInstance(k, { history: false }); }, had);
      await page.waitForTimeout(500);
    }

    // ---- Board Sync on a second device, at 1366 × 768, from a board on a device with no name: set-up at each step
    // (Chrome's window closed, a folder with other files, the folder couldn't be made there, Chrome's window open,
    // linking, and the last step), then Board Sync on, and a merge's message. Then Board history there with several kinds
    // of versions (a reset, an import, a merge, and one the teacher saved, with its question and message), each open
    // beside it, going back, and its Undo. Set-up's steps, the first device's last step too, are drawn in English, then
    // switched to the pseudo language and back while they show, as is Board history's Put back.
    const MAIN = '#sync-setup .ss-foot .btn.primary', SETUP = 'Board Sync set-up: each step';
    // Words drawn in one language, then switched with them showing: in the pseudo language look() finds no English, and
    // back in English nothing is left in ［ ］.
    const stuck = [];
    const pseudoNow = (pg, on) => pg.evaluate(on => window.__board21.boardPseudo(on), on).then(() => pg.waitForTimeout(200));
    const switched = async (pg, name, chunk, sel, where) => {
      await pseudoNow(pg, true); await look(name, chunk, { sel }, pg);
      await pseudoNow(pg, false);
      const left = await pg.evaluate(sel => Array.from(document.querySelectorAll(sel)).flatMap(e => [e.innerText, ...Array.from(e.querySelectorAll('[aria-label]'), x => x.getAttribute('aria-label'))])
        .flatMap(t => t.split('\n')).filter(l => l.includes('［')), sel);
      stuck.push(...left.map(l => `${where}: ${l.trim()}`));
    };
    const U = await driveDevice(browser);
    U.p.on('pageerror', e => errors.push('other device: ' + e.message));
    await U.p.goto(BASE); await boardUp(U.p); await nameDevice(U.p, ''); await syncWaits(U.p);
    const uNote = await addNote(U.p, NOTE);
    await openSettings(U.p, ['advanced']); await U.p.click('#settings [data-act="devmode"]'); await U.p.waitForTimeout(300); await U.p.keyboard.press('Escape');
    await openSettings(U.p); await U.p.click('#settings [data-act="link-setup"]');
    const uStep = s => setupStep(U.p, s).then(() => true, () => false);
    let uLinked = false;
    if (await uStep('start') && (await U.p.locator('#sync-setup .ss-tile').nth(0).click(), await uStep('pick')) && (await U.p.click(MAIN), await uStep('done'))) {
      await U.p.waitForTimeout(400); await switched(U.p, SETUP, 7, '#sync-setup', 'the first device’s last step');
      await U.p.click(MAIN);
      uLinked = await U.p.evaluate(async () => {   // (until the first round is done, as linkFolder waits)
        const l = window.__board21.link;
        for (let i = 0; i < 300 && (l.running || l.timers.full || window.__board21.pages.busy || (l.sync && l.sync.mode && l.sync.mode !== 'wait')); i++) await new Promise(r => setTimeout(r, 50));
        return !!l.dir && !document.querySelector('#sync-setup.open');
      });
    }
    ok(uLinked, 'Board Sync: the other device, with no name, links its folder through set-up');
    const vctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await vctx.addInitScript(DRIVE_PICK); await vctx.addInitScript(CLOCK);
    const V = await vctx.newPage();
    V.on('pageerror', e => errors.push('second device: ' + e.message));
    await V.goto(BASE); await boardUp(V); await nameDevice(V, DEVICE); await syncWaits(V);
    await V.evaluate(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    await openSettings(V, ['advanced']); await V.click('#settings [data-act="devmode"]'); await V.waitForTimeout(300); await V.keyboard.press('Escape');
    await deliver(U.p, V);
    const vOpen = (sel, ms = 8000) => V.waitForSelector(sel, { timeout: ms }).then(() => true, () => false);
    const step = (s, ms = 8000) => setupStep(V, s, ms).then(() => true, () => false);
    await openSettings(V); await V.click('#settings [data-act="link-setup"]');
    if (await step('start') && (await V.locator('#sync-setup .ss-tile').nth(0).click(), await step('pick'))) {   // (Already have a folder)
      await V.waitForTimeout(300);
      await V.evaluate(() => { window.__drive = { pickFails: 'AbortError' }; });
      await V.click(MAIN);
      if (await vOpen('#sync-setup .ss-note')) { await V.waitForTimeout(250); await switched(V, SETUP, 7, '#sync-setup', 'Chrome’s window closed'); }
      else ok(false, 'set-up says Chrome’s window was closed');
      await seedFolder(V, FOLDER, { 'notes.txt': 'notes' });
      await V.evaluate(f => { window.__drive = { pick: f, mkdirFails: 'UnknownError' }; }, FOLDER);
      await V.click(MAIN);
      if (await step('q')) {
        await V.waitForTimeout(250); await switched(V, SETUP, 7, '#sync-setup', 'a folder with other files');
        const asked = await V.locator('#ss-title').textContent();
        await V.click(MAIN);
        if (await V.waitForFunction(t => document.getElementById('ss-title').textContent !== t, asked, { timeout: 5000 }).then(() => true, () => false)) { await V.waitForTimeout(250); await switched(V, SETUP, 7, '#sync-setup', 'the folder couldn’t be made'); }
        else ok(false, 'set-up says the folder couldn’t be made');
        await V.keyboard.press('Escape'); await step('pick');
      } else ok(false, 'set-up asks about a folder with other files');
      // (Chrome's window held open until the test settles it)
      await V.evaluate(() => { window.__drive = { pick: '21Board', slow: 1500 }; const real = window.showDirectoryPicker; window.showDirectoryPicker = (...a) => new Promise((res, rej) => { window.__settle = () => { window.showDirectoryPicker = real; real(...a).then(res, rej); }; }); });
      await V.click(MAIN);
      if (await step('picking')) { await V.waitForTimeout(250); await switched(V, SETUP, 7, '#sync-setup', 'Chrome’s window open'); }
      else ok(false, 'set-up waits while Chrome’s window is open');
      await V.evaluate(() => window.__settle && window.__settle());
      if (await step('look', 5000)) await switched(V, SETUP, 7, '#sync-setup', 'linking');
      else ok(false, 'set-up says it’s linking');
      if (await step('done', 20000)) {
        await V.waitForTimeout(400); await switched(V, SETUP, 7, '#sync-setup', 'the last step');
        await V.evaluate(() => { window.__drive = {}; });
        await V.click(MAIN);
      } else ok(false, 'set-up’s last step shows');
    } else ok(false, 'set-up opens on the second device');
    for (let i = 0; i < 4 && await V.locator('#sync-setup.open').count(); i++) { await V.keyboard.press('Escape'); await V.waitForTimeout(150); }
    await V.evaluate(() => { window.__drive = {}; });
    await V.keyboard.press('Escape'); await V.waitForTimeout(300);
    await pseudoNow(V, true);
    // The other device moves its note and adds a page: a merge, and its message.
    await U.p.evaluate(ik => window.__board21.setRect(ik, { x: 420, y: 160, w: 420, h: 320 }), uNote);
    await U.p.evaluate(name => window.__board21.pages.create({ end: true, name }), PAGE2); await U.p.waitForTimeout(800);
    await syncNow(U.p); await deliver(U.p, V);
    await markToasts(V); await syncNow(V);
    if (await vOpen(NEW_TOAST)) { await V.waitForTimeout(250); await look('Board Sync: a merge’s message', 8, { sel: NEW_TOAST }, V); }
    else ok(false, 'a merge says what came from the other device');
    // A reset, then an import (Replace this page) of the backup made above.
    // (No automatic version between them: one would hold the board as it is, and the next would add nothing new.)
    await V.evaluate(() => window.__board21.history.cfg({ quiet: 120000 }));
    const vNote = await V.evaluate(() => Array.from(window.__board21.state.insts.keys()).find(k => k.startsWith('notes:')));
    if (vNote) await V.evaluate(ik => window.__board21.resetWin(ik), vNote);
    else ok(false, 'the board from the other device is on the second device');
    await V.waitForTimeout(1500);
    await V.setInputFiles('#import-input', OUT + 'board-pseudo-full.21board');
    if (await vOpen('#modal.open')) { await V.waitForTimeout(250); await V.click('#modal.open .btn[data-i="1"]'); await V.waitForTimeout(2000); }
    else ok(false, 'the second device asks how to import');
    // A version saved by the teacher: its question and its message.
    await V.evaluate(() => window.__board21.historySheet.open('left'));
    if (await vOpen('#history.open [data-act="save"]')) {
      await V.click('#history [data-act="save"]');
      if (await vOpen('#modal.open input')) {
        await V.waitForTimeout(250); await look('Board history: saving a version', 8, { sel: '#modal' }, V);
        await V.fill('#modal.open input', VERSION); await markToasts(V); await V.click('#modal.open .btn.primary');
        if (await vOpen(NEW_TOAST)) { await V.waitForTimeout(250); await look('Board history: saving a version', 8, { sel: NEW_TOAST }, V); }
        else ok(false, 'saving a version says so');
      } else ok(false, 'Save this version now asks for its name');
    } else ok(false, 'Board history opens on the second device');
    await V.evaluate(async () => { const S = window.__board21.historySheet; S.close(); await window.__board21.history.reload(); await S.open('left'); });
    if (await vOpen('#history.open .hist-row')) {
      await V.waitForTimeout(500);
      await look('Board history: several kinds of versions', 8, { sel: '#history' }, V);
      const kinds = await V.evaluate(() => window.__board21.history.metas.flatMap(m => [m.kind, m.why && m.why.code, m.manual && 'manual'].filter(Boolean)));
      ok(['reset', 'importFile', 'merge'].every(k => kinds.includes(k)) && kinds.includes('manual'), `the second device’s Board history has a reset, an import, a merge, and a version the teacher saved (${kinds.join(', ')})`);
      const rows = Math.min(5, await V.locator('#history .hist-row').count());
      for (let i = 0; i < rows; i++) {
        await V.locator('#history .hist-row').nth(i).click();
        if (await vOpen('#history-detail.open')) { await V.waitForTimeout(500); await look('Board history: several kinds of versions', 8, { sel: '#history-detail' }, V); }
        else ok(false, `a version opens beside Board history (row ${i + 1})`);
      }
      // Going back to the oldest of them, then its Undo.
      const go = V.locator('#history-detail.open [data-act="go"]');
      if (await go.count()) {
        await markToasts(V); await go.click();
        if (await vOpen(NEW_TOAST)) {
          await V.waitForTimeout(250); await look('Board history: going back', 8, { sel: NEW_TOAST }, V);
          // (Board history's Put back, drawn in the pseudo language: in English, then switched.)
          await V.evaluate(() => window.__board21.historySheet.open('left'));
          if (await vOpen('#history.open .hist-undo')) { await pseudoNow(V, false); await switched(V, 'Board history: going back', 8, '#history .hist-undo', 'Board history’s Put back'); await pseudoNow(V, true); }
          else ok(false, 'Board history offers to put the board back');
          await V.evaluate(() => window.__board21.historySheet.close()); await V.waitForTimeout(300);
          await markToasts(V); await V.locator('#toasts .toast:not(.out) button:not(.quiet)').last().click();
          if (await vOpen(NEW_TOAST)) { await V.waitForTimeout(250); await look('Board history: going back', 8, { sel: NEW_TOAST }, V); }
          else ok(false, 'going back’s Undo says so');
        } else ok(false, 'going back says so');
      } else ok(false, 'a version not like the board now offers Go back');
    } else ok(false, 'the second device’s Board history lists its versions');
    ok(!stuck.length, `set-up and Board history’s Put back follow a switch to English while they show${stuck.length ? `: ${stuck.join('; ')}` : ''}`);
    await vctx.close(); await U.c.close();

    // ---- What's left, scene by scene: the chunks done must be clean; the rest are the list still to do.
    const report = [];
    let left = 0, waiting = 0;
    console.log(`  Chunks 0 to ${UPTO} done. English still outside ［ ］:`);
    for (const [name, s] of scenes) {
      const english = Array.from(s.english), cut = Array.from(s.cut);
      report.push({ scene: name, chunk: s.chunk, checked: s.chunk <= UPTO, seconds: Math.round(s.ms / 100) / 10, english, cut });
      ok(s.seen > 0, `${name}: it showed`);
      if (s.chunk <= UPTO) ok(!english.length, `${name} (chunk ${s.chunk}): no English left outside ［ ］${english.length ? ': ' + english.join(' | ') : ''}`);
      else {
        console.log(`  · ${name} (chunk ${s.chunk}): ${english.length || 'none'}`);
        for (const e of english) console.log('      ' + (e.length > 140 ? e.slice(0, 139) + '…' : e));
        left += english.length; if (english.length) waiting++;
      }
      if (cut.length) console.log(`  ⚠ ${name}: ${cut.length} cut off (a warning for now): ${cut.slice(0, 4).join('; ')}${cut.length > 4 ? '; …' : ''}`);
    }
    console.log(`  ${report.filter(r => r.checked).length} scenes checked; ${left} pieces of English left in ${waiting} scenes for later chunks.`);
    // By chunk: its scenes, and the pieces of English in them.
    const perChunk = {};
    for (const r of report) { const c = perChunk[r.chunk] || (perChunk[r.chunk] = { scenes: 0, pieces: 0 }); c.scenes++; c.pieces += r.english.length; }
    console.log('  chunk  scenes  pieces');
    for (const k of Object.keys(perChunk).sort((a, b) => a - b)) console.log(`  ${k.padStart(5)}  ${String(perChunk[k].scenes).padStart(6)}  ${String(perChunk[k].pieces).padStart(6)}${+k <= UPTO ? '  done' : ''}`);
    fs.writeFileSync(OUT + 'board-pseudo.json', JSON.stringify({ upto: UPTO, perChunk, scenes: report }, null, 2));

    // Nothing saved holds the pseudo language: the board saves keys and data, never the words it shows (its records,
    // Board history, localStorage, and the Board Sync folder, all written while the pseudo language was on).
    const saved = await B(async () => {
      const hits = [], raw = window.__idbRaw;
      const has = (where, v) => { const s = typeof v === 'string' ? v : JSON.stringify(v), i = s ? s.indexOf('［') : -1; if (i >= 0) hits.push(`${where}: …${s.slice(Math.max(0, i - 30), i + 30)}…`); };
      const ask = q => new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
      for (const name of ['21Board', '21Board-history']) {
        const db = await ask(raw.open.call(indexedDB, name));
        for (const st of Array.from(db.objectStoreNames)) (await ask(raw.getAll.call(db.transaction(st).objectStore(st)))).forEach((v, i) => has(`${name} › ${st} › ${(v && (v.key || v.id)) || i}`, v));
        db.close();
      }
      for (let i = 0; i < localStorage.length; i++) has(`localStorage › ${localStorage.key(i)}`, localStorage.getItem(localStorage.key(i)));
      const walk = async (d, at) => { for await (const [n, h] of d.entries()) { if (h.kind === 'directory') await walk(h, `${at}/${n}`); else has(`folder ${at}/${n}`, await (await h.getFile()).text()); } };
      await walk(await navigator.storage.getDirectory(), '');
      return hits;
    });
    ok(!saved.length, `nothing saved holds the pseudo language${saved.length ? ': ' + saved.slice(0, 5).join(' | ') : ''}`);
    // Nor does an export's file name, which the browser saves: all pages, then a blank template.
    const fileNames = [];
    for (const i of [0, 2]) {
      await esc(2); await picker(); await page.click('#panel.open [data-ctl="export"]');
      if (!await open('#modal.open')) break;
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click(`#modal.open .btn[data-i="${i}"]`)]).catch(() => [null]);
      fileNames.push(dl ? dl.suggestedFilename() : 'no download');
      await page.waitForTimeout(400);
    }
    const pageCount = await B(() => window.__board21.pages.ids().length);
    ok(new RegExp(`^21Board ${pageCount} pages \\d{4}-\\d\\d-\\d\\d \\d{4}\\.21board$`).test(fileNames[0] || '') && / \d{4}-\d\d-\d\d \d{4} template\.21board$/.test(fileNames[1] || '') && !fileNames.join('').includes('［'),
      `nor does an export’s file name: all pages, and a blank template (${fileNames.join(' | ')})`);

    // Off again: the board's English, as before. Then the test's row is taken out.
    await B(() => window.__board21.boardPseudo(false)); await page.waitForTimeout(400);
    const back = await said();
    ok(JSON.stringify(back) === JSON.stringify(english) && back[5] === PROBE, `boardPseudo(false) brings back the board’s English (${JSON.stringify(back)})`);
    // The title bars of windows already open switch too, both ways: these were drawn in the pseudo language, then on again.
    const bars = () => B(() => Array.from(document.querySelectorAll('#desk .win-label'), b => `${b.title} | ${b.getAttribute('aria-label')}`));
    const plainBars = await bars();
    await B(() => window.__board21.boardPseudo(true)); await page.waitForTimeout(300);
    const pseudoBars = await bars();
    await B(() => window.__board21.boardPseudo(false)); await page.waitForTimeout(300);
    ok(plainBars.length > 1 && plainBars.every(x => !x.includes('［')) && pseudoBars.every(x => /^［[^A-Za-z］]+］ \| ［.+］$/.test(x)),
      `the title bars of open windows switch with boardPseudo, both ways (${plainBars[0]}; ${pseudoBars[0]})`);
    await B(() => { document.getElementById('pseudo-probe').remove(); delete self.BOARD21_WORDS.board['test.pseudoProbe']; });

    // No row missing, no {name} left empty, and no page errors.
    const missed = await B(() => window.__board21.wordsReport());
    ok(Array.isArray(missed) && !missed.length, `the board’s words: no row missing and no {name} left without a value (${JSON.stringify(missed)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }]
  ];
};
