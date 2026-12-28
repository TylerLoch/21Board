// 21Board apps: a widget in a window of its own (sdk/app.js), its folder (tools/apps.js), and the offline copy.
// The helpers and stand-ins are kept here, not in tests/lib.js.
'use strict';
module.exports = T => {
  const { fs, path, ROOT, ok, eventually, stubWeather, deploy, updateCheck, UPDATE_WAITS, stamped, STAMPED, boardUp, contrast, wordsOf, APPLE, BASE } = T;
  const vm = require('vm'), child = require('child_process');
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

  // ---- The registry's apps, and what each one's menu is (no check names which app uses which).
  const registry = () => { const box = { self: {} }; vm.runInNewContext(read('widgets/registry.js'), box); return Array.from(box.self.BOARD21_WIDGETS || []); };
  const APPS = registry().filter(w => w.app && !w.external);
  const appOf = id => APPS.find(w => w.id === id) || registry().find(w => w.id === id);
  const menuOf = id => ((appOf(id) || {}).app || {}).menu === 'strip' ? 'strip' : 'tab';
  const otherMenu = m => (m === 'tab' ? 'strip' : 'tab');
  const nameOf = id => { const w = appOf(id) || {}; return (w.app && w.app.name) || w.name; };
  const appsTool = () => require(path.join(ROOT, 'tools', 'apps.js'));
  const wordsTool = require(path.join(ROOT, 'tools', 'words.js'));

  // ---- The app's own words (sdk/app-words.js), as the page shows them: board rows in English, window rows in a language.
  const APPW = () => wordsTool.parse('sdk/app-words.js', read('sdk/app-words.js'));
  const aw = (key, name) => { const t = APPW(), row = (t.board && t.board[key]) || (t.window && t.window[key]); if (!row) throw new Error('no app word ' + key); return String(row.en).replace(/\{name\}/g, name || ''); };
  const awIn = (key, lang) => APPW().window[key][lang];
  // The SDK's four language names, each in its own words.
  const SDK_NAMES = () => vm.runInNewContext('(' + /var NAMES = (\{[^}]*\});/.exec(read('sdk/board21.js'))[1] + ')');

  // ---- The board's colors, from board.js and index.html themselves.
  function boardColors() {
    const b = read('board.js'), html = read('index.html');
    const fn = name => { const s = b.indexOf('  function ' + name + '('); return b.slice(s, b.indexOf('\n  }\n', s) + 4); };
    const PALETTES = /const PALETTES = (\{[\s\S]*?\n {2}\});/.exec(b)[1], ACCENTS = /const ACCENTS = (\{[\s\S]*?\n {2}\});/.exec(b)[1];
    const src = [fn('mixHex'), fn('luminance'), /const contrast = [^\n]*/.exec(b)[0], /const TITLE_INK = [^\n]*/.exec(b)[0], fn('focusTint'),
      `({ mixHex, focusTint, PALETTES: ${PALETTES}, ACCENTS: ${ACCENTS} })`].join('\n');
    const C = vm.runInNewContext(src);
    const vars = n => Array.from(html.matchAll(new RegExp('--' + n + ':\\s*(#[0-9a-f]{6})', 'gi')), m => m[1].toLowerCase());
    const bt = vars('titlebar'), bf = vars('focus-title');
    C.blue = { light: { faint: bt[0], focus: bf[0] }, dark: { faint: bt[1], focus: bf[1] } };
    // A title bar's tint, as the board draws it: faint, or stronger while focused.
    C.tint = (accent, dark, focused) => {
      if (accent === 'blue') return C.blue[dark ? 'dark' : 'light'][focused ? 'focus' : 'faint'];
      const c = C.ACCENTS[accent][dark ? 1 : 0];
      return focused ? C.focusTint(c, dark) : C.mixHex(c, dark ? '#1e1e1e' : '#ffffff', dark ? 0.8 : 0.92);
    };
    return C;
  }
  const hex = c => { const m = String(c).match(/[\d.]+/g); return /^#/.test(String(c).trim()) ? String(c).trim().toLowerCase() : '#' + m.slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''); };

  // ---- Stand-ins (each checked in headless Chromium).
  // Our title bar: navigator.windowControlsOverlay on navigator itself, which hides the real one on Navigator.prototype
  // (headless Chromium has one that's never visible). Its area: the window's width less 138 by 33, all 0 while not
  // visible. geometrychange on resize, and window.__tb(visible) switches it.
  const TITLE_BAR = visible => {
    if (window.top !== window) return;
    let vis = visible;
    const o = new EventTarget();
    Object.defineProperty(o, 'visible', { get: () => vis });
    o.getTitlebarAreaRect = () => (vis ? new DOMRect(0, 0, Math.max(0, innerWidth - 138), 33) : new DOMRect(0, 0, 0, 0));
    Object.defineProperty(navigator, 'windowControlsOverlay', { value: o, configurable: true });
    const fire = () => o.dispatchEvent(new Event('geometrychange'));
    addEventListener('resize', fire);
    window.__tb = v => { vis = !!v; fire(); };
  };
  // An installed window: the (display-mode: …) queries answer from a list, standalone at first, and window.__display(mode,
  // on) switches one and fires every listener. Every other query goes to the real matchMedia.
  const DISPLAY = () => {
    if (window.top !== window) return;
    const real = window.matchMedia.bind(window), modes = { standalone: true }, lists = [];
    window.matchMedia = q => {
      const m = /^\s*\(\s*display-mode\s*:\s*([a-z-]+)\s*\)\s*$/i.exec(String(q));
      if (!m) return real(q);
      const l = new EventTarget(), k = m[1].toLowerCase();
      Object.defineProperty(l, 'matches', { get: () => !!modes[k] });
      l.media = String(q); l.onchange = null;
      l.addListener = f => l.addEventListener('change', f);
      l.removeListener = f => l.removeEventListener('change', f);
      lists.push(l);
      return l;
    };
    window.__display = (k, on) => { modes[k] = !!on; for (const l of lists) { const e = new Event('change'); e.matches = l.matches; e.media = l.media; l.dispatchEvent(e); if (typeof l.onchange === 'function') l.onchange(e); } };
  };
  // An iPad or iPhone Home Screen app: navigator.standalone, and no window controls overlay, as in Safari.
  const HOME_SCREEN = () => { if (window.top !== window) return; delete Navigator.prototype.windowControlsOverlay; Object.defineProperty(navigator, 'standalone', { value: true, configurable: true }); };
  // A browser with no mini window.
  const NO_PIP = () => { try { delete window.documentPictureInPicture; } catch (e) { /* (none) */ } };
  // The widget's menu as it last sent it, in window.__wmenu.
  const MENU_SPY = () => { if (window.top !== window) return; addEventListener('message', e => { const m = e.data; if (m && m.b21 && m.type === 'menu' && Array.isArray(m.items)) window.__wmenu = m.items; }); };
  // The devices' sizes and safe areas [top, right, bottom, left].
  const DEV = {
    chromebook: { viewport: { width: 500, height: 400 }, ins: [0, 0, 0, 0] },
    max: { viewport: { width: 1366, height: 720 }, ins: [0, 0, 0, 0] },
    panel: { viewport: { width: 1920, height: 1080 }, ins: [0, 0, 0, 0] },
    ipad: { viewport: { width: 820, height: 1180 }, ins: [24, 0, 20, 0] },
    ipadL: { viewport: { width: 1180, height: 820 }, ins: [24, 0, 20, 0] },
    iphone: { viewport: { width: 393, height: 852 }, ins: [59, 0, 34, 0] },
    iphoneL: { viewport: { width: 852, height: 393 }, ins: [0, 59, 21, 59] }
  };

  // A context for apps: no service worker (suites 2 to 4), Chicago's time, and what it stands in for.
  async function appContext(browser, { dev = 'chromebook', bar, display, home, pip = true, opts = {} } = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: DEV[dev].viewport, serviceWorkers: 'block', timezoneId: 'America/Chicago', locale: 'en-US' }, home ? { hasTouch: true } : {}, opts));
    if (bar !== undefined) await ctx.addInitScript(TITLE_BAR, bar);
    if (display) await ctx.addInitScript(DISPLAY);
    if (home) await ctx.addInitScript(HOME_SCREEN);
    if (!pip) await ctx.addInitScript(NO_PIP);
    await ctx.addInitScript(MENU_SPY);
    return ctx;
  }
  const errors = [];
  const watch = p => { p.on('pageerror', e => { if (!/Not saved yet/.test(e.message)) errors.push(e.message); }); return p; };   // (the Timer doesn't catch a failed save())
  const appUrl = (id, q = '', base = BASE) => `${base}widgets/${id}/app/${q}`;
  // The widget's frame in a page (or the mini window), and whether its SDK is connected to the app.
  const wframe = p => p.frames().find(f => /^b21-board:app-/.test(f.name())) || null;
  const isConnected = async p => { const f = wframe(p); return !!f && await f.evaluate(() => !!(window.Board21 && Board21.context && Board21.context.host === 'app')).catch(() => false); };
  const connected = (p, ms = 10000) => eventually(() => isConnected(p), ms);
  const ctxOf = async p => { const f = wframe(p); return f ? f.evaluate(() => JSON.parse(JSON.stringify(Board21.context))) : null; };
  // Opens an app's address, with the safe-area insets set first (CDP), and waits for its widget.
  async function openApp(ctx, id, q = '', { ins, base, wait = true } = {}) {
    const p = watch(await ctx.newPage());
    if (ins && ins.some(Boolean)) { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ins[0], right: ins[1], bottom: ins[2], left: ins[3] } }); }
    const res = await p.goto(appUrl(id, q, base));
    if (wait && res && res.ok()) { await connected(p); await p.waitForTimeout(400); }
    return p;
  }
  // Which of the three draws the name ⌄: 'bar' (our title bar), 'strip', 'tab', or 'none'.
  const shown = p => p.evaluate(() => {
    const bar = document.getElementById('bar'), tab = document.getElementById('tab');
    if (!bar || !tab) return 'none';
    const on = e => !e.hidden && getComputedStyle(e).display !== 'none';
    return on(bar) && on(tab) ? 'two' : on(bar) ? (bar.classList.contains('strip') ? 'strip' : 'bar') : on(tab) ? 'tab' : 'none';
  });
  const rect = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
  const near = (a, b, d = 1) => Math.abs(a - b) <= d;
  const label = p => p.evaluate(() => { const g = id => document.getElementById(id); const b = [g('barbtn'), g('tabbtn')].find(x => x && !x.closest('[hidden]')); return b ? b.id : null; });
  // Settings shows, once it has turned (its face stops being hidden from screen readers when the turn ends).
  const isFlipped = p => p.evaluate(() => { const b = document.getElementById('back'); return !!b && b.getAttribute('aria-hidden') === 'false'; });
  const popOpen = p => p.evaluate(() => { const e = document.getElementById('pop'); return !!e && !e.hidden; });
  const openList = async p => { if (await popOpen(p)) return; const b = await label(p); await p.click('#' + b); await p.waitForTimeout(250); };
  // The list as drawn: '—' a line, '# Warning' a heading, '(Off 1m 2m 5m)' a number row, and each row's words.
  const listRows = p => p.evaluate(() => {
    const out = [], walk = e => {
      if (e.matches('hr, [role="separator"]')) out.push('—');
      else if (e.matches('[role="group"]') && !e.querySelector(':scope > [role="menuitemradio"]')) Array.from(e.children).forEach(walk);
      else if (e.matches('[role="group"]')) out.push('(' + Array.from(e.querySelectorAll('button')).map(b => b.innerText.trim()).join(' ') + ')');
      else if (e.matches('button')) out.push((e.disabled ? '(off) ' : '') + e.innerText.replace(/\s+/g, ' ').trim());
      else out.push('# ' + e.innerText.trim());
    };
    Array.from(document.querySelectorAll('#pop > *')).forEach(walk);
    return out;
  });
  const pick = async (p, text) => { await p.locator('#pop [role="menuitem"]', { hasText: text }).first().click(); await p.waitForTimeout(150); };
  const settings = async p => { await openList(p); if (await popOpen(p)) { await p.click('#pop [data-id="app:settings"]'); await p.waitForTimeout(150); } await eventually(() => isFlipped(p), 3000); await p.waitForTimeout(150); };
  // Reset…, at the foot of Settings: its question.
  const askReset = async p => { if (!await isFlipped(p)) await settings(p); const r = p.locator('#rows [data-id="app:reset"]'); if (await r.count()) await r.click(); await p.waitForTimeout(150); };
  const backLabels = p => p.$$eval('#rows button.row', bs => bs.map(b => (b.querySelector('.lab') || b).innerText.trim()));
  // The first menu the registry asks for, as listRows reads it: the widget's rows that app.first names and it shows now,
  // in its order, greyed ones greyed, a number row as its choices, each group under its heading, and a line where the
  // widget has one between them; then Mini window where app.pip asks and the browser has one, and Settings, with a line
  // between each part. (A group runs from a line or a heading to the next. A row can be named by its id's start: recent, for recent:volcano.)
  const firstMenu = async (p, id) => {
    const a = appOf(id).app, first = a.first || [], items = await p.evaluate(() => window.__wmenu || []);
    const pip = !!a.pip && await p.evaluate(() => 'documentPictureInPicture' in window);
    const groups = [{ line: false, head: '', any: false, rows: [] }];
    for (const i of items.filter(Boolean)) {
      const g = groups[groups.length - 1];
      if (i.separator) groups.push({ line: true, head: '', any: false, rows: [] });
      else if (i.heading && (g.any || g.head)) groups.push({ line: false, head: i.label, any: false, rows: [] });
      else if (i.heading) g.head = i.label;
      else {
        g.any = true;
        if ((first.includes(i.id) || (i.checked !== undefined && first.includes(String(i.id).split(':')[0]))) && !i.swatches && !i.sub) g.rows.push(i.choices ? '(' + i.choices.map(c => c.label).join(' ') + ')' : (i.disabled ? '(off) ' : '') + i.label);
      }
    }
    const widget = [];
    let gap = false;
    for (const g of groups) {
      gap = gap || g.line;
      if (!g.rows.length) continue;
      widget.push(...(widget.length && gap ? ['—'] : []), ...(g.head ? ['# ' + g.head] : []), ...g.rows);
      gap = false;
    }
    return [widget, pip ? [aw('pip')] : [], [aw('settings')]].filter(x => x.length).reduce((all, x) => (all.length ? all.concat('—', x) : x), []);
  };
  const backRow = (p, text) => p.locator('#rows button', { hasText: text }).first();
  const doneFlip = async p => { await p.click('#done'); await eventually(async () => !await isFlipped(p), 3000); await p.waitForTimeout(150); };
  // The app's database, read straight from IndexedDB. (Opened as the app opens it, so a read never leaves a database
  // without its store behind.)
  const records = p => p.evaluate(() => new Promise((res, rej) => {
    const o = indexedDB.open('21Board-apps', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('records');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => {
      const db = o.result, out = {};
      if (!db.objectStoreNames.contains('records')) { db.close(); res(out); return; }
      const c = db.transaction('records').objectStore('records').openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else { db.close(); res(out); } };
      c.onerror = () => rej(c.error);
    };
  }));
  const putRecord = (p, key, value) => p.evaluate(([key, value]) => new Promise((res, rej) => {
    const o = indexedDB.open('21Board-apps', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('records');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { const db = o.result, t = db.transaction('records', 'readwrite'); t.objectStore('records').put(value, key); t.oncomplete = () => { db.close(); res(); }; t.onerror = () => rej(t.error); };
  }), [key, value]);
  // A pixel of the page, as drawn: [r, g, b].
  const pixel = async (p, x, y) => {
    const png = await p.screenshot({ clip: { x, y, width: 1, height: 1 } });
    return p.evaluate(async b64 => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)); }, png.toString('base64'));
  };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const sameColor = (a, b, d = 4) => a.every((v, i) => Math.abs(v - b[i]) <= d);
  // The widget's own background at its top or bottom edge, read in its frame: the biggest thing there.
  const widgetEdge = (p, where) => wframe(p).evaluate(where => {
    const fw = document.documentElement.clientWidth, fh = document.documentElement.clientHeight;
    let e = document.elementFromPoint(fw / 2, where === 'top' ? 1 : fh - 1);
    for (; e && e.nodeType === 1; e = e.parentElement) {
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (r.width < fw * 0.9 || r.height < fh * 0.5) continue;
      const img = cs.backgroundImage, cols = /^linear-gradient/.test(img || '') ? (img.match(/rgba?\([^)]*\)/g) || []) : [];
      if (cols.length) return (where === 'top' ? cols[0] : cols[cols.length - 1]);
      const m = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
      if (m.length >= 3 && (m.length < 4 || m[3] > 0.5)) return cs.backgroundColor;
    }
    return 'rgb(255, 255, 255)';
  }, where).then(c => c.match(/[\d.]+/g).slice(0, 3).map(v => Math.round(+v)));
  // Every message the app shows from now on, in order, in window.__said.
  const listen = p => p.evaluate(() => { window.__said = []; const t = document.getElementById('toast'); new MutationObserver(() => { const s = t.querySelector('span').textContent; if (t.classList.contains('on') && window.__said[window.__said.length - 1] !== s) window.__said.push(s); }).observe(t, { subtree: true, childList: true, characterData: true, attributes: true }); });
  // Starts the Timer in its frame (its own Start button).
  const startTimer = async p => { await wframe(p).locator('#go').click(); await p.waitForTimeout(400); };
  // Out of sight: document.visibilityState as the test sets it, with window.__sight('hidden') or ('visible').
  const SIGHT = () => {
    if (window.top !== window) return;
    let seen = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => seen });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => seen !== 'visible' });
    window.__sight = v => { seen = v; document.dispatchEvent(new Event('visibilitychange')); };
  };

  return [
  // ======================================================================================================================
  ['Apps: each app’s folder, manifest, and icons come from the registry, and the offline copy holds them', async (browser) => {
    errors.length = 0;
    ok(['timer', 'weather', 'calculator', 'name-picker', 'carrots'].every(id => APPS.some(w => w.id === id)), `21Timer, Weather, Calculator, Name Picker, and Carrots are apps (${APPS.map(w => w.id).join(', ') || 'none'})`);
    // 1. The folders are the registry's.
    let r;
    const run = child.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'apps.js'), '--check'], { encoding: 'utf8' });
    r = (run.stdout + run.stderr).trim();
    ok(run.status === 0, 'node tools/apps.js --check finds every app folder as the registry gives it ' + r);
    let tool = null;
    try { tool = appsTool(); } catch (e) { ok(false, 'tools/apps.js loads as a module: ' + e.message); }
    if (tool) {
      const reg = read('widgets/registry.js'), renamed = reg.replace("name: '21Timer'", "name: '21Timer Two'");
      const p1 = tool.check({ root: ROOT, files: { 'widgets/registry.js': renamed } });
      ok(renamed !== reg && p1.some(x => x.includes('widgets/timer/app/index.html')) && p1.some(x => x.includes('widgets/timer/app/manifest.webmanifest')), 'a renamed app makes its page and manifest stale: ' + p1.join(' | '));
      const one = (files, what) => { const p = tool.check({ root: ROOT, files }); ok(p.length === 1, `${what} is one problem: ${p.join(' | ') || 'none'}`); };
      one({ 'widgets/timer/app/icon-192.png': null }, 'a missing icon');
      one({ 'widgets/weather/app/notes.txt': 'hello' }, 'another file in an app folder');
      one({ 'widgets/dice/app/index.html': '<!DOCTYPE html>' }, 'an app folder for a widget with no app');
      ok(tool.check({ root: ROOT }).length === 0, 'and the folders as they are have none');
    }
    // 2. Each app entry is one the board reads.
    for (const w of APPS) {
      const a = w.app;
      ok(['tab', 'strip'].includes(a.menu) && (a.name === undefined || typeof a.name === 'string') && ['first', 'undo', 'switches'].every(k => a[k] === undefined || (Array.isArray(a[k]) && a[k].every(x => typeof x === 'string'))) && (a.pip === undefined || a.pip === true),
        `${w.id}: its app has a menu of tab or strip, a name or none, lists of ids, and pip or none (${JSON.stringify(a)})`);
    }
    // 3. Each manifest.
    for (const w of APPS) {
      let m = null;
      try { m = JSON.parse(read(`widgets/${w.id}/app/manifest.webmanifest`)); } catch (e) { /* (none) */ }
      ok(!!m && m.id === '21board-' + w.id && m.name === nameOf(w.id) && m.short_name === nameOf(w.id) && m.start_url === './' && m.scope === './' && (m.display_override || [])[0] === 'window-controls-overlay' &&
        m.launch_handler && m.launch_handler.client_mode === 'focus-existing' && Array.isArray(m.icons) && m.icons.length === 3,
      `${w.id}: its manifest names the app, starts and stays in its folder, asks for our title bar first, brings its window forward, and has three icons`);
    }
    // 4. Each icon is the registry's, drawn at its size.
    const ctx = await browser.newContext({ viewport: { width: 600, height: 600 } });
    const page = watch(await ctx.newPage());
    await page.goto(BASE + 'widgets/registry.js');
    if (tool) {
      for (const w of APPS) for (const [file, shape, size] of tool.PNGS) {
        let png = null;
        try { png = fs.readFileSync(path.join(ROOT, 'widgets', w.id, 'app', file)).toString('base64'); } catch (e) { /* (none) */ }
        const diff = png && await page.evaluate(async ([svg, png, size]) => {
          const draw = async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.drawImage(i, 0, 0, size, size); return g.getImageData(0, 0, size, size).data; };
          if ((await new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r(0); i.src = 'data:image/png;base64,' + png; })) !== size) return 1;
          const a = await draw('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), b = await draw('data:image/png;base64,' + png);
          let off = 0;
          for (let k = 0; k < a.length; k += 4) if (Math.max(Math.abs(a[k] - b[k]), Math.abs(a[k + 1] - b[k + 1]), Math.abs(a[k + 2] - b[k + 2]), Math.abs(a[k + 3] - b[k + 3])) > 48) off++;
          return off / (size * size);
        }, [tool.iconSVG(w, shape, size), png, size]);
        ok(png && diff < 0.01, `${w.id}: ${file} is its registry icon on its color, ${size} × ${size} (${png ? (diff * 100).toFixed(2) + '% of pixels off' : 'missing'})`);
      }
    }
    // 5. The offline copy's list.
    const box = { addEventListener() {} };
    box.self = box;
    box.importScripts = f => vm.runInContext(read(f), box);
    vm.createContext(box);
    let PRECACHE = [];
    try { PRECACHE = vm.runInContext(read('sw.js') + '\n;PRECACHE;', box); } catch (e) { ok(false, 'sw.js runs: ' + e.message); }
    ok(PRECACHE.includes('sdk/app.js') && PRECACHE.includes('sdk/app-words.js'), 'the offline copy has the app host and its words');
    for (const w of APPS) {
      const under = PRECACHE.filter(f => f.startsWith(`widgets/${w.id}/app/`)).map(f => f.slice(`widgets/${w.id}/app/`.length)).sort();
      const want = tool ? [''].concat(tool.FILES).sort() : ['?'];
      ok(JSON.stringify(under) === JSON.stringify(want), `${w.id}: the offline copy has its app’s address and its files, as tools/apps.js writes them (${under.join(', ')})`);
      const page = (() => { try { return read(`widgets/${w.id}/app/index.html`); } catch (e) { return ''; } })();
      const loads = Array.from(page.matchAll(/\s(?:src|href)="([^"#?]+)"/g), m => path.posix.normalize(path.posix.join(`widgets/${w.id}/app/`, m[1])));
      const man = (() => { try { return JSON.parse(read(`widgets/${w.id}/app/manifest.webmanifest`)).icons.map(i => `widgets/${w.id}/app/${i.src}`); } catch (e) { return []; } })();
      const font = (/\b(fonts\/[\w.-]+\.woff2)/.exec((() => { try { return read('sdk/app.js'); } catch (e) { return ''; } })()) || [])[1];
      const all = loads.concat(man, font ? [font] : []);
      const missing = all.filter(f => !PRECACHE.includes(f));
      ok(loads.length >= 5 && font && !missing.length, `${w.id}: every file its page loads is in the offline copy (${missing.join(', ') || all.length + ' files'})`);
    }
    const strays = PRECACHE.filter(f => /^widgets\/[^/]+\/app\/./.test(f) && !fs.existsSync(path.join(ROOT, f)));
    ok(!strays.length, 'nothing in an app folder is listed that isn’t there ' + strays.join(', '));
    // 6. Chromium reads each manifest and can install each app.
    for (const w of APPS) {
      const res = await page.goto(appUrl(w.id));
      if (!res || !res.ok()) { ok(false, `${w.id}: its app’s page is there`); continue; }
      await connected(page);
      const cdp = await ctx.newCDPSession(page);
      const man = await cdp.send('Page.getAppManifest').catch(e => ({ errors: [{ message: e.message }] }));
      const inst = await cdp.send('Page.getInstallabilityErrors').catch(e => ({ installabilityErrors: [{ errorId: e.message }] }));
      ok(!(man.errors || []).length && !(inst.installabilityErrors || []).length, `${w.id}: Chromium reads its manifest and can install it (${JSON.stringify((man.errors || []).concat(inst.installabilityErrors || []))})`);
      await cdp.detach();
    }
    await ctx.close();
    // 7.
    ok(stamped(), STAMPED);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // ======================================================================================================================
  ['Apps: the title bar, the tab, and the strip, clear of notches and rounded corners', async (browser) => {
    errors.length = 0;
    const B = boardColors();
    // 1. Our title bar: the bar from 0 to 33, the widget below it, the name alone, clear of Chrome's 138 px.
    for (const dev of ['chromebook', 'max']) {
      const ctx = await appContext(browser, { dev, bar: true });
      const { width: vw, height: vh } = DEV[dev].viewport;
      for (const w of APPS) {
        if (w.id === 'weather') await stubWeather(ctx);
        const p = await openApp(ctx, w.id);
        const bar = await rect(p, '#bar'), fr = await rect(p, '#frame'), btn = await rect(p, '#barbtn');
        ok(await shown(p) === 'bar' && bar && bar.y === 0 && near(bar.h, 33) && fr && near(fr.y, 33) && near(fr.x, 0) && near(fr.w, vw) && near(fr.b, vh),
          `${w.id} at ${vw} × ${vh}: our title bar is 0 to 33 and the widget fills the window below it (${JSON.stringify({ bar, fr })})`);
        const over = await p.evaluate(([vw, vh]) => [[vw / 2, 40], [8, vh - 8], [vw - 8, vh / 2], [vw / 2, vh - 8]].every(([x, y]) => document.elementFromPoint(x, y) === document.getElementById('frame')), [vw, vh]);
        ok(over, `${w.id} at ${vw} × ${vh}: nothing of the app’s sits over the widget`);
        ok(btn && btn.x >= 0 && btn.r <= vw - 138 && btn.y >= 0 && btn.b <= 33, `${w.id} at ${vw} × ${vh}: the name ⌄ sits in the title bar area, clear of the 138 px (${JSON.stringify(btn)})`);
        if (w.id === 'timer' || dev === 'chromebook') {
          const look = await p.evaluate(() => {
            const g = e => getComputedStyle(e).getPropertyValue('-webkit-app-region') || getComputedStyle(e).getPropertyValue('app-region');
            const bar = document.getElementById('bar'), b = document.getElementById('barbtn');
            return { drag: g(bar), nodrag: g(b), bg: getComputedStyle(bar).backgroundColor, ink: getComputedStyle(b.querySelector('.name') || b).color, meta: (document.querySelector('meta[name="theme-color"]') || {}).content || '' };
          });
          ok(look.drag === 'drag' && look.nodrag === 'no-drag', `${w.id}: the bar moves the window and the button doesn’t (${look.drag}, ${look.nodrag})`);
          ok(contrast(look.ink, look.bg) >= 4.5 && hex(look.meta) === hex(look.bg), `${w.id}: its name reads at 4.5:1 or more (${contrast(look.ink, look.bg).toFixed(2)}), and theme-color is the bar’s (${look.meta}, ${hex(look.bg)})`);
        }
        if (w.id === 'timer') {
          await startTimer(p);
          await p.waitForTimeout(1200);
          const said = await p.evaluate(() => [document.getElementById('barbtn').innerText.replace(/\s+/g, ' ').trim(), document.title]);
          ok(said[0] === nameOf('timer') && said[1] === nameOf('timer'), `21Timer running: the name ⌄ and the window’s title read the app’s name alone (${JSON.stringify(said)})`);
          if (dev === 'chromebook') {
            const tints = await p.evaluate(async () => {
              const bg = () => getComputedStyle(document.getElementById('bar')).backgroundColor;
              const on = bg();
              document.hasFocus = () => false; dispatchEvent(new Event('blur'));
              await new Promise(r => setTimeout(r, 300));
              const off = bg();
              document.hasFocus = () => true; dispatchEvent(new Event('focus'));
              await new Promise(r => setTimeout(r, 300));
              return [on, off, bg()];
            });
            ok(hex(tints[0]) === B.tint('blue', false, true) && hex(tints[1]) === B.tint('blue', false, false) && tints[2] === tints[0],
              `the bar takes the board’s stronger tint while the window has focus, and its faint tint while it hasn’t (${tints.map(hex).join(', ')})`);
          }
        }
        await p.close();
      }
      await ctx.close();
    }
    // 2. Our title bar switched off, in an installed window: the small tab, whatever the app's menu.
    for (const touch of [false, true]) {
      const ctx = await appContext(browser, { bar: true, display: true, opts: touch ? { hasTouch: true } : {} });
      for (const w of APPS) {
        if (w.id === 'weather') await stubWeather(ctx);
        for (const q of ['', '?menu=strip']) {
          if (touch && q) continue;
          const p = await openApp(ctx, w.id, q);
          const before = await shown(p);
          await p.evaluate(() => window.__tb(false)); await p.waitForTimeout(200);
          const off = await shown(p);
          await p.evaluate(() => window.__display('fullscreen', true)); await p.waitForTimeout(200);
          const full = await shown(p);
          await p.evaluate(() => { window.__display('fullscreen', false); window.__tb(true); }); await p.waitForTimeout(200);
          const back = await shown(p);
          const choice = q ? 'strip' : menuOf(w.id);
          ok(before === 'bar' && off === 'tab' && full === choice && back === 'bar', `${w.id}${q}${touch ? ' with touch' : ''}: our title bar, switched off the small tab, full screen the app’s ${choice}, on again our title bar (${[before, off, full, back].join(', ')})`);
          await p.close();
        }
      }
      await ctx.close();
    }
    // 3. No title bar (a browser tab): the app's own choice, or ?menu='s; under our title bar ?menu= changes nothing.
    {
      const ctx = await appContext(browser);
      await stubWeather(ctx);
      for (const w of APPS) {
        const m = menuOf(w.id), got = {};
        for (const q of ['', '?menu=' + otherMenu(m), '?menu=Strip', '?menu=x']) { const p = await openApp(ctx, w.id, q); got[q] = await shown(p); await p.close(); }
        ok(got[''] === m && got['?menu=' + otherMenu(m)] === otherMenu(m) && got['?menu=Strip'] === m && got['?menu=x'] === m, `${w.id}: with no title bar its own choice, ${m}; ?menu=${otherMenu(m)} swaps it; ?menu=Strip and ?menu=x don’t (${JSON.stringify(got)})`);
      }
      await ctx.close();
      const ctx2 = await appContext(browser, { bar: true });
      const p = await openApp(ctx2, 'timer', '?menu=' + otherMenu(menuOf('timer')));
      ok(await shown(p) === 'bar', 'under our title bar, ?menu= changes nothing');
      await ctx2.close();
    }
    // 4. Nothing pushed down but the strip.
    {
      const ctx = await appContext(browser);
      let p = await openApp(ctx, 'timer', '?menu=tab');
      const fr = await rect(p, '#frame'), tap = await rect(p, '#tabbtn'), pill = await rect(p, '#tabbtn .pill');
      ok(fr && near(fr.x, 0) && near(fr.y, 0) && near(fr.w, 500) && near(fr.h, 400), `with the tab, the widget gets the whole window (${JSON.stringify(fr)})`);
      ok(tap && pill && near(tap.y, 0) && near(tap.h, 44) && near(pill.h, 32) && near(tap.x + tap.w / 2, 250), `the tab: top center, 44 px to tap and 32 drawn (${JSON.stringify({ tap, pill })})`);
      const reach = () => wframe(p).evaluate(() => Board21.context.window.tab);
      // (the Timer's keypad: the top of its first key, in the widget's px)
      const keyTop = async () => { await wframe(p).locator('#typeChip').click(); await p.waitForTimeout(400); return wframe(p).evaluate(() => { const b = document.querySelector('#keys button'); return b ? Math.round(b.getBoundingClientRect().top) : null; }); };
      const t1 = await reach(), k1 = await keyTop();
      ok(near(t1, 44), `the widget is told the tab reaches 44 px into its window (${t1})`);
      await p.close();
      p = await openApp(ctx, 'timer', '?menu=strip');
      const fr2 = await rect(p, '#frame'), bar = await rect(p, '#bar'), btn = await rect(p, '#barbtn');
      ok(fr2 && near(fr2.y, 44) && near(fr2.w, 500) && near(fr2.b, 400) && bar && near(bar.h, 44) && btn && near(btn.x + btn.w / 2, 250), `with the strip, the widget starts below its 44 px, its button centered (${JSON.stringify({ fr2, bar, btn })})`);
      const t2 = await reach(), k2 = await keyTop();
      ok(t2 === 0, `with the strip, nothing reaches into the widget’s window (${t2})`);
      ok(k1 >= 50 && k2 < k1, `the Timer’s keypad starts below the tab, and higher with the strip (${k1} and ${k2} px)`);
      await ctx.close();
    }
    // 5. Safe areas: every control and the widget inside them, and the widget's color to the edges.
    for (const dev of ['iphone', 'iphoneL', 'ipadL']) {
      const ctx = await appContext(browser, { dev, home: true });
      const { width: vw, height: vh } = DEV[dev].viewport, ins = DEV[dev].ins;
      for (const [id, m] of [['timer', 'tab'], ['calculator', 'strip']]) {
        const p = await openApp(ctx, id, '?menu=' + m, { ins });
        const inside = r => !!r && r.w > 0 && r.x >= ins[3] - 0.5 && r.y >= ins[0] - 0.5 && r.r <= vw - ins[1] + 0.5 && r.b <= vh - ins[2] + 0.5;
        const got = {};
        got.name = await rect(p, m === 'tab' ? '#tabbtn' : '#barbtn');
        got.frame = await rect(p, '#frame');
        await openList(p); got.list = await rect(p, '#pop');
        await p.keyboard.press('Escape'); await p.waitForTimeout(150);
        await settings(p); got.done = await rect(p, '#done'); got.rows = await rect(p, '#rows');
        await askReset(p); got.ask = await rect(p, '#ask .card');
        await p.keyboard.press('Escape'); await p.waitForTimeout(150);
        await doneFlip(p);
        await wframe(p).evaluate(() => Board21.toast('Hello.')); await p.waitForTimeout(500); got.toast = await rect(p, '#toast');
        const out = Object.keys(got).filter(k => !inside(got[k]));
        ok(!out.length, `${id} with the ${m} on ${dev} (${vw} × ${vh}): the name ⌄, the list, Settings, Reset’s question, a message, and the widget sit inside the safe area (${out.map(k => k + ' ' + JSON.stringify(got[k])).join('; ') || 'all inside'})`);
        const bottom = await pixel(p, vw - 2, vh - 2), wb = await widgetEdge(p, 'bottom');
        const top = m === 'tab' ? await pixel(p, 1, 1) : null, wt = m === 'tab' ? await widgetEdge(p, 'top') : null;
        ok(sameColor(bottom, wb) && (!top || sameColor(top, wt)), `${id} on ${dev}: the widget’s own color runs to the edges (${JSON.stringify({ top, wt, bottom, wb })})`);
        await p.close();
      }
      await ctx.close();
    }
    // On a real iPad or iPhone, at least 32 px at the top and 24 at the bottom, where iOS takes a drag. A page iOS starts
    // below its status bar keeps none at the top.
    for (const [dev, size, ins, T, B] of [['ipadL', {}, DEV.ipadL.ins, 32, 24], ['iphoneL', { screen: { width: 393, height: 852 } }, DEV.iphoneL.ins, 32, 24],
      ['iphone', { viewport: { width: 393, height: 793 }, screen: { width: 393, height: 852 } }, [0, 0, 34, 0], 0, 34]]) {
      const ctx = await appContext(browser, { dev, home: true, opts: size });
      await ctx.addInitScript(APPLE);
      const p = await openApp(ctx, 'timer', '?menu=tab', { ins }), H = p.viewportSize().height;
      const got = { name: await rect(p, '#tabbtn'), frame: await rect(p, '#frame') };
      ok(got.name && near(got.name.y, T) && got.frame && near(got.frame.y, T) && got.frame.b <= H - B + 0.5, `21Timer on a real ${dev}: the name ⌄ and the widget start ${T} px down and end ${B} px up (${JSON.stringify(got)})`);
      await ctx.close();
    }
    // The longest list, on the smallest iPhone on its side: every row still shows, down to Settings.
    {
      const ctx = await appContext(browser, { dev: 'iphoneL', home: true, opts: { viewport: { width: 667, height: 375 }, screen: { width: 375, height: 667 } } });
      await ctx.addInitScript(APPLE);
      const p = await openApp(ctx, 'calculator', '?menu=strip', { ins: [0, 0, 0, 0] });
      await openList(p);
      const list = await rect(p, '#pop'), set = await rect(p, '#pop [data-id="app:settings"]');
      ok(list && set && list.y >= 31.5 && list.b <= 375 - 23.5 && set.b <= list.b, `the Calculator on an iPhone on its side: its list shows Settings, inside the edges (${JSON.stringify({ list, set })})`);
      await ctx.close();
    }
    // 6. The panel: the tab and the strip grow.
    {
      const ctx = await appContext(browser, { dev: 'panel' });
      let p = await openApp(ctx, 'timer', '?menu=tab');
      const tap = await rect(p, '#tabbtn'), pill = await rect(p, '#tabbtn .pill');
      const big = await wframe(p).evaluate(() => [Board21.context.window.tab, Board21.context.window.zoom]);
      ok(big && near(big[0] * big[1], 66), `on the panel the tab reaches 66 px of the screen into the widget (${big && big.join(' at zoom ')})`);
      await p.close();
      p = await openApp(ctx, 'timer', '?menu=strip');
      const bar = await rect(p, '#bar');
      ok(tap && pill && bar && near(pill.h, 48) && near(tap.h, 66) && near(bar.h, 66), `on a 1920 × 1080 panel the tab is 48 px drawn and 66 to tap, the strip 66 (${[pill && pill.h, tap && tap.h, bar && bar.h].join(', ')})`);
      await ctx.close();
    }
    // 7. The Calculator's Hide the answer, clear of the strip.
    for (const dev of ['ipadL', 'panel', 'iphoneL']) {
      const ctx = await appContext(browser, { dev, home: dev !== 'panel' });
      const p = await openApp(ctx, 'calculator', '?menu=strip', { ins: DEV[dev].ins });
      const fr = await p.$eval('#frame', f => { const r = f.getBoundingClientRect(); return { x: r.x, y: r.y, s: r.width / f.offsetWidth }; }).catch(() => null);
      const h = await wframe(p).evaluate(() => { const r = document.getElementById('hide').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }).catch(() => null);
      const clear = fr && h && h.w > 0 && await p.evaluate(([x, y]) => document.elementFromPoint(x, y) === document.getElementById('frame'), [fr.x + h.x * fr.s, fr.y + h.y * fr.s]);
      ok(clear, `the Calculator’s Hide the answer is clear of the strip on ${dev}`);
      await ctx.close();
    }
    // 8. Dark and Purple: the bar, the tab, and the strip take the accent's dark tint, and read at 4.5:1.
    {
      const ctx = await appContext(browser, { bar: true, opts: { colorScheme: 'dark' } });
      let p = await openApp(ctx, 'timer');
      await putRecord(p, 'app:timer:1', { lang: 'en', look: 'dark', accent: 'purple' });
      await p.reload(); await connected(p); await p.waitForTimeout(400);
      const barLook = await p.evaluate(() => { const b = document.getElementById('bar'), n = document.querySelector('#barbtn .name'); return [getComputedStyle(b).backgroundColor, getComputedStyle(n).color]; });
      ok(hex(barLook[0]) === B.tint('purple', true, true) && contrast(barLook[1], barLook[0]) >= 4.5, `Dark and Purple: our title bar takes the board’s dark purple tint and reads at 4.5:1 (${hex(barLook[0])}, ${contrast(barLook[1], barLook[0]).toFixed(2)})`);
      await ctx.close();
      const ctx2 = await appContext(browser, { opts: { colorScheme: 'dark' } });
      for (const m of ['tab', 'strip']) {
        p = await openApp(ctx2, 'timer', '?menu=' + m);
        await putRecord(p, 'app:timer:1', { lang: 'en', look: 'dark', accent: 'purple' });
        await p.reload(); await connected(p); await p.waitForTimeout(400);
        const l = await p.evaluate(m => { const e = m === 'tab' ? document.querySelector('#tabbtn .pill') : document.getElementById('bar'), n = document.querySelector(m === 'tab' ? '#tabbtn .name' : '#barbtn .name'); return [getComputedStyle(e).backgroundColor, getComputedStyle(n).color]; }, m);
        const want = m === 'tab' ? B.tint('purple', true, false) : B.tint('purple', true, true);
        ok(hex(l[0]) === want && contrast(l[1], l[0]) >= 4.5, `Dark and Purple: the ${m} takes the dark purple tint and reads at 4.5:1 (${hex(l[0])}, want ${want}, ${contrast(l[1], l[0]).toFixed(2)})`);
        await p.close();
      }
      await ctx2.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // ======================================================================================================================
  ['Apps: the list, Settings on the back, Language, Theme, keys, and screen readers', async (browser) => {
    errors.length = 0;
    const B = boardColors();
    const ctx = await appContext(browser, { bar: true });
    await stubWeather(ctx);
    // 1. The first menu: each app's registry `first` rows that it's showing, under their headings, Mini window where `pip`
    // asks for it, and Settings. No New window, and no Reset….
    {
      let p;
      for (const w of APPS) {
        p = await openApp(ctx, w.id);
        if (w.id === 'weather') await p.waitForTimeout(800);
        await openList(p);
        const got = await listRows(p), want = await firstMenu(p, w.id), sent = await p.evaluate(() => (window.__wmenu || []).map(i => i && i.id));
        const missing = (w.app.first || []).filter(id => !sent.includes(id) && !(w.id === 'carrots' && id === 'recent'));   // (Carrots’ Recent comes with its first mode)
        ok(JSON.stringify(got) === JSON.stringify(want) && !missing.length, `${w.id}’s first menu: ${want.join(' | ')} (${got.join(' | ')}${missing.length ? '; first names rows its widget doesn’t send: ' + missing.join(', ') : ''})`);
        await p.close();
      }
      // 21Timer's: Subtract one minute, then Warning over its number row, drawn as circles. A tap on 2m there sets the
      // warning to 2 minutes, and the list stays open with 2m chosen. Subtract one minute, an action, closes it.
      {
        const tm = wordsOf('timer', 'en'), two = tm.ui('chip.min', { n: 2 });
        p = await openApp(ctx, 'timer');
        await openList(p);
        const got = await listRows(p), warn = (await p.evaluate(() => window.__wmenu || [])).find(i => i && i.choices) || { choices: [] };
        const iM = got.indexOf(tm.ui('menu.minus')), iH = got.indexOf('# ' + tm.ui('warn')), nums = '(' + warn.choices.map(c => c.label).join(' ') + ')';
        const circles = await p.$$eval('#pop [role="menuitemradio"]', bs => bs.map(b => Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)));
        await p.locator('#pop [role="menuitemradio"]', { hasText: two }).click();
        await p.waitForTimeout(500);
        const set = ((await records(p))['conf:timer:1'] || {}).warn, stays = await popOpen(p);
        const on = await p.$$eval('#pop [role="menuitemradio"][aria-checked="true"]', bs => bs.map(b => b.innerText.trim()));
        if (stays) await pick(p, tm.ui('menu.minus'));
        const shut = !await popOpen(p);
        ok(iM >= 0 && iH > iM && got[iH + 1] === nums && warn.choices.length >= 2 && circles.length === warn.choices.length && circles.every(c => c === circles[0] && c.split('x')[0] === c.split('x')[1]) && set === 2 && stays && JSON.stringify(on) === JSON.stringify([two]) && shut,
          `21Timer’s first menu shows ${tm.ui('menu.minus')}, then ${tm.ui('warn')} over its number row as circles. A tap on ${two} there sets the warning to 2 minutes and leaves the list open with ${two} chosen, and ${tm.ui('menu.minus')} closes it (${got.join(' | ')}; ${circles.join(' ')}; warn ${set}; ${on}; open ${stays}, then ${!shut})`);
        const iU = got.indexOf('(off) ' + tm.ui('menu.undo')), iE = got.indexOf(tm.ui('menu.endTime'));
        ok(iU === 0 && iE > iM && iE < iH, `and ${tm.ui('menu.undo')} first, greyed, and ${tm.ui('menu.endTime')} after ${tm.ui('menu.minus')} (${got.join(' | ')})`);
        // End time, a row the menus Sheet leaves blank (keepOpen: false), turns on and closes the list.
        await openList(p); await p.locator('#pop [data-id="endtime"]').click(); await p.waitForTimeout(500);
        const end = ((await records(p))['conf:timer:1'] || {}).endTime, endOpen = await popOpen(p);
        ok(end === true && !endOpen, `${tm.ui('menu.endTime')} turns on and closes the list (endTime ${end}, open ${endOpen})`);
        await p.close();
      }
      // The Calculator's: Show over its five switches, Hide the answer, and Clear history. A tap on History switches it,
      // and its check follows.
      {
        const cw = wordsOf('calculator', 'en');
        p = await openApp(ctx, 'calculator');
        await openList(p);
        const got = (await listRows(p)).map(x => x.replace(/^\(off\) /, '')), show = ['menu.canvas', 'history', 'steps', 'menu.words', 'menu.swap'].map(k => cw.ui(k));
        const roles = await p.$$eval('#pop [role="group"] button', bs => bs.map(b => b.getAttribute('role')));
        const iS = got.indexOf('# ' + cw.ui('menu.show')), five = got.slice(iS + 1, iS + 6);
        const hist = async () => p.evaluate(() => { const b = document.querySelector('#pop [data-id="history"]'); return b && { on: b.getAttribute('aria-checked'), check: !!b.querySelector('.tick svg') }; });
        const h0 = await hist(), c0 = !!((await records(p))['conf:calculator:1'] || {}).history;
        await p.locator('#pop [data-id="history"]').click(); await p.waitForTimeout(600);
        const c1 = !!((await records(p))['conf:calculator:1'] || {}).history;
        await openList(p);
        const h1 = await hist();
        await p.locator('#pop [data-id="history"]').click(); await p.waitForTimeout(600);
        const c2 = !!((await records(p))['conf:calculator:1'] || {}).history;
        await openList(p);
        const h2 = await hist();
        await p.keyboard.press('Escape');
        ok(iS >= 0 && JSON.stringify(five) === JSON.stringify(show) && roles.length === 5 && roles.every(r => r === 'menuitemcheckbox') && got.indexOf(cw.ui('hide')) > iS + 5 && got.indexOf(cw.ui('menu.clearHistory')) > got.indexOf(cw.ui('hide')),
          `the Calculator’s first menu shows ${cw.ui('menu.show')} over its five switches, then ${cw.ui('hide')} and ${cw.ui('menu.clearHistory')} (${got.join(' | ')})`);
        ok(c1 === !c0 && c2 === c0 && h1.on === String(c1) && h1.check === c1 && h2.on === String(c2) && h2.check === c2 && h0.on === String(c0),
          `a tap on ${cw.ui('history')} there switches it, and another switches it back, its check following (${c0} → ${c1} → ${c2}; ${JSON.stringify([h0, h1, h2])})`);
        await p.close();
      }
      // Hide the answer, tapped in the Calculator's first menu, turns on and shows its check.
      p = await openApp(ctx, 'calculator');
      await openList(p);
      if (await p.locator('#pop [data-id="hide"]').count()) await p.locator('#pop [role^="menuitem"]', { hasText: wordsOf('calculator', 'en').ui('hide') }).click(); else await p.keyboard.press('Escape');
      await p.waitForTimeout(500);
      const hide = await p.evaluate(() => { const b = document.querySelector('#pop [data-id="hide"]'); return b && { role: b.getAttribute('role'), on: b.getAttribute('aria-checked'), check: !!b.querySelector('.tick svg') }; });
      const hid = (await records(p))['conf:calculator:1'] || {};
      ok(hid.hide === true && hide && hide.role === 'menuitemcheckbox' && hide.on === 'true' && hide.check, `Hide the answer, tapped in the Calculator’s first menu, turns on and shows its check (${JSON.stringify(hide)}, ${JSON.stringify(hid)})`);
      // After an action, the keyboard goes back: a tap gives it to the widget, Enter to the name ⌄, as the board's. (A tap
      // on the Calculator closes the list first.)
      await wframe(p).click('#app', { position: { x: 2, y: 2 } }); await p.waitForTimeout(300);
      const clear = wordsOf('calculator', 'en').ui('menu.clearHistory'), sums = async () => (((await records(p))['data:calculator:1'] || {}).history || []).length;
      for (const k of ['Digit2', 'Shift+Equal', 'Digit3', 'Enter']) { await p.keyboard.press(k); await p.waitForTimeout(80); }
      await p.waitForTimeout(600);
      await openList(p); await pick(p, clear); await p.waitForTimeout(400);
      const h0 = await sums();
      for (const k of ['Digit2', 'Shift+Equal', 'Digit3', 'Enter']) { await p.keyboard.press(k); await p.waitForTimeout(80); }
      await p.waitForTimeout(600);
      const h1 = await sums();
      await openList(p);
      await p.locator('#pop [data-id="clear-history"]').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
      const kb = await p.evaluate(() => document.activeElement && document.activeElement.id);
      ok(h1 === h0 + 1 && kb === 'barbtn', `after ${clear} in the first menu, a typed sum reaches the Calculator, and from Enter the keyboard is on the name ⌄ (${h0} → ${h1}; ${kb})`);
      await p.close();
      // Nothing up front (a stand-in for 21Timer whose menu has none of its first rows, in a browser with no mini window):
      // one tap on the name ⌄ turns the window over to Settings, and Escape turns it back.
      const bare = appOf('timer');
      for (const dev of ['chromebook', 'ipad']) {
        const nctx = await appContext(browser, dev === 'ipad' ? { dev, home: true, pip: false } : { dev, bar: true, pip: false });
        await nctx.route(new RegExp('/widgets/' + bare.id + '/index\\.html'), r => r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script></head><body>Stand-in<script>
          Board21.ready().then(() => Board21.menu.set([{ id: 'not-first', label: 'Not first' }]));</script></body></html>` }));
        if (dev === 'chromebook') await nctx.route(/\/sdk\/app-words\.js/, r => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: read('sdk/app-words.js').replace("en: '{name} Settings'", "en: 'Settings for {name}'") }));
        const q = await openApp(nctx, bare.id, '', { ins: DEV[dev].ins });
        const b = '#' + await label(q);
        const said = await q.evaluate(b => { const e = document.querySelector(b); return { pop: e.getAttribute('aria-haspopup'), name: e.getAttribute('aria-label') || e.innerText.trim() }; }, b);
        if (dev === 'ipad') await q.tap(b); else await q.click(b);
        const over = await eventually(() => isFlipped(q), 3000), list = await popOpen(q);
        await q.keyboard.press('Escape');
        const back = await eventually(async () => !await isFlipped(q), 3000);
        ok(over && !list && back && !said.pop && said.name.includes(aw('settings')), `with nothing up front and no mini window on ${dev}: one tap on the name ⌄ turns the window over to Settings, and Escape turns it back (${JSON.stringify({ over, list, back, said })})`);
        // Screen readers hear the name ⌄ in the app's word for its Settings, with its name. (A stand-in word here, in
        // another order, so the check sees where it comes from.)
        if (dev === 'chromebook') {
          const name = await q.title();
          ok(said.name === 'Settings for ' + name, `screen readers hear the name ⌄ in the app’s word for its Settings, with its name (“${said.name}”)`);
        }
        await nctx.close();
      }
      // Before its widget sends its menu, an app with first rows still opens its list, and the rows come in when it does.
      // (A stand-in that sends its menu when told.)
      {
        const host = APPS.find(w => (w.app.first || []).length) || appOf('name-picker'), f1 = (host.app.first || ['a'])[0];
        const sctx = await appContext(browser, { bar: true });
        await sctx.route(new RegExp('/widgets/' + host.id + '/index\\.html'), r => r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script></head><body>Stand-in<script>
          window.__go = () => Board21.menu.set([{ id: '${f1}', label: 'One' }]);</script></body></html>` }));
        const q = await openApp(sctx, host.id);
        const early = await q.evaluate(() => document.getElementById('barbtn').getAttribute('aria-haspopup'));
        await openList(q);
        const opened = await popOpen(q), turned = await isFlipped(q);
        await wframe(q).evaluate(() => window.__go()); await q.waitForTimeout(300);
        const rows = await listRows(q);
        ok(early === 'menu' && opened && !turned && rows[0] === 'One', `${host.id}, before its widget sends its menu: the name ⌄ opens the list, and its rows come in when the menu does (${JSON.stringify({ early, opened, turned, rows })})`);
        await sctx.close();
      }
      p = await openApp(ctx, 'timer');
      const tm = wordsOf('timer', 'en');
      // 2. Settings turns the window over; the title bar stays.
      await settings(p);
      const items = await p.evaluate(() => Array.from(document.querySelectorAll('#rows .chips[role="radiogroup"], #rows button.row')).map(e => e.matches('.chips')
        ? { radio: e.getAttribute('aria-label') || '', chips: Array.from(e.querySelectorAll('[role="radio"]')).map(c => c.innerText.trim()), on: Array.from(e.querySelectorAll('[aria-checked="true"]')).map(c => c.innerText.trim()) }
        : { [e.getAttribute('role') === 'switch' ? 'sw' : 'row']: (e.querySelector('.lab') || e).innerText.trim() }));
      const sounds = ['beep', 'chime', 'bell', 'marimba', 'gentle', 'alarm', 'off'].map(k => tm.ui('sound.' + k));
      const iS = items.findIndex(x => x.radio !== undefined && JSON.stringify(x.chips) === JSON.stringify(sounds) && x.on.length === 1);
      const rings = ['ring.once', 'ring.ten', 'ring.thirty'].map(k => tm.ui(k)), r = items[iS + 1] || {};
      const iL = items.findIndex(x => x.row === aw('language')), play = items.some(x => x.row === 'Play sound');
      const heads = await p.$$eval('#rows h2', hs => hs.map(h => h.innerText.trim())), labs = await p.$$eval('#rows .rowlab', ls => ls.map(l => l.innerText.trim()));
      const twice = items.some(x => x.radio === tm.ui('warn') || x.row === tm.ui('menu.minus'));
      ok(iS >= 0 && r.radio === tm.ui('ring') && JSON.stringify(r.chips) === JSON.stringify(rings) && r.on.join() === tm.ui('ring.ten') && labs.join() === [tm.ui('sound'), tm.ui('ring')].join() && !play &&
        (items[iS + 2] || {}).sw === tm.ui('warn.sound') && heads.join() === tm.ui('warn') && iL === iS + 3 && (items[iL + 1] || {}).row === aw('theme') && !twice,
        '21Timer’s Settings: its sounds as one row of choices under Sound, then Rings for as another with 10 seconds on, no Play sound, Warning sound under Warning, then Language and Theme, and not the rows its first menu shows: ' + JSON.stringify({ items, labs, heads }));
      // Settings is one column, centered where the window is wider, with Done over its right edge, and Reset… last, below
      // every other group, as wide as the column, 18 px apart on a window 880 px tall or less and 24 px on a taller one.
      const column = () => p.evaluate(() => {
        const secs = Array.from(document.querySelectorAll('#rows .sec')), r = secs.map(s => s.getBoundingClientRect());
        const end = document.querySelector('#rows [data-id="app:reset"]').closest('.sec'), e = end.getBoundingClientRect(), others = r.filter((x, i) => secs[i] !== end);
        const left = Math.min(...r.map(x => x.left)), right = Math.max(...r.map(x => x.right)), done = document.getElementById('done').getBoundingClientRect();
        const up = parseFloat(document.documentElement.style.getPropertyValue('--up')) || 1;
        return { at: innerWidth + ' × ' + innerHeight, one: Math.max(...r.map(x => x.left)) - left <= 1, sides: [Math.round(left), Math.round(innerWidth - right)], wider: innerWidth > right - left + 40,
          done: Math.round((done.right - right) * 10) / 10, last: secs[secs.length - 1] === end && others.every(o => e.top >= o.bottom - 0.5), wide: others.every(o => Math.abs(o.width - e.width) <= 1),
          gap: Math.round((e.top - Math.max(...others.map(o => o.bottom))) / up), apart: innerHeight > 880 ? 24 : 18 };
      });
      const cols = [];
      for (const [vw, vh] of [[500, 400], [1366, 720], [1920, 1080]]) {
        await p.setViewportSize({ width: vw, height: vh }); await p.waitForTimeout(300);
        cols.push(await column());
      }
      await p.setViewportSize(DEV.chromebook.viewport); await p.waitForTimeout(300);
      ok(cols.every(c => c.one && (!c.wider || Math.abs(c.sides[0] - c.sides[1]) <= 2) && Math.abs(c.done) <= 2 && c.last && c.wide && c.gap === c.apart) && cols.some(c => c.wider),
        `Settings at 500 × 400, 1366 × 720, and 1920 × 1080: one column, centered where the window is wider, Done’s right edge over the rows’, and Reset… last, below every other group, as wide as the column, 18 px apart on a short window and 24 px on a tall one (${JSON.stringify(cols)})`);
      // Weather’s, the longest, in one column at 1408 × 860: nothing to scroll, and Reset… whole in the window.
      {
        const wp = await openApp(ctx, 'weather');
        await wp.setViewportSize({ width: 1408, height: 860 }); await wp.waitForTimeout(800);
        await settings(wp); await wp.waitForTimeout(300);
        const fit = await wp.evaluate(() => {
          const rows = document.getElementById('rows'), lefts = Array.from(rows.querySelectorAll('.sec')).map(s => s.getBoundingClientRect().left);
          const end = rows.querySelector('[data-id="app:reset"]').getBoundingClientRect(), box = rows.getBoundingClientRect();
          return { one: Math.max(...lefts) - Math.min(...lefts) <= 1, scrolls: rows.scrollHeight > rows.clientHeight + 1, reset: [Math.round(end.top), Math.round(end.bottom)], foot: Math.round(Math.min(box.bottom, innerHeight)) };
        });
        ok(fit.one && !fit.scrolls && fit.reset[0] >= 0 && fit.reset[1] <= fit.foot, `Weather’s Settings at 1408 × 860: one column, nothing to scroll, and Reset… whole in the window (${JSON.stringify(fit)})`);
        // No motion, a row that closes the board’s window menu (keepOpen: false), acts here, and Settings stays.
        const still = await wp.evaluate(() => (window.__wmenu || []).find(i => i && i.id === 'still') || null);
        await backRow(wp, wordsOf('weather', 'en').ui('menu.still')).click(); await wp.waitForTimeout(800);
        const calm = ((await records(wp))['conf:weather:1'] || {}).still;
        ok(!!still && still.keepOpen === false && calm === !still.checked && await isFlipped(wp), `No motion, which closes the board’s window menu, switches in Settings, and Settings stays (${JSON.stringify({ keepOpen: still && still.keepOpen, still: calm, settings: await isFlipped(wp) })})`);
        await wp.close();
      }
      const done = await rect(p, '#done');
      ok(await isFlipped(p) && await shown(p) === 'bar' && done && near(done.h, 44) && done.w >= 76, `Settings turns the window over, our title bar stays, and Done is 44 px tall (${JSON.stringify(done)})`);
      // 3. Install, on Settings while Chrome offers it.
      const offer = () => p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); dispatchEvent(e); });
      await offer(); await p.waitForTimeout(150);
      const withInstall = await backLabels(p);
      if (await backRow(p, aw('install')).count()) { await backRow(p, aw('install')).focus(); await p.keyboard.press('Enter'); }
      await p.waitForTimeout(150);
      const prompted = await p.evaluate(() => window.__prompted || 0);
      const kbRow = await p.evaluate(() => { const a = document.activeElement; return a && a.closest('#rows') ? a.dataset.id || '?' : a && a.tagName; });
      await offer();
      await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); await p.waitForTimeout(150);
      const after = await backLabels(p);
      ok(withInstall.includes(aw('install')) && prompted === 1 && !after.includes(aw('install')) && await isFlipped(p), `Install shows on Settings while Chrome offers it, shows Chrome’s prompt, and goes once the app is installed (${prompted}; ${after.join(' | ')})`);
      ok(kbRow === 'app:reset', `Install, chosen from the keyboard, hands the keyboard to the row now in its place (${kbRow})`);
      // 4. A choice saves, and Settings stays.
      await p.locator('#rows [role="radio"]', { hasText: tm.ui('sound.chime') }).click(); await p.waitForTimeout(600);
      const conf = (await records(p))['conf:timer:1'] || {};
      ok(conf.sound === 'chime' && await isFlipped(p), `a tap on Chime saves it in conf:timer:1 (${JSON.stringify(conf)}), and Settings stays`);
      // 5. Theme: Dark and Green reach the widget and the bar, and are saved.
      await backRow(p, aw('theme')).click(); await p.waitForTimeout(200);
      await p.click('#rows [data-id="app:look:dark"]'); await p.waitForTimeout(300);
      const dark = await p.evaluate(() => getComputedStyle(document.getElementById('bar')).backgroundColor);
      const palDark = (await ctxOf(p)).palette;
      await p.click('#rows [data-id="app:accent:green"]'); await p.waitForTimeout(300);
      const green = await p.evaluate(() => getComputedStyle(document.getElementById('bar')).backgroundColor);
      const c2 = await ctxOf(p), saved = (await records(p))['app:timer:1'] || {};
      const swatches = await p.$$eval('#rows .swatch', s => s.map(x => x.getAttribute('aria-label')));
      ok(palDark.bg === B.PALETTES.dark.bg && hex(dark) === B.tint('blue', true, true), `Theme’s Dark reaches the widget’s palette and the bar’s tint (${palDark.bg}, ${hex(dark)})`);
      ok(c2.theme === 'dark' && c2.palette.accent === B.ACCENTS.green[1] && hex(green) === B.tint('green', true, true) && saved.look === 'dark' && saved.accent === 'green', `Green tints both, and both are saved in app:timer:1 (${c2.palette.accent}, ${hex(green)}, ${JSON.stringify(saved)})`);
      const six = ['blue', 'purple', 'red', 'orange', 'green', 'slate'].map(k => aw('color.' + k));
      ok(swatches.length === 6 && swatches.every((s, i) => s === six[i]), 'each color circle is named by its color: ' + swatches.join(', '));
      await p.click('#rows [data-id="app:look:light"]'); await p.click('#rows [data-id="app:accent:blue"]'); await p.waitForTimeout(200);
      // 6. Language: the SDK's four names; Українська starts the widget again in it; the app stays English.
      await p.click('#backbtn'); await p.waitForTimeout(200);
      await backRow(p, aw('language')).click(); await p.waitForTimeout(200);
      const names = await p.$$eval('#rows [role="radio"]', s => s.map(x => x.innerText.trim()));
      ok(JSON.stringify(names) === JSON.stringify(Object.values(SDK_NAMES())), 'Language lists the SDK’s four names, each in its own words: ' + names.join(', '));
      await p.locator('#rows [role="radio"]', { hasText: SDK_NAMES().uk }).click();
      const uk = await eventually(async () => (wframe(p) || { name: () => '' }).name().endsWith(';uk') && await isConnected(p), 6000);
      const english = await p.evaluate(() => [document.getElementById('done').innerText.trim(), document.getElementById('backname').innerText.trim()]);
      await p.click('#barbtn'); await p.waitForTimeout(200);
      const ukRows = await listRows(p);
      ok(uk && english[0] === aw('done') && english[1] === aw('language') && ukRows.includes(aw('settings')) && ukRows.includes(aw('pip')), `Українська starts the widget again in Ukrainian, and the list and Settings stay English (${JSON.stringify(english)}; ${ukRows.join(' | ')})`);
      const pipPage = ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null);
      await pick(p, aw('pip'));
      const mini = await pipPage;
      await p.waitForTimeout(800);
      const note = await p.evaluate(() => [document.getElementById('awaytext').innerText.trim(), document.getElementById('awayback').innerText.trim()]);
      ok(!!mini && note[0] === awIn('pip.away', 'uk') && note[1] === awIn('pip.back', 'uk'), 'then the mini window’s note is in Ukrainian: ' + note.join(' / '));
      if (mini) await mini.close();
      await p.waitForTimeout(500);
      await p.close();
    }
    // 7. Turning back, and where the keyboard goes.
    {
      let p = await openApp(ctx, 'timer');
      await settings(p);
      await p.keyboard.press('Escape'); await eventually(async () => !await isFlipped(p), 3000);
      const afterEsc = await p.evaluate(() => document.activeElement && document.activeElement.id);
      await settings(p);
      await doneFlip(p);
      const afterTap = await p.evaluate(() => document.activeElement && document.activeElement.id);
      ok(afterEsc === 'barbtn' && afterTap === 'frame', `Escape turns Settings back with the keyboard on the name ⌄, a tapped Done with it in the widget (${afterEsc}, ${afterTap})`);
      await p.close();
      const cctx = await appContext(browser, { bar: true });
      const cp = watch(await cctx.newPage());
      await cp.clock.install();
      await cp.goto(appUrl('timer')); await connected(cp); await cp.waitForTimeout(400);
      await settings(cp);
      await cp.clock.runFor(29000); await cp.waitForTimeout(500);
      const at29 = await isFlipped(cp);
      await cp.clock.runFor(1500); await cp.waitForTimeout(800);
      const at30 = !await isFlipped(cp), kb = await cp.evaluate(() => document.activeElement && document.activeElement.id);
      ok(at29 && at30 && kb === 'frame', `untouched, Settings turns back after 30 s, not at 29 s, with the keyboard in the widget (${at29}, ${at30}, ${kb})`);
      await settings(cp);
      await cp.clock.runFor(20000);
      await cp.click('#backname'); await cp.waitForTimeout(100);
      await cp.clock.runFor(29000); await cp.waitForTimeout(500);
      const at49 = await isFlipped(cp);
      await cp.clock.runFor(1500); await cp.waitForTimeout(800);
      ok(at49 && !await isFlipped(cp), 'a tap at 20 s holds it until 50 s');
      await askReset(cp);
      await cp.clock.runFor(45000); await cp.waitForTimeout(500);
      ok(await isFlipped(cp) && await cp.evaluate(() => !document.getElementById('ask').hidden), 'never while Reset’s question shows');
      await cctx.close();
      // 8. Reduce Motion: a fade, never a turn.
      const rctx = await appContext(browser, { bar: true, opts: { reducedMotion: 'reduce' } });
      p = await openApp(rctx, 'timer');
      await openList(p);
      const turned = await p.evaluate(async label => {
        let rot = false;
        const t0 = performance.now();
        const look = () => { for (const a of document.getAnimations()) for (const k of a.effect.getKeyframes()) if (/rotateY/.test(k.transform || '')) rot = true; for (const id of ['front', 'back']) if (/matrix3d/.test(getComputedStyle(document.getElementById(id)).transform)) rot = true; };
        Array.from(document.querySelectorAll('#pop [role="menuitem"]')).find(b => b.innerText.trim() === label).click();
        let up = 0;
        while (performance.now() - t0 < 300) { look(); const b = document.getElementById('back'); if (!up && !b.classList.contains('away') && getComputedStyle(b).opacity === '1' && b.getAttribute('aria-hidden') === 'false') up = performance.now() - t0; await new Promise(r => setTimeout(r, 12)); }
        return { rot, up };
      }, aw('settings'));
      ok(!turned.rot && turned.up > 0 && turned.up <= 300, `with Reduce Motion, Settings fades in within 300 ms and never turns (${JSON.stringify(turned)})`);
      await rctx.close();
    }
    // 9. Keys.
    {
      let p = await openApp(ctx, 'timer');
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await p.keyboard.press('Tab');
      const tab1 = await p.evaluate(() => document.activeElement.id);
      await wframe(p).click('body', { position: { x: 30, y: 120 } }); await p.waitForTimeout(150);
      await p.keyboard.press('F10'); await p.waitForTimeout(150);
      const f10 = await p.evaluate(() => [document.activeElement.id, document.getElementById('pop').hidden]);
      await wframe(p).click('body', { position: { x: 30, y: 120 } }); await p.waitForTimeout(150);
      await p.keyboard.press('ContextMenu'); await p.waitForTimeout(150);
      const cm = await p.evaluate(() => [document.activeElement.id, document.getElementById('pop').hidden]);
      ok(tab1 === 'barbtn' && f10[0] === 'barbtn' && f10[1] && cm[0] === 'barbtn' && cm[1], `one Tab reaches the name ⌄; F10 and the menu key from inside the widget put the keyboard on it and open nothing (${tab1}, ${f10}, ${cm})`);
      await p.keyboard.press('Enter'); await p.waitForTimeout(250);
      const first = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#pop button')).filter(x => !x.disabled); return document.activeElement === b[0]; });
      await p.keyboard.press('ArrowDown');
      const second = await p.evaluate(() => { const b = Array.from(document.querySelectorAll('#pop button')).filter(x => !x.disabled); return document.activeElement === b[1]; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      const esc = await p.evaluate(() => [document.getElementById('pop').hidden, document.activeElement.id]);
      await p.keyboard.press('Enter'); await p.waitForTimeout(200);
      await p.keyboard.press('Tab'); await p.waitForTimeout(150);
      const tabbed = await p.evaluate(() => document.getElementById('pop').hidden);
      ok(first && second && esc[0] && esc[1] === 'barbtn' && tabbed, `Enter opens the list on its first row, ↓ moves, Escape closes it and gives the name ⌄ the keyboard, Tab closes it (${first}, ${second}, ${esc}, ${tabbed})`);
      await p.close();
      const nctx = await appContext(browser);
      p = await openApp(nctx, 'timer', '?menu=tab');
      await wframe(p).click('body', { position: { x: 30, y: 200 } }); await p.waitForTimeout(150);
      await p.keyboard.press('F10'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => document.activeElement.id) === 'tabbtn', 'with the tab, F10 reaches the tab');
      await nctx.close();
    }
    // 10. Screen readers. 11. No right-click menu or long press. 12. A call for attention.
    {
      const p = await openApp(ctx, 'timer');
      const tm = wordsOf('timer', 'en');
      await startTimer(p); await p.waitForTimeout(800);
      const a = await p.evaluate(() => { const b = document.getElementById('barbtn'); return { pop: b.getAttribute('aria-haspopup'), exp: b.getAttribute('aria-expanded'), desc: b.getAttribute('aria-description'), title: b.title }; });
      await openList(p);
      const b = await p.evaluate(() => ({ exp: document.getElementById('barbtn').getAttribute('aria-expanded'), role: document.getElementById('pop').getAttribute('role'), items: Array.from(document.querySelectorAll('#pop button')).every(x => /^menuitem(radio|checkbox)?$/.test(x.getAttribute('role'))) }));
      await p.keyboard.press('Escape');
      ok(a.pop === 'menu' && a.exp === 'false' && b.exp === 'true' && a.desc === tm.ui('title.running') && a.title === aw('menu') && b.role === 'menu' && b.items,
        `the name ⌄ is a menu button that says when its list is open, with the Timer’s status as its description; the list is a menu of menuitems (${JSON.stringify([a, b])})`);
      await settings(p);
      const back = await p.evaluate(() => { const s = document.getElementById('back'), n = document.getElementById(s.getAttribute('aria-labelledby') || ''); return { name: n ? n.innerText.trim() : '', frontInert: document.getElementById('front').inert }; });
      let reached = false;
      for (let i = 0; i < 40 && !reached; i++) { await p.keyboard.press('Tab'); reached = await p.evaluate(() => document.activeElement === document.getElementById('frame') || !!document.activeElement.closest('#front')); }
      await doneFlip(p);
      const backInert = await p.evaluate(() => document.getElementById('back').inert);
      ok(back.name === aw('settings') && back.frontInert && !reached && backInert, `Settings is named Settings; while it shows the front is inert and Tab never reaches the widget; while the front shows the back is inert (${JSON.stringify(back)}, ${reached}, ${backInert})`);
      // 11.
      const menuEvents = await p.evaluate(() => ['bar', 'barbtn'].map(id => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById(id).dispatchEvent(e); return e.defaultPrevented; }));
      const bar = await rect(p, '#bar');
      await p.mouse.click(bar.w - 60, 16, { button: 'right' });
      await p.mouse.move(bar.w - 70, 16); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up();
      ok(menuEvents.every(Boolean) && !await popOpen(p) && !await isFlipped(p), 'a right-click or a long press on the app’s parts opens nothing');
      // 12.
      await settings(p);
      await wframe(p).evaluate(() => Board21.window.requestAttention());
      const turnedBack = await eventually(async () => !await isFlipped(p), 3000);
      ok(turnedBack && await p.evaluate(() => document.getElementById('bar').classList.contains('att')), 'a call for attention from the widget turns Settings back, then flashes the title bar');
      await p.evaluate(() => document.getElementById('bar').classList.remove('att'));
      await openList(p);
      await p.evaluate(label => Array.from(document.querySelectorAll('#pop [role="menuitem"]')).find(b => b.innerText.trim() === label).click(), aw('settings'));
      await p.waitForTimeout(60);
      await wframe(p).evaluate(() => Board21.window.requestAttention());
      await p.waitForTimeout(1500);
      const mid = await p.evaluate(() => ({ back: document.getElementById('back').getAttribute('aria-hidden'), frontInert: document.getElementById('front').inert, att: document.getElementById('bar').classList.contains('att') }));
      ok(mid.back === 'true' && !mid.frontInert && mid.att, `and one that comes while Settings is still turning over (${JSON.stringify(mid)})`);
      await p.close();
    }
    // 13. Menu icons are cleaned as the board cleans them. (A stand-in for an app with two first rows, with their ids.)
    {
      const host = APPS.find(w => (w.app.first || []).length >= 2) || appOf('name-picker'), [f1, f2] = host.app.first || ['a', 'b'];
      const mctx = await appContext(browser, { bar: true });
      await mctx.route(new RegExp('/widgets/' + host.id + '/index\\.html'), r => r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html><html><head><script src="../../sdk/board21.js"></script></head><body>Stand-in<script>
        Board21.ready().then(() => Board21.menu.set([
          { id: '${f1}', label: 'Frame', icon: '<svg viewBox="0 0 24 24"><foreignObject width="24" height="24"><iframe src="about:blank" onload="parent.parent.__pwned = 1"></iframe></foreignObject><path d="M2 2h20"/></svg>' },
          { id: '${f2}', label: 'Load', icon: '<svg viewBox="0 0 24 24" onload="parent.parent.__pwned = 2" style="position:fixed;inset:0"><?x ><style>body{display:none}</style>?><style>body{display:none}</style><p/><![CDATA[><style>body{display:none}</style>]]><path style="fill:url(nothing.svg#a)" fill="url(nothing.svg#b)" d="M2 2h20"/></svg>' }
        ]));</script></body></html>` }));
      const p = await openApp(mctx, host.id);
      await p.waitForTimeout(400);
      await openList(p);
      await p.waitForTimeout(300);
      const bad = await p.evaluate(() => ({ count: document.querySelectorAll('#pop svg path').length, bad: document.querySelectorAll('foreignObject, #pop iframe, [onload], #pop style, #pop svg[style], #pop svg [style], #pop [fill*="url("]').length, pwned: window.__pwned || 0, body: getComputedStyle(document.body).display }));
      ok(bad.count >= 2 && bad.bad === 0 && !bad.pwned && bad.body !== 'none', `a widget’s menu icons with a foreignObject, an iframe, an onload, a style, a style attribute, a fill with url(, or a style after a processing instruction or CDATA reach the page cleaned (${JSON.stringify(bad)})`);
      // The list follows the widget's menu: the keyboard stays in it when its row goes or turns grey.
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      const set = rows => wframe(p).evaluate(rows => Board21.menu.set(rows), rows).then(() => p.waitForTimeout(250));
      const kb = () => p.evaluate(() => { const a = document.activeElement; return a && a.closest('#pop') ? a.innerText.trim() : null; });
      await set([{ id: f1, label: 'One' }, { id: f2, label: 'Two' }]);
      await openList(p);
      const k = [await kb()];
      await set([{ id: f2, label: 'Two' }]); k.push(await kb());
      await set([{ id: f1, label: 'One' }, { id: f2, label: 'Two', disabled: true }]); k.push(await kb());
      await p.keyboard.press('ArrowDown'); k.push(await kb());
      ok(k[0] === 'One' && k[1] === 'Two' && k[2] && k[2] !== 'Two' && k[3] && k[3] !== k[2], `the keyboard stays in the open list when its row leaves it or turns grey, and ↓ still moves (${JSON.stringify(k)})`);
      await mctx.close();
    }
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // ======================================================================================================================
  ['Apps: Carrots chooses, plays, remembers, and starts over in a window of its own', async (browser) => {
    errors.length = 0;
    const W = wordsOf('carrots', 'en'), ctx = await appContext(browser, { dev: 'ipad', home: true }), p = await openApp(ctx, 'carrots', '', { ins: DEV.ipad.ins });
    const f = () => p.frameLocator('#frame'), st = () => wframe(p).evaluate(() => ({ ...window.__carrots.state(), screen: window.__carrots.screen() })).catch(() => ({}));
    const plays = (mode, count) => eventually(async () => { const s = await st(); return s.up && s.mode === mode && (count === undefined || s.count === count); }, 10000);
    // A new app opens on every mode. The strip is above it, and each size of window has its own screen.
    ok(await eventually(async () => (await st()).screen) && await f().locator('h1').textContent() === W.t('choose') && await shown(p) === 'strip', 'a new app opens on every mode, under the strip');
    const sizes = [];
    for (const [w, h] of [[393, 852], [500, 460], [360, 400], [1366, 720]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250);
      sizes.push(await wframe(p).evaluate(() => { const r = document.getElementById('crScreen').shadowRoot, e = r.querySelector('.screen'); return [...e.classList].filter(c => /^[SML]$/.test(c)).join() + innerWidth; }), String((await rect(p, '#frame')).w));
    }
    ok(sizes.join() === 'M393,393,M500,500,S360,360,L1366,1366', `the screens fit the app's window, at their full size (${sizes})`);
    // Two modes, each from its own Start. Recent shows them, in the first menu, with everything else that's up front.
    const begin = async mode => { await f().locator(`.li[data-mode="${mode}"]`).last().click(); await f().locator('.pvb .go').click(); await f().locator('.start').click(); await plays(mode); };
    await begin('moon');
    await openList(p); const one = await listRows(p);
    await pick(p, W.ui('menu.choose')); await begin('volcano');
    await f().locator('#win').click({ position: { x: 400, y: 200 } }); await plays('volcano', 1);
    await openList(p); const two = await listRows(p), want = await firstMenu(p, 'carrots');
    ok(one.join().includes(`# ${W.ui('menu.recent')},${W.ui('mode.moon')}`) && two.join() === want.join() && two.join() === [W.ui('menu.choose'), '—', W.ui('menu.settings'), W.ui('menu.startOver'), '—', '# ' + W.ui('menu.recent'), W.ui('mode.volcano'), W.ui('mode.moon'), '—', aw('settings')].join(),
      `its first menu has Choose a Carrot…, the settings, Start over, and Recent (${one.join(' | ')}; ${two.join(' | ')}; ${want.join(' | ')})`);
    // Start over clears the steps, and Undo brings them back.
    await pick(p, W.ui('menu.startOver')); await plays('volcano', 0);
    const undo = p.locator('#toast button'), up = await eventually(() => p.evaluate(() => document.getElementById('toast').classList.contains('on')), 3000);
    const said = await p.locator('#toast span').innerText(); await undo.click();
    ok(up && said.trim() === aw('cleared') && await plays('volcano', 1), `Start over goes back to 0, and Undo brings the steps back (${said})`);
    // Recent goes back to a mode. Sound is with the other settings.
    await connected(p); await openList(p); await p.locator('#pop [data-id="recent:moon"]').click();
    ok(await plays('moon', 0), 'a tap in Recent plays that mode');
    await settings(p); const back = (await p.locator('#rows').innerText()).replace(/\s+/g, ' '); await doneFlip(p);
    ok(back.includes(W.ui('menu.sound')) && !back.includes(W.ui('mode.moon')) && !back.includes(W.ui('menu.choose')), `Settings has Sound, and none of the first menu (${back.slice(0, 80)})`);
    // Its own work, kept on this device, and there after a reload.
    await p.reload(); await connected(p);
    const r = await records(p);
    ok(await plays('moon', 0) && r['conf:carrots:1'].recent.join() === 'moon,volcano' && r['data:carrots:1'].runs.volcano.count === 1, 'the app keeps its modes and their steps');
    // Under the small tab, a mode and a screen start below it, so it covers nothing.
    const q = await openApp(ctx, 'carrots', '?menu=tab', { ins: DEV.ipad.ins }), tops = async () => wframe(q).evaluate(() => [document.getElementById('win').getBoundingClientRect().top, document.getElementById('crScreen').getBoundingClientRect().top, Board21.context.window.tab]);
    const there = await eventually(async () => wframe(q).evaluate(() => window.__carrots.screen())), t = await tops();
    ok(there && t[2] > 40 && t[0] === t[1] && Math.abs(t[0] - t[2]) < 1, `with the small tab, everything starts below it (${t})`);
    await ctx.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // ======================================================================================================================
  ['Apps: each window’s own work, Reset… and Undo, and Mini window', async (browser) => {
    errors.length = 0;
    // 1. Its own database, never the board's.
    {
      const ctx = await appContext(browser, { bar: true });
      const a = await openApp(ctx, 'timer');
      await startTimer(a); await a.waitForTimeout(800);
      const recs = await records(a);
      const board = watch(await ctx.newPage());
      await board.goto(BASE); await boardUp(board);
      const boardKeys = await board.evaluate(() => new Promise(res => { const o = indexedDB.open('21Board'); o.onsuccess = () => { const db = o.result; if (!db.objectStoreNames.contains('records')) { db.close(); return res([]); } const q = db.transaction('records').objectStore('records').getAllKeys(); q.onsuccess = () => { db.close(); res(q.result.map(String)); }; }; }));
      const boardTimers = await board.evaluate(() => Array.from(window.__board21.state.insts.keys()).filter(k => k.startsWith('timer:')));
      ok(!!recs['data:timer:1'] && !boardKeys.some(k => /timer/.test(k)) && !boardTimers.length, `a running 21Timer is saved in 21Board-apps as data:timer:1, and the board has nothing of it (${Object.keys(recs).join(', ')}; ${boardTimers.join(', ')})`);
      await board.close();
      // 2. A second window is window 2, with its own work; a reload keeps its number and its settings.
      const b = await openApp(ctx, 'timer');
      const ia = (await ctxOf(a)).instance, ib = (await ctxOf(b)).instance;
      await wframe(b).locator('#chips button[data-min="1"]').click(); await b.waitForTimeout(800);
      const recs2 = await records(b);
      ok(ia === 2001 && ib === 2002 && !!recs2['data:timer:2'] && JSON.stringify(recs2['data:timer:2']) !== JSON.stringify(recs2['data:timer:1']), `a second window is window 2 (instance ${ia}, ${ib}), with its own work in data:timer:2`);
      await b.close();
      const c = await openApp(ctx, 'timer');
      const cc = await ctxOf(c);
      ok(cc.instance === 2002 && JSON.stringify(cc.data) === JSON.stringify(recs2['data:timer:2']), `closed and opened again, it is window 2 with window 2’s work (${cc.instance})`);
      await c.close();
      await settings(a);
      await a.locator('#rows [role="radio"]', { hasText: wordsOf('timer', 'en').ui('sound.bell') }).click(); await a.waitForTimeout(300);
      await backRow(a, aw('theme')).click(); await a.click('#rows [data-id="app:look:dark"]'); await a.waitForTimeout(200);
      await a.click('#backbtn'); await backRow(a, aw('language')).click();
      await a.locator('#rows [role="radio"]', { hasText: SDK_NAMES().es }).click();
      await eventually(async () => (wframe(a) || { name: () => '' }).name().endsWith(';es') && await isConnected(a), 6000);
      await a.waitForTimeout(500);
      await a.reload(); await connected(a); await a.waitForTimeout(400);
      const ra = await ctxOf(a);
      ok(ra.instance === 2001 && ra.language === 'es' && ra.theme === 'dark' && (ra.config || {}).sound === 'bell', `a reload keeps the window’s number, language, theme, and settings (${ra.instance}, ${ra.language}, ${ra.theme}, ${JSON.stringify(ra.config)})`);
      await ctx.close();
    }
    // 3. Reset… asks, clears the window's work, and Undo puts it back.
    {
      const ctx = await appContext(browser, { bar: true });
      const p = await openApp(ctx, 'timer');
      await settings(p);
      await p.locator('#rows [role="radio"]', { hasText: wordsOf('timer', 'en').ui('sound.chime') }).click(); await p.waitForTimeout(300);
      await backRow(p, aw('theme')).click(); await p.click('#rows [data-id="app:look:dark"]'); await p.waitForTimeout(300);
      await doneFlip(p);
      await startTimer(p); await p.waitForTimeout(800);
      const before = await records(p);
      await askReset(p);
      const ask = await p.evaluate(() => { const a = document.getElementById('ask'); return { shown: !a.hidden, role: a.getAttribute('role'), q: document.getElementById(a.getAttribute('aria-labelledby')).innerText.trim(), line: document.getElementById(a.getAttribute('aria-describedby')).innerText.trim(), yes: a.querySelector('.yes').innerText.trim(), no: a.querySelector('.no').innerText.trim(), kb: document.activeElement === a.querySelector('.no') }; });
      ok(ask.shown && ask.role === 'alertdialog' && ask.q === aw('reset.ask', nameOf('timer')) && ask.line === aw('reset.what') && ask.yes === aw('reset.yes') && ask.no === aw('cancel') && ask.kb, 'Reset… asks first, with the keyboard on Cancel: ' + JSON.stringify(ask));
      await p.click('#ask .no'); await p.waitForTimeout(300);
      const kept = await records(p);
      ok(JSON.stringify(kept['conf:timer:1']) === JSON.stringify(before['conf:timer:1']) && !!kept['data:timer:1'], 'Cancel changes nothing');
      // The old widget saves as it closes: that save never lands over the reset.
      await wframe(p).evaluate(() => Board21.on('beforeclose', () => { Board21.save({ late: true }); Board21.saveConfig({ late: true }); }));
      await askReset(p);
      await p.click('#ask .yes');
      await connected(p); await p.waitForTimeout(1200);
      const reset = await records(p), msg = await p.evaluate(() => { const t = document.getElementById('toast'); return [t.classList.contains('on'), t.querySelector('span').innerText.trim(), t.querySelector('button').innerText.trim(), t.getAttribute('role')]; });
      const fresh = await ctxOf(p);
      ok(!(reset['conf:timer:1'] || {}).sound && !(reset['data:timer:1'] || {}).late && !(reset['conf:timer:1'] || {}).late && !fresh.config && JSON.stringify(reset['data:timer:1'] || null) !== JSON.stringify(before['data:timer:1']) && (reset['app:timer:1'] || {}).look === 'dark' && fresh.theme === 'dark',
        `Reset clears the window’s content and settings, keeps its language and theme, and nothing the old widget sends lands (${JSON.stringify(reset)})`);
      ok(msg[0] && msg[1] === aw('reset.done', nameOf('timer')) && msg[2] === aw('undo') && msg[3] === 'status', 'and says so, with Undo: ' + msg.join(' / '));
      // A message with a button never catches a tap meant for the window under it, such as on the Timer's Start.
      const taps = await p.evaluate(() => { const t = document.getElementById('toast'), at = e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); }, s = at(t.querySelector('span')); return [s ? s.id || s.tagName : null, !!(s && s.closest('#toast')), at(t.querySelector('button')) === t.querySelector('button')]; });
      ok(!taps[1] && taps[2], 'A tap on the message’s words goes through to what’s under it. Undo still takes its tap: ' + JSON.stringify(taps));
      await p.click('#toast button');
      await connected(p); await p.waitForTimeout(800);
      const undone = await records(p), back = await ctxOf(p);
      ok((undone['conf:timer:1'] || {}).sound === 'chime' && (back.config || {}).sound === 'chime' && JSON.stringify(undone['data:timer:1']) === JSON.stringify(before['data:timer:1']), 'Undo puts both back, and the widget starts again with them');
      await askReset(p); await p.click('#ask .yes'); await connected(p); await p.waitForTimeout(600);
      const toastUp = await p.evaluate(() => document.getElementById('toast').classList.contains('on'));
      await askReset(p);
      ok(toastUp && await p.evaluate(() => !document.getElementById('toast').classList.contains('on') && !document.getElementById('ask').hidden), 'Reset… opened while a message with Undo shows closes the message first');
      await p.keyboard.press('Escape');
      await ctx.close();
    }
    // 4. The Calculator's Clear history, in its first menu: Cleared., with Undo.
    {
      const ctx = await appContext(browser, { bar: true });
      const p = await openApp(ctx, 'calculator');
      await wframe(p).locator('#app').click({ position: { x: 5, y: 5 } }).catch(() => {});
      for (const k of ['Digit2', 'Shift+Equal', 'Digit3', 'Enter']) { await p.keyboard.press(k); await p.waitForTimeout(80); }
      await p.waitForTimeout(800);
      const had = ((await records(p))['data:calculator:1'] || {}).history || [];
      await openList(p); await pick(p, wordsOf('calculator', 'en').ui('menu.clearHistory'));
      await p.waitForTimeout(1200);
      const msg = await p.evaluate(() => { const t = document.getElementById('toast'); return [t.classList.contains('on'), t.querySelector('span').innerText.trim(), t.querySelector('button').innerText.trim()]; });
      const cleared = ((await records(p))['data:calculator:1'] || {}).history || [];
      ok(had.length > 0 && !cleared.length && msg[0] && msg[1] === aw('cleared') && msg[2] === aw('undo'), `the Calculator’s Clear history, in its first menu, says Cleared. with Undo (${had.length} → ${cleared.length}; ${msg.join(' / ')})`);
      await p.click('#toast button');
      await connected(p); await p.waitForTimeout(800);
      ok((((await ctxOf(p)).data || {}).history || []).length === had.length, 'Undo brings the history back');
      await ctx.close();
    }
    // 5. Storage that's blocked, and writes that fail once it's open.
    {
      const ctx = await appContext(browser, { bar: true });
      await ctx.addInitScript(() => { if (window.top !== window) return; const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name) { if (name === '21Board-apps') throw new DOMException('The user denied permission to access the database.', 'UnknownError'); return open.apply(this, arguments); }; });
      const p = await openApp(ctx, 'timer');
      await listen(p);
      await startTimer(p); await p.waitForTimeout(600);
      const shownNow = await p.evaluate(() => document.getElementById('toast').innerText.trim());
      const said = await p.evaluate(() => window.__said);
      ok(await isConnected(p) && (shownNow.includes(aw('notStored')) || said.includes(aw('notStored'))) && !said.slice(1).includes(aw('notStored')), `storage blocked: the app works and says “${aw('notStored')}” once (${shownNow}; ${said.join(' | ')})`);
      await ctx.close();
      const ctx2 = await appContext(browser, { bar: true });
      await ctx2.clock.install();   // (a failed write is tried again every 5 s: runFor moves the app's clock on)
      await ctx2.addInitScript(() => { if (window.top !== window) return; window.__tx = { rw: 0 }; const tx = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, mode) { if (this.name === '21Board-apps' && mode === 'readwrite') { window.__tx.rw++; if (window.__failTx) throw new DOMException('The transaction was aborted.', 'AbortError'); } return tx.apply(this, arguments); }; });
      const q = await openApp(ctx2, 'timer');
      await q.evaluate(() => { window.__failTx = true; });
      const rw0 = await q.evaluate(() => window.__tx.rw);
      await startTimer(q); await q.waitForTimeout(500);
      const said2 = await q.evaluate(() => document.getElementById('toast').innerText.trim());
      await q.clock.runFor(5600);   // the next try, 5 s on
      const tries = await q.evaluate(() => window.__tx.rw);
      await q.evaluate(() => { window.__failTx = false; });
      const want = (await ctxOf(q)).data;
      await q.clock.runFor(5000);   // and the one after, which works
      const landed = await eventually(async () => JSON.stringify((await records(q))['data:timer:1']) === JSON.stringify(want), 8000);
      ok(said2.includes(aw('notSaved')) && tries >= rw0 + 2 && landed, `a write that throws says “${aw('notSaved')}”, tries the database again, and the value lands once writes work (${said2}; ${tries - rw0} tries; ${landed})`);
      // Reset while writes fail: the old work goes once they work again, so a reload never brings it back.
      const old = (await records(q))['data:timer:1'];
      await q.evaluate(() => { window.__failTx = true; });
      await askReset(q); await q.click('#ask .yes');
      await connected(q); await q.waitForTimeout(600);
      await q.evaluate(() => { window.__failTx = false; });
      await q.clock.runFor(5000);   // the next try
      const gone = await eventually(async () => !(await records(q))['data:timer:1'], 8000);
      await q.reload(); await connected(q); await q.waitForTimeout(400);
      const after = (await ctxOf(q)).data;
      ok(!!old && gone && JSON.stringify(after) !== JSON.stringify(old), `Reset while writes fail clears the old work once they work again, and a reload doesn’t bring it back (${JSON.stringify(after)})`);
      await ctx2.close();
      // The database closes under it (the site's data cleared): it opens it again and writes the window's work back.
      const ctx3 = await appContext(browser, { bar: true });
      const r = await openApp(ctx3, 'timer');
      await listen(r);
      await startTimer(r); await r.waitForTimeout(600);
      const work = (await ctxOf(r)).data;
      const cdp = await ctx3.newCDPSession(r);
      await cdp.send('Storage.clearDataForOrigin', { origin: new URL(BASE).origin, storageTypes: 'indexeddb' });
      await r.waitForTimeout(500);
      const rewritten = await eventually(async () => JSON.stringify((await records(r))['data:timer:1']) === JSON.stringify(work), 10000);
      const said3 = await r.evaluate(() => window.__said);
      ok(!!work && rewritten && !said3.includes(aw('notStored')), `the database closed under it: the app opens it again and writes the window’s work back, with no message (${rewritten}; ${said3.join(' | ') || 'none'})`);
      await ctx3.close();
    }
    // 6. Mini window.
    {
      const ctx = await appContext(browser, { bar: true });
      const p = await openApp(ctx, 'timer');
      await startTimer(p); await p.waitForTimeout(600);
      const work = (await ctxOf(p)).data;
      await openList(p);
      const pipPage = ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null);
      await pick(p, aw('pip'));
      const mini = await pipPage;
      const there = mini ? await connected(mini, 8000) : false;
      const note = await p.evaluate(() => [!document.getElementById('away').hidden, document.getElementById('awaytext').innerText.trim(), document.getElementById('awayback').innerText.trim()]);
      ok(there && note[0] && note[1] === awIn('pip.away', 'en') && note[2] === awIn('pip.back', 'en'), `Mini window opens with the widget there, connected; the app’s window says ${note.slice(1).join(' / ')}`);
      await p.click('#awayback');
      const home = await connected(p, 8000), d2 = home ? (await ctxOf(p)).data : null;
      ok(home && JSON.stringify(d2 && d2.state || d2) !== 'null' && (d2 || {}).duration === (work || {}).duration && await p.evaluate(() => document.getElementById('away').hidden), 'Show here brings the widget back, connected, with its work');
      await openList(p);
      const pipPage2 = ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null);
      await pick(p, aw('pip'));
      const mini2 = await pipPage2;
      if (mini2) await connected(mini2, 8000);
      await p.reload(); await connected(p);
      ok(!!mini2 && await eventually(async () => mini2.isClosed(), 5000), 'a reload of the app’s page closes its mini window, so its widget never runs twice');
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  // ======================================================================================================================
  ['Apps: offline and updates', async (browser) => {
    errors.length = 0;
    ok(stamped(), STAMPED);
    const controlled = p => p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 }).then(() => true, () => false);
    // 1 and 2. A first visit is taken over; then offline, every app's address opens its app, and nearby ones go to it.
    {
      deploy('apps', { version: 'TEST-1' });
      const base = BASE + '__site/apps/';
      const ctx = await browser.newContext({ viewport: { width: 500, height: 400 } });
      await stubWeather(ctx);
      const p = watch(await ctx.newPage());
      await p.goto(appUrl('timer', '', base)); await connected(p);
      ok(await controlled(p), 'an app’s first visit is taken over by the board’s worker once it has the same build');
      await ctx.setOffline(true);
      for (const w of APPS) {
        await p.goto(appUrl(w.id, '', base));
        ok(await connected(p) && await p.title() === nameOf(w.id), `offline, ${w.id}’s address opens its app with its widget (${await p.title()})`);
      }
      for (const tail of ['widgets/timer/app', 'widgets/timer/app/anything', 'widgets/timer/app?menu=strip']) {
        await p.goto(base + tail);
        ok(p.url().startsWith(appUrl('timer', '', base)) && await connected(p) && await p.title() === nameOf('timer'), `offline, ${tail} lands on 21Timer (${p.url()})`);
      }
      ok(new URL(p.url()).search === '?menu=strip' && await shown(p) === 'strip', 'with its ?menu=');
      await p.goto(base); await boardUp(p);
      ok(await p.locator('.picker-btn.left').isVisible(), 'offline, the board’s address still opens the board');
      await ctx.close();
    }
    // 3. Updates by the board's rules (board.js section 15). A new version that downloads waits without a word, with
    // Update in Settings, which starts the app again on it. It takes over when the app next starts with no other 21Board
    // tab or app open, or when the app is seen again after an hour out of sight with nothing going on. A window open 3
    // days or more says so. The hour is 1 second here (window.__board21.updateWaits), and out of sight is the page's
    // visibilityState, set by the test (SIGHT).
    const vn = n => ({ 'sdk/app.js': t => t + `\nwindow.__appRel = 'v${n}';\n`, 'widgets/timer/index.html': t => t.replace('<head>', `<head><meta name="rel" content="v${n}">`) });
    const v2 = vn(2), v3 = vn(3);
    const rel = async p => [await p.evaluate(() => window.__appRel || 'v1'), await wframe(p).evaluate(() => (document.querySelector('meta[name="rel"]') || { content: 'v1' }).content)].join(' ');
    const waiting = p => eventually(() => p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r && !!r.waiting && !r.installing)), 20000);
    const away = async (p, ms) => { await p.evaluate(() => { window.__same = 1; window.__sight('hidden'); }); await p.waitForTimeout(ms); await p.evaluate(() => window.__sight('visible')); };
    {
      deploy('appup', { version: 'TEST-1' });
      const base = BASE + '__site/appup/';
      const ctx = await browser.newContext({ viewport: { width: 500, height: 400 } });
      await ctx.addInitScript(TITLE_BAR, true);
      await ctx.addInitScript(SIGHT);
      await ctx.addInitScript(UPDATE_WAITS, { away: 1000 });
      const p = watch(await ctx.newPage());
      await p.goto(appUrl('timer', '', base)); await connected(p); await controlled(p);
      await listen(p);
      deploy('appup', { version: 'TEST-2', change: v2 });
      await updateCheck(p);
      await p.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => Promise.resolve(); dispatchEvent(e); });
      await settings(p);
      const want = JSON.stringify([aw('language'), aw('theme'), aw('install'), aw('update'), aw('reset')]);
      const offered = await eventually(async () => JSON.stringify((await backLabels(p)).slice(-5)) === want, 20000);
      const said = await p.evaluate(() => window.__said.slice());
      ok(offered && !said.length, `a new version that downloads while the app is open says nothing, and Settings ends with Language, Theme, Install, Update, and Reset… (${JSON.stringify({ said, rows: await backLabels(p) })})`);
      const nav = p.waitForEvent('framenavigated', { timeout: 15000 }).catch(() => null);
      if (await backRow(p, aw('update')).count()) await backRow(p, aw('update')).click();
      await nav; await p.waitForLoadState(); await connected(p); await p.waitForTimeout(500);
      ok(await rel(p) === 'v2 v2', 'Update starts the app again: its page and its widget are both the new version (' + await rel(p) + ')');
      const now = () => rel(p).catch(() => 'starting');
      // At launch, with no other 21Board tab or app open, it starts on the new version; with a board tab open, on its own.
      deploy('appup', { version: 'TEST-3', change: v3 });
      await updateCheck(p);
      const got3 = await waiting(p);
      await p.reload();
      ok(got3 && await eventually(async () => await isConnected(p) && await now() === 'v3 v3', 15000), `at launch, with no other tab or app open, the app starts on the new version (${await now()})`);
      const board = watch(await ctx.newPage());
      await board.goto(base); await boardUp(board);
      deploy('appup', { version: 'TEST-4', change: vn(4) });
      await updateCheck(p);
      const got4 = await waiting(p);
      await p.reload(); await connected(p); await p.waitForTimeout(1000);
      ok(got4 && await now() === 'v3 v3', `with a board tab open, it starts on the version it has (${await now()})`);
      await board.close();
      // An hour out of sight, then seen again: with the Timer running, nothing restarts; then, stopped, the app starts
      // again on the new version.
      await startTimer(p);
      await away(p, 1500); await p.waitForTimeout(1500);   // (a restart would start by now: there must be none)
      ok(await p.evaluate(() => window.__same === 1).catch(() => false) && await now() === 'v3 v3', `an hour away with the Timer running: nothing restarts (${await now()})`);
      await startTimer(p);   // (paused)
      await away(p, 1500);   // (the hour away)
      ok(await eventually(async () => await isConnected(p) && await now() === 'v4 v4', 15000), `once it has stopped, the next hour away starts the app again on the new version (${await now()})`);
      // A window open 3 days or more says so, with Update.
      await p.evaluate(() => Object.assign(window.__board21.updateWaits, { old: 0 }));
      deploy('appup', { version: 'TEST-5', change: vn(5) });
      await updateCheck(p);
      const msg = () => p.evaluate(() => document.getElementById('toast').classList.contains('on') ? document.querySelector('#toast span').innerText.trim() + ' | ' + document.querySelector('#toast button').innerText.trim() : '');
      const want5 = aw('update.ready', nameOf('timer')) + ' | ' + aw('update');
      ok(await eventually(async () => await msg() === want5, 20000), `a window open 3 days or more says “${aw('update.ready', nameOf('timer'))}” with ${aw('update')} (${await msg()})`);
      await ctx.close();
    }
    // An urgent copy (sw.js URGENT_BELOW) installs itself once the app has gone 10 minutes with no touch, click, key, or
    // wheel, with nothing going on, as on the board. An app already on the marked release keeps the rules above. The 10
    // minutes are 6 seconds here, checked every quarter second.
    {
      const urgent = (n, below) => Object.assign(vn(n), { 'sw.js': t => t.replace(/const URGENT_BELOW = '[^']*'/, `const URGENT_BELOW = '${below}'`) });
      deploy('appurgent', { version: '2026.12.11-9' });
      const base = BASE + '__site/appurgent/';
      const ctx = await browser.newContext({ viewport: { width: 500, height: 400 } });
      await ctx.addInitScript(SIGHT);
      await ctx.addInitScript(UPDATE_WAITS, { idle: 6000, tick: 250 });
      const p = watch(await ctx.newPage());
      await p.goto(appUrl('timer', '', base)); await connected(p); await controlled(p);
      const now = () => rel(p).catch(() => 'starting');
      const waits = () => p.evaluate(() => window.__same === 1 && navigator.serviceWorker.getRegistration().then(r => !!r && !!r.waiting)).catch(() => false);
      await startTimer(p);
      deploy('appurgent', { version: '2026.12.11-16', change: urgent(2, '2026.12.11-16') });
      await updateCheck(p);
      ok(await waiting(p), '(2026.12.11-16 downloaded, marked urgent)');
      // The 10 minutes gone at once (idle 0) for 2 s of checks every quarter second: nothing installs while the Timer runs.
      await p.evaluate(() => { window.__same = 1; window.__board21.updateWaits.idle = 0; });
      await p.waitForTimeout(2000);   // (an install would start by now: there must be none)
      await p.evaluate(() => { window.__board21.updateWaits.idle = 6000; });
      ok(await waits() && await now() === 'v1 v1', `an urgent copy waits, 10 minutes untouched or not, while the Timer runs (${await now()})`);
      await startTimer(p);   // (paused)
      await p.waitForTimeout(3000);   // (half the 10 minutes, untouched)
      await wframe(p).locator('#display').click();
      await p.waitForTimeout(3000);   // (the 10 minutes since the pause: the tap must have started them again)
      const d = await p.locator('iframe[name^="b21-board:app-"]').boundingBox();
      await p.mouse.move(d.x + d.width / 2, d.y + d.height / 2); await p.mouse.wheel(0, 120);
      await p.waitForTimeout(4500);   // (past the 10 minutes since the tap: the wheel must have started them again)
      ok(await waits(), 'once it stops, a tap and the wheel each start the 10 minutes again');
      ok(await eventually(async () => await isConnected(p) && await now() === 'v2 v2', 15000), `then the urgent copy installs itself (${await now()})`);
      deploy('appurgent', { version: '2026.12.11-17', change: urgent(3, '2026.12.11-16') });
      await updateCheck(p);
      ok(await waiting(p), '(2026.12.11-17 downloaded, its mark still 2026.12.11-16)');
      await p.evaluate(() => { window.__same = 1; window.__board21.updateWaits.idle = 0; });   // (the 10 minutes gone at once)
      await p.waitForTimeout(2000);   // (an install would start by now: there must be none)
      ok(await waits(), 'an app already on the marked release ignores the mark: 10 minutes untouched installs nothing');
      await ctx.close();
    }
    // With its storage blocked, the app keeps its work only in memory: an hour away doesn't start it again.
    {
      deploy('appmem', { version: 'TEST-1' });
      const base = BASE + '__site/appmem/';
      const ctx = await browser.newContext({ viewport: { width: 500, height: 400 } });
      await ctx.addInitScript(SIGHT);
      await ctx.addInitScript(UPDATE_WAITS, { away: 1000 });
      await ctx.addInitScript(() => { if (window.top !== window) return; const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name) { if (name === '21Board-apps') throw new DOMException('The operation is insecure.', 'SecurityError'); return open.apply(this, arguments); }; });
      const p = watch(await ctx.newPage());
      await p.goto(appUrl('timer', '', base)); await connected(p); await controlled(p);
      await startTimer(p); await startTimer(p);   // (started, then paused)
      deploy('appmem', { version: 'TEST-2', change: v2 });
      await updateCheck(p);
      const got = await waiting(p);
      await away(p, 1500); await p.waitForTimeout(1500);   // (a restart would start by now: there must be none)
      const s = { same: await p.evaluate(() => window.__same === 1).catch(() => false), on: await rel(p).catch(() => 'starting') };
      ok(got && s.same && s.on === 'v1 v1', `with its storage blocked, an hour away doesn’t start the app again (${JSON.stringify(s)})`);
      await ctx.close();
    }
    // 4. Update in the board starts the app again too; with a write failing, the app offers Update instead.
    {
      deploy('both', { version: 'TEST-1' });
      const base = BASE + '__site/both/';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(UPDATE_WAITS, { old: 0 });   // (the board's tab open 3 days or more: Update is on its message, as before)
      await ctx.addInitScript(() => { if (window.top !== window) return; const tx = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, mode) { if (this.name === '21Board-apps' && mode === 'readwrite' && window.__failTx) throw new DOMException('The transaction was aborted.', 'AbortError'); return tx.apply(this, arguments); }; });
      const board = watch(await ctx.newPage());
      await board.goto(base); await boardUp(board); await controlled(board);
      const app = watch(await ctx.newPage());
      await app.goto(appUrl('timer', '', base)); await connected(app); await controlled(app);
      const upgrade = async (version, change) => {
        deploy('both', { version, change });
        await updateCheck(board);
        await board.waitForSelector('#toasts .toast button:has-text("Update")', { timeout: 20000 }).catch(() => {});
        const anew = board.waitForEvent('domcontentloaded', { timeout: 15000 }).catch(() => {});   // (the board starts again)
        await board.locator('#toasts .toast button', { hasText: 'Update' }).first().click().catch(() => {});
        await anew;
      };
      await upgrade('TEST-2', v2);
      const again = await eventually(async () => await isConnected(app) && await rel(app) === 'v2 v2', 20000);
      ok(again, 'Update in the board starts an open app again too, on the new version (' + await rel(app).catch(() => '?') + ')');
      await app.evaluate(() => { window.__failTx = true; window.__stay = 1; });
      await wframe(app).locator('#go').click(); await app.waitForTimeout(600);
      await upgrade('TEST-3', v3);
      await boardUp(board);
      const offered = await eventually(() => app.evaluate(() => document.querySelector('#toast span').innerText.trim()).then(t => t === aw('update.ready', nameOf('timer'))), 15000);
      ok(offered && await app.evaluate(() => window.__stay === 1), 'with a write failing, the app offers Update instead of starting again');
      await ctx.close();
    }
    // 5. With its storage blocked, the app keeps its work only in memory: Update in the board makes it offer Update
    // instead of starting again, as the board does.
    {
      deploy('bothmem', { version: 'TEST-1' });
      const base = BASE + '__site/bothmem/';
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(UPDATE_WAITS, { old: 0 });
      await ctx.addInitScript(() => { if (window.top !== window) return; const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name) { if (name === '21Board-apps') throw new DOMException('The operation is insecure.', 'SecurityError'); return open.apply(this, arguments); }; });
      const board = watch(await ctx.newPage());
      await board.goto(base); await boardUp(board); await controlled(board);
      const app = watch(await ctx.newPage());
      await app.goto(appUrl('timer', '', base)); await connected(app); await controlled(app);
      await app.evaluate(() => { window.__stay = 1; });
      deploy('bothmem', { version: 'TEST-2', change: v2 });
      await updateCheck(board);
      await board.waitForSelector('#toasts .toast button:has-text("Update")', { timeout: 20000 }).catch(() => {});
      const anew = board.waitForEvent('domcontentloaded', { timeout: 15000 }).catch(() => {});
      await board.locator('#toasts .toast button', { hasText: 'Update' }).first().click().catch(() => {});
      await anew; await boardUp(board);
      const offered = await eventually(() => app.evaluate(() => document.querySelector('#toast span').innerText.trim()).then(t => t === aw('update.ready', nameOf('timer'))), 15000);
      const s = { stay: await app.evaluate(() => window.__stay === 1).catch(() => false), on: await rel(app).catch(() => 'starting') };
      ok(offered && s.stay && s.on === 'v1 v1', `with its storage blocked, Update in the board makes the app offer Update instead of starting again (${JSON.stringify(s)})`);
      await ctx.close();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }]
  ];
};
