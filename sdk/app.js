/*
 * 21Board apps: the host
 * ======================
 * A widget that also runs as an app of its own: one window, no board around it. widgets/<id>/app/index.html, written
 * by tools/apps.js from the registry's `app` field, loads widgets/registry.js, this file, then sdk/app-words.js. This
 * file plays the board's part for that one window over the same SDK messages (docs/WIDGET-SDK.md), so the widget's page
 * can't tell an app from the board. Widgets don't change. README, "21Board apps", has what teachers see.
 *
 *   - The widget's own page, in a frame named 'b21-board:app-<id>-<n>[;<language>]', with the board's sandbox, so its
 *     SDK connects at once. It gets the whole window but for the bar or strip above it.
 *   - Its name ⌄, one button that opens the list. Where it goes (section 7a of the spec, layout()):
 *       full screen          the app's choice (below)
 *       our title bar        navigator.windowControlsOverlay.visible: the bar in the window's own title bar
 *                            (Chromebooks, and Chrome on computers). The rest of the bar moves the window.
 *       our title bar off    an installed window that has the overlay, hidden: the small tab, always
 *       no title bar         anything else (an iPad or phone Home Screen app, a panel or a browser tab): the app's
 *                            choice, ?menu=tab or ?menu=strip, else the registry's app.menu, else the tab.
 *     The tab sits over the widget's top edge and pushes nothing. The strip is a slim title bar above the widget. Only
 *     the name shows: the widget's status (setTitle) is the button's description, for screen readers.
 *   - Notches, islands, cameras, and rounded corners: every control and the widget sit inside env(safe-area-inset-*).
 *     In a Home Screen app on an iPad or iPhone, at least 32 px from the top and 24 from the bottom, where iOS takes a
 *     drag, as on the board (edges()). The widget's own background runs to every edge (sampleEdges), and theme-color
 *     follows it.
 *   - The list: the widget's rows that the registry's app.first names (the menus Sheet's App menu column), each group
 *     under its heading, Mini window where app.pip asks for it, and Settings. Settings turns the window over to every
 *     other row, Language, Theme, Install, Update, and last Reset…. Done turns it back. With nothing up front, the name
 *     ⌄ turns it over at once.
 *     No corner button, no long-press, no right-click. F10 or the menu key puts the keyboard on the name ⌄.
 *   - Its own work: IndexedDB 21Board-apps, apart from the board's (docs/DATA-FORMAT.md, "21Board apps"). Each window
 *     holds a Web Lock for its number, so a second window takes the next free number and its own work.
 *   - The board's one service worker, for the offline copy and updates.
 * Its words are sdk/app-words.js, a words table: board rows (shown in English for now) with ui(), window rows with t().
 */
(function () {
  'use strict';
  // A website open in a Mini Browser window sent its frame to an app: nothing runs there (sdk/board21.js does the same),
  // and the Mini Browser empties the frame.
  for (var up = window; up !== up.parent;) {
    up = up.parent;
    try { if (up.B21_MINI_BROWSER === true) { window.stop(); return; } } catch (e) { /* another site's page: look past it */ }
  }
  // Written by tools/release.js, never by hand: the release (VERSION in sw.js) and its build, as board.js has them.
  const APP_VERSION = '2026.12.30-2';
  const APP_BUILD = 'a55aaa59';
  var me = document.currentScript;
  var ID = me && me.getAttribute('data-widget');
  var BASE = (me ? me.src : '').replace(/[?#].*$/, '').replace(/sdk\/app\.js$/, '');
  var W = (self.BOARD21_WIDGETS || []).filter(function (w) { return w && w.id === ID && !w.external; })[0];
  // The app's words: sdk/app-words.js calls Board21.words({ window, board }) once this file has run.
  var TABLE = { window: {}, board: {} };
  self.Board21 = { words: function (t) { ['window', 'board'].forEach(function (s) { if (t && t[s] && typeof t[s] === 'object') Object.assign(TABLE[s], t[s]); }); } };
  if (!W) return;
  var APP = W.app && typeof W.app === 'object' ? W.app : {};
  var list = function (v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string' && x; }) : []; };
  var NAME = typeof APP.name === 'string' && APP.name ? APP.name : W.name;
  // Where the name ⌄ goes with no title bar: ?menu=tab or ?menu=strip for this address, else the registry's. Never saved.
  var ASKED = new URLSearchParams(location.search).get('menu');
  var CHOICE = ASKED === 'tab' || ASKED === 'strip' ? ASKED : APP.menu === 'strip' ? 'strip' : 'tab';
  // The widget's rows for the first menu (the menus Sheet's App menu column; every other row goes on Settings), rows that
  // erase work at once (the Calculator's Clear history: Undo follows them), id starts whose checked rows are always
  // switches (Weather's Show), and whether Mini window helps (21Timer).
  var FIRST = list(APP.first), UNDO = list(APP.undo), SWITCHES = list(APP.switches), PIP = APP.pip === true;
  var PROTOCOL = 1;
  var STRIP_H = 44;   // the strip's height, and every touch target's
  var LANGS = Array.isArray(W.languages) && W.languages.length ? W.languages : ['en'];
  // The four languages, each in its own words, as the SDK's NAMES has them.
  var NAMES = { en: 'English', es: 'Español', ru: 'Русский', uk: 'Українська' };
  var LOCALES = { en: 'en-US', es: 'es-US', ru: 'ru-RU', uk: 'uk-UA' };
  var FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  // Messages go to and come from this site only.
  var ORIGIN = location.origin && location.origin !== 'null' ? location.origin : '/';
  // The board's frame (board.js SANDBOX, createFrame).
  var SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads';
  // The board's palettes, accents, and title bar ink (board.js PALETTES, ACCENTS, TITLE_INK), with its font.
  var PALETTES = {
    light: { 'bg': '#ffffff', 'surface': '#f9fafb', 'surface-2': '#f3f4f6', 'text': '#1f2937', 'muted': '#6b7280', 'border': '#e5e7eb',
      'accent': '#2563eb', 'on-accent': '#ffffff', 'accent-soft': '#eff6ff', 'danger': '#dc2626', 'success': '#16a34a', 'warning': '#d97706', 'font': FONT, 'radius': '10px' },
    dark: { 'bg': '#1e1e1e', 'surface': '#262626', 'surface-2': '#2f2f2f', 'text': '#f9fafb', 'muted': '#9ca3af', 'border': '#3a3a3a',
      'accent': '#60a5fa', 'on-accent': '#0b1220', 'accent-soft': 'rgba(96,165,250,0.18)', 'danger': '#f87171', 'success': '#4ade80', 'warning': '#fbbf24', 'font': FONT, 'radius': '10px' }
  };
  var ACCENTS = { blue: ['#2563eb', '#60a5fa'], purple: ['#7c3aed', '#a78bfa'], red: ['#db1f48', '#fb7185'], orange: ['#c2410c', '#fb923c'], green: ['#15803d', '#4ade80'], slate: ['#475569', '#94a3b8'] };
  var TITLE_INK = { light: ['#1f2937', '#4b5563'], dark: ['#f9fafb', '#d1d5db'] };
  var ICON = {
    gear: '<path d="M19.23 9.66L19.41 10.30L21.92 10.75L21.92 13.25L19.41 13.70L18.77 15.46L18.44 16.04L19.90 18.13L18.13 19.90L16.04 18.44L14.34 19.23L13.70 19.41L13.25 21.92L10.75 21.92L10.30 19.41L8.54 18.77L7.96 18.44L5.87 19.90L4.10 18.13L5.56 16.04L4.77 14.34L4.59 13.70L2.08 13.25L2.08 10.75L4.59 10.30L5.23 8.54L5.56 7.96L4.10 5.87L5.87 4.10L7.96 5.56L9.66 4.77L10.30 4.59L10.75 2.08L13.25 2.08L13.70 4.59L15.46 5.23L16.04 5.56L18.13 4.10L19.90 5.87L18.44 7.96Z"/><circle cx="12" cy="12" r="3.2"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',   // the board's own ⌄
    chevRight: '<path d="M9 5l7 7-7 7"/>',
    chevLeft: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    reset: '<path d="M4.87 11.48A7.5 7.5 0 1 0 13.19 6.4"/><path d="M7.2 6.3L12 2.3L12 10.3Z" fill="currentColor" stroke-width="1.5"/>',
    install: '<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
    update: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    pip: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><rect x="12" y="11.5" width="7" height="5.5" rx="1.2" fill="currentColor" stroke="none"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>'; };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var clone = function (v) { return v == null ? null : JSON.parse(JSON.stringify(v)); };
  var sameJSON = function (a, b) { return JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b); };
  var mixHex = function (a, b, t) {   // (t: the share of b)
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var ch = function (sh) { return Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t); };
    return '#' + [16, 8, 0].map(function (sh) { return ch(sh).toString(16).padStart(2, '0'); }).join('');
  };
  var rgba = function (hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + a + ')'; };
  // Any CSS color the browser computes ('rgb(…)', 'rgba(…)', '#…') as [r, g, b, a], or null.
  function parseColor(c) {
    c = String(c || '').trim();
    var m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(c);
    if (m) { var a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4]; return [+m[1], +m[2], +m[3], a]; }
    m = /^#([0-9a-f]{6})$/i.exec(c);
    if (m) { var n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
    return null;
  }
  var hexOf = function (p) { return '#' + p.slice(0, 3).map(function (v) { return Math.round(v).toString(16).padStart(2, '0'); }).join(''); };
  // board.js luminance and contrast (WCAG, 1 to 21).
  function luminance(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return 1;
    var n = parseInt(m[1], 16);
    var ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  var contrast = function (a, b) { var x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // ------------------------------------------------------------------ words
  // A board row in English (ui), or a window row in the window's language (t). {name} is the app's name.
  var named = function (s) { return String(s).replace(/\{name\}/g, NAME); };
  function t(key) { var row = TABLE.window[key] || TABLE.board[key]; return row ? named(row[S.lang] || row.en || key) : key; }
  function ui(key) { var row = TABLE.board[key] || TABLE.window[key]; return row ? named(row.en || key) : key; }

  // ------------------------------------------------------------------ the board's menu cleaning (board.js)
  // A plain CSS color from a widget (hex, rgb() or hsl()), safe to put in a style attribute; '' otherwise.
  function safeColor(c) {
    return typeof c === 'string' && (/^#[0-9a-f]{3,8}$/i.test(c) || /^(rgb|hsl)a?\([\d\s.,%+-]+\)$/i.test(c)) ? c : '';
  }
  // Widgets may supply SVG icons for their menu items. Keep only harmless SVG.
  function safeSVG(markup) {
    if (typeof markup !== 'string' || !/^\s*<svg[\s>]/i.test(markup) || markup.length > 8000) return '';
    try {
      var doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
      var root = doc.documentElement, svg = function (n) { return n.namespaceURI === 'http://www.w3.org/2000/svg' || n.namespaceURI === null; };
      if (!root || !svg(root) || root.localName !== 'svg' || doc.querySelector('parsererror')) return '';
      // Only paths, shapes, groups, gradients, and clip paths, with no style, link, or url( to another file. (The page reads
      // the icon again as HTML, so no processing instruction, comment, or CDATA stays either.)
      var KEEP = /^(svg|g|path|circle|ellipse|line|polyline|polygon|rect|defs|lineargradient|radialgradient|stop|clippath|symbol)$/i;
      var drop = [], walk = doc.createTreeWalker(root, NodeFilter.SHOW_ALL);
      for (var n = walk.nextNode(); n; n = walk.nextNode()) if (n.nodeType === 1 ? !svg(n) || !KEEP.test(n.localName) : n.nodeType !== 3) drop.push(n);
      drop.forEach(function (x) { x.remove(); });
      [root].concat(Array.from(root.querySelectorAll('*'))).forEach(function (node) {
        Array.from(node.attributes).forEach(function (a) {
          if (/^on/i.test(a.name) || /href$/i.test(a.name) || /^style$/i.test(a.name) || /javascript:|\\/i.test(a.value) || /(url|image(-set)?)\s*\((?!\s*['"]?#)/i.test(a.value)) node.removeAttribute(a.name);
        });
      });
      root.setAttribute('aria-hidden', 'true');
      return root.outerHTML;
    } catch (e) { return ''; }
  }
  // The widget's menu, exactly as board.js's handle() 'menu' case keeps it (an app's widget is never a sealed file).
  function keepOpen(i) { return typeof i.keepOpen === 'boolean' ? { keepOpen: i.keepOpen } : {}; }
  function cleanMenu(items) {
    return (Array.isArray(items) ? items : []).slice(0, 24).map(function (i) {
      i = i || {};
      var item = { id: String(i.id || '').slice(0, 64), label: String(i.label || '').slice(0, 80) };
      if (i.heading) return Object.assign(item, { heading: true });
      if (Array.isArray(i.swatches)) {
        return Object.assign(item, keepOpen(i), {
          swatches: i.swatches.slice(0, 12).map(function (s) {
            return { id: String((s && s.id) || '').slice(0, 64), label: String((s && s.label) || '').slice(0, 40),
              color: safeColor(s && s.color), background: safeColor(s && s.background), checked: !!(s && s.checked) };
          }).filter(function (s) { return s.id && s.color; })
        });
      }
      // A row of short choices, such as numbers: each label at most 3 characters. A choice with no label is left out.
      if (Array.isArray(i.choices)) {
        return Object.assign(item, keepOpen(i), {
          choices: i.choices.slice(0, 12).map(function (c) {
            return { id: String((c && c.id) || '').slice(0, 64), label: Array.from(String((c && c.label) || '')).slice(0, 3).join(''), checked: !!(c && c.checked) };
          }).filter(function (c) { return c.id && c.label.trim(); })
        });
      }
      Object.assign(item, { icon: safeSVG(i.icon), checked: typeof i.checked === 'boolean' ? i.checked : undefined, disabled: !!i.disabled, separator: !!i.separator }, keepOpen(i));
      if (i.value != null && String(i.value) !== '') item.value = String(i.value).slice(0, 40);
      // A submenu row: plain rows, lines, and headings, 16 at most, one level deep, no icons. With no id, it's left out.
      if (Array.isArray(i.sub) && !item.separator) {
        if (!item.id) return null;
        item.sub = i.sub.slice(0, 16).map(function (x) {
          x = x || {};
          if (x.separator) return { separator: true };
          if (x.heading) return { heading: true, label: String(x.label || '').slice(0, 80) };
          if (x.sub || x.swatches || x.choices) return null;
          var o = Object.assign({ id: String(x.id || '').slice(0, 64), label: String(x.label || '').slice(0, 80), checked: typeof x.checked === 'boolean' ? x.checked : undefined, disabled: !!x.disabled }, keepOpen(x));
          if (x.value != null && String(x.value) !== '') o.value = String(x.value).slice(0, 40);
          return o;
        }).filter(Boolean);
      }
      return item;
    }).filter(Boolean);
  }

  // ------------------------------------------------------------------ saving: its own IndexedDB database
  // Once it's open it stays the store: a write that throws or fails is rejected, and saveKind tries it again. Storage
  // that's blocked, or doesn't open in 5 seconds, keeps the work in memory until the window closes, and says so once.
  var Store = {
    db: null, mem: null, said: false,
    memory: function () {
      if (!Store.mem) Store.mem = new Map();
      Store.db = null;
      if (!Store.said) { Store.said = true; setTimeout(function () { toast(ui('notStored')); }, 0); }
    },
    connect: function () {
      return new Promise(function (res, rej) {
        var done = false, r;
        var wait = setTimeout(function () { done = true; rej(new Error('slow')); }, 5000);
        var fail = function () { if (done) return; done = true; clearTimeout(wait); rej(new Error('blocked')); };
        try { r = indexedDB.open('21Board-apps', 1); } catch (e) { fail(); return; }
        r.onupgradeneeded = function () { try { r.result.createObjectStore('records'); } catch (e) { /* (there) */ } };
        r.onerror = fail;
        r.onsuccess = function () {
          var db = r.result;
          if (done || !db.objectStoreNames.contains('records')) { try { db.close(); } catch (e) { /* ignore */ } fail(); return; }   // (a late answer is closed, never mixed in)
          done = true; clearTimeout(wait);
          db.onversionchange = function () { try { db.close(); } catch (e) { /* ignore */ } Store.lost(db); };
          db.onclose = function () { Store.lost(db); };
          res(db);
        };
      });
    },
    open: function () { return Store.connect().then(function (db) { Store.db = db; }, function () { Store.memory(); }); },
    // The database closed under it (another tab upgraded it, or the site's data was cleared): open it again, trying
    // three times, and write the window's work back in it. If it won't open, memory.
    reopening: null,
    lost: function (db) {
      if (Store.db !== db || Store.mem) return;
      Store.db = null;
      var waits = [250, 1000, 3000];
      var again = function () {
        return new Promise(function (r) { setTimeout(r, waits.shift()); }).then(Store.connect).then(function (d) {
          Store.db = d; Store.reopening = null; restore();
        }, function () {
          if (waits.length) return again();
          Store.reopening = null; Store.memory();
        });
      };
      Store.reopening = again();
    },
    tx: function (mode, fn) {
      if (Store.mem) return Promise.resolve(fn(null));
      var go = function () {
        return new Promise(function (res, rej) {
          var t, out;
          if (!Store.db) { rej(new Error('closed')); return; }
          try { t = Store.db.transaction('records', mode); out = fn(t.objectStore('records')); } catch (e) { rej(e); return; }
          t.oncomplete = function () { res(out && 'result' in out ? out.result : undefined); };
          t.onerror = t.onabort = function () { rej(t.error || new Error('aborted')); };
        });
      };
      return Store.reopening ? Store.reopening.then(go) : go();
    },
    get: function (k) { return Store.mem ? Promise.resolve(Store.mem.get(k)) : Store.tx('readonly', function (st) { return st.get(k); }); },
    put: function (k, v) { return Store.mem ? Promise.resolve(void Store.mem.set(k, clone(v))) : Store.tx('readwrite', function (st) { st.put(v, k); }); },
    del: function (k) { return Store.mem ? Promise.resolve(void Store.mem.delete(k)) : Store.tx('readwrite', function (st) { st.delete(k); }); }
  };

  // ------------------------------------------------------------------ one instance per window
  // Each window holds a Web Lock for its number while it's open. Opening the app again takes the lowest free number,
  // and with it that number's saved work, as reopening a closed window on the board does. A reload asks for its own
  // number first (sessionStorage). Without Web Locks, the window takes the number it had, or 1.
  function claim() {
    var key = '21app:' + ID, want = 0, broken = false;
    try { want = Math.max(0, Math.floor(+sessionStorage.getItem(key) || 0)); } catch (e) { /* blocked */ }
    if (!navigator.locks) return Promise.resolve(want || 1);
    var tryN = function (n) {
      return new Promise(function (res) {
        try {
          navigator.locks.request('21Board app ' + ID + ' ' + n, { ifAvailable: true }, function (lock) {
            if (!lock) { res(false); return null; }
            res(true);
            return new Promise(function () {});   // (held until the window closes)
          }).catch(function () { broken = true; res(false); });
        } catch (e) { broken = true; res(false); }
      });
    };
    return (want ? tryN(want) : Promise.resolve(false)).then(function (ok) {
      if (ok || broken) return want || 1;
      var n = 1;
      var next = function () { return n > 99 || broken ? (want || 1) : tryN(n).then(function (got) { return got ? n : (n++, next()); }); };
      return next();
    }).then(function (n) { try { sessionStorage.setItem(key, String(n)); } catch (e) { /* blocked */ } return n; });
  }

  // ------------------------------------------------------------------ state
  var S = {
    n: 0, data: null, conf: null, lang: 'en', look: 'auto', accent: 'blue', theme: 'light', menu: [], status: '', rt: {},
    connected: false, menuIn: false, flipped: false, popOpen: false, busy: false, turn: null, loaded: false, lastInfo: '', installEvent: null, installed: false, page: 'main',
    focused: true, geo: null, edges: null, update: null, toastAction: null, anchor: null
  };
  var K = { data: function () { return 'data:' + ID + ':' + S.n; }, conf: function () { return 'conf:' + ID + ':' + S.n; }, app: function () { return 'app:' + ID + ':' + S.n; } };
  var mq = matchMedia('(prefers-color-scheme: dark)'), rm = matchMedia('(prefers-reduced-motion: reduce)');
  var DM = { full: matchMedia('(display-mode: fullscreen)'), standalone: matchMedia('(display-mode: standalone)'), wco: matchMedia('(display-mode: window-controls-overlay)') };
  var themeNow = function () { return S.look === 'light' || S.look === 'dark' ? S.look : mq.matches ? 'dark' : 'light'; };
  // The palette the widget gets, with the accent applied, as board.js paletteFor does.
  function paletteFor(theme) {
    var base = Object.assign({}, PALETTES[theme]);
    if (S.accent === 'blue' || !ACCENTS[S.accent]) return base;
    var c = ACCENTS[S.accent][theme === 'dark' ? 1 : 0];
    base.accent = c;
    base['accent-soft'] = theme === 'dark' ? rgba(c, 0.18) : mixHex(c, '#ffffff', 0.9);
    return base;
  }
  // The focused tint, as board.js focusTint: 25% of the accent (dark theme 35%), less where the text would read under 4.5:1.
  function focusTint(c, dark) {
    var base = dark ? '#1e1e1e' : '#ffffff', ink = TITLE_INK[dark ? 'dark' : 'light'];
    for (var p = dark ? 35 : 25; ; p--) {
      var bg = mixHex(c, base, 1 - p / 100);
      if (p <= (dark ? 21 : 9) || (ink.every(function (i) { return contrast(i, bg) >= 4.5; }) && contrast(c, bg) >= 3)) return bg;
    }
  }
  // A title bar's tints, as the board's: faint, and stronger while the window has focus. Blue's are index.html's.
  function tints(theme) {
    var dark = theme === 'dark';
    if (S.accent === 'blue' || !ACCENTS[S.accent]) return dark ? { faint: '#22324a', focus: '#354d6b' } : { faint: '#eff6ff', focus: '#c9d8fa' };
    var c = ACCENTS[S.accent][dark ? 1 : 0];
    return { faint: dark ? mixHex(c, '#1e1e1e', 0.8) : mixHex(c, '#ffffff', 0.92), focus: focusTint(c, dark) };
  }
  // A new window's language: the device's, where the widget has it.
  function deviceLang() {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (var i = 0; i < ls.length; i++) { var c = String(ls[i]).slice(0, 2).toLowerCase(); if (LANGS.indexOf(c) >= 0) return c; }
    return 'en';
  }
  function saveApp() { return Store.put(K.app(), { lang: S.lang, look: S.look, accent: S.accent }).catch(function () { /* (kept here; the next change tries again) */ }); }

  // ------------------------------------------------------------------ the page
  var STYLE = [
    '@font-face { font-family: "Inter"; src: url("' + BASE + 'fonts/Inter-21Board.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }',
    ':root { --sa-t: env(safe-area-inset-top, 0px); --sa-r: env(safe-area-inset-right, 0px); --sa-b: env(safe-area-inset-bottom, 0px); --sa-l: env(safe-area-inset-left, 0px); --k: 1; --up: 1; }',
    ':root.edges { --sa-t: max(env(safe-area-inset-top, 0px), 32px); --sa-b: max(env(safe-area-inset-bottom, 0px), 24px); }',
    ':root.edges.below { --sa-t: env(safe-area-inset-top, 0px); }',
    ':root { color-scheme: light; --stage: #d9dce1; --back: #f2f2f7; --row: #ffffff; --sep: #e5e7eb; --switch-off: #d1d5db; --head: #4b5563; --ring: #848c99; --tab-edge: rgba(0,0,0,.14); --shadow: 0 18px 50px rgba(0,0,0,.28), 0 4px 14px rgba(0,0,0,.12); }',
    ':root[data-theme="dark"] { color-scheme: dark; --stage: #0b0b0c; --back: #121212; --row: #262626; --sep: #3a3a3a; --switch-off: #4b5563; --head: #9ca3af; --ring: #7b8391; --tab-edge: rgba(255,255,255,.16); --shadow: 0 18px 50px rgba(0,0,0,.7), 0 4px 14px rgba(0,0,0,.5); }',
    '*, *::before, *::after { box-sizing: border-box; }',
    'html, body { margin: 0; height: 100%; overflow: hidden; background: var(--edge-top, var(--bg)); color: var(--text); font: 16px/1.35 ' + FONT + '; -webkit-tap-highlight-color: transparent; }',
    'button { font: inherit; color: inherit; touch-action: manipulation; }',
    'svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }',
    '#probe { position: fixed; left: 0; top: 0; width: 0; height: 0; visibility: hidden; pointer-events: none; padding: var(--sa-t) var(--sa-r) var(--sa-b) var(--sa-l); }',
    // The card: front (the widget) and back (its settings), below a title bar or strip. While it turns, the stage shows
    // around it. The widget's own background runs to every edge (--edge).
    '#stage { position: fixed; left: 0; right: 0; bottom: 0; top: var(--st-top, 0px); perspective: 1600px; background: var(--edge, var(--bg)); }',
    '#stage.turning { background: var(--stage); }',
    '.face { position: absolute; inset: 0; overflow: hidden; background: var(--bg); transform-origin: 50% 50%; backface-visibility: hidden; }',
    '#front { background: var(--edge, var(--bg)); }',
    '#stage.turning .face { border-radius: 14px; box-shadow: var(--shadow); }',
    '.face.away { visibility: hidden; }',
    '#frame { position: absolute; left: 0; top: 0; border: 0; display: block; background: var(--bg); transform-origin: 0 0; }',
    '#frame:focus { outline: none; }',
    // The widget in the mini window: what this window shows meanwhile, inside the safe area.
    '#away { position: absolute; left: var(--bx, 0px); top: var(--by, 0px); width: var(--bw, 100%); height: var(--bh, 100%); display: grid; place-items: center; align-content: center; gap: 14px; padding: 16px; text-align: center; color: var(--muted); font-size: 17px; }',
    '#away[hidden] { display: none; }',
    '.appicon { border-radius: 50%; display: grid; place-items: center; color: #fff; flex: none; }',
    '.appicon svg { stroke-width: 2; }',
    '#away .appicon { width: 56px; height: 56px; } #away .appicon svg { width: 32px; height: 32px; }',
    '#away button { height: 44px; padding: 0 20px; border: 0; border-radius: 22px; background: var(--surface-2); color: var(--text); font-weight: 600; cursor: pointer; }',
    '#away button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }',
    // ---- Our title bar (the window's own, .wco) and the strip: the name ⌄ is one button; the rest of the bar moves the window.
    '#bar { position: fixed; z-index: 5; left: 0; right: 0; top: 0; height: var(--bar-h, 0px); background: var(--tb); color: var(--tb-ink); -webkit-app-region: drag; app-region: drag; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; transition: background-color .2s; }',
    '#bar[hidden], #tab[hidden] { display: none; }',
    '#bar .area { position: absolute; display: flex; align-items: center; justify-content: center; min-width: 0; padding: 0 8px; }',
    '#bar.wco .area { left: var(--tb-x, 0px); top: var(--tb-y, 0px); width: var(--tb-w, 100%); height: var(--tb-h, 32px); }',
    '#bar.strip .area { left: var(--sa-l); right: var(--sa-r); top: var(--sa-t); bottom: 0; }',
    '.lbl { -webkit-app-region: no-drag; app-region: no-drag; border: 0; margin: 0; padding: 0; background: none; color: inherit; cursor: pointer; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }',
    '#bar .lbl { display: inline-flex; align-items: center; gap: calc(4px * var(--k)); max-width: 100%; height: var(--lbl-h, 32px); padding: 0 calc(6px * var(--k)) 0 calc(12px * var(--k)); border-radius: calc(8px * var(--k)); font-size: calc(15px * var(--k)); white-space: nowrap; transition: background-color .15s; }',
    '#bar .lbl:not([aria-expanded="true"]):hover { background: var(--tb-hover); }',
    '.lbl .name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; min-width: 0; }',
    '.lbl svg { width: calc(18px * var(--k)); height: calc(18px * var(--k)); color: var(--tb-muted); transition: transform .15s; }',
    '.lbl:focus-visible { outline: none; }',
    '#bar .lbl:focus-visible, #tab .lbl:focus-visible .pill { box-shadow: 0 0 0 3px var(--accent); }',
    // Open: the accent with its own text, and the ⌄ turned over, as a board window's.
    '#bar .lbl[aria-expanded="true"], #tab .lbl[aria-expanded="true"] .pill { background: var(--accent); color: var(--on-accent); }',
    '.lbl[aria-expanded="true"] svg { color: var(--on-accent); transform: rotate(180deg); }',
    // ---- The tab: the same button at the top center, inside the safe area, over the widget's top edge. 44 px to tap,
    // 32 drawn.
    '#tab { position: fixed; z-index: 5; top: var(--sa-t); left: var(--sa-l); right: var(--sa-r); height: 0; display: flex; justify-content: center; pointer-events: none; }',
    '#tab .lbl { pointer-events: auto; display: flex; align-items: center; height: calc(' + STRIP_H + 'px * var(--k)); max-width: 60vw; padding: 0 calc(6px * var(--k)); }',
    '#tab .pill { display: inline-flex; align-items: center; gap: calc(3px * var(--k)); height: calc(32px * var(--k)); max-width: 100%; min-width: 0; padding: 0 calc(8px * var(--k)) 0 calc(14px * var(--k)); border-radius: calc(16px * var(--k)); background: var(--tab-bg); color: var(--tb-ink); box-shadow: 0 0 0 1px var(--tab-edge), 0 2px 8px rgba(0,0,0,.14); font-size: calc(14px * var(--k)); white-space: nowrap; -webkit-backdrop-filter: blur(12px) saturate(1.4); backdrop-filter: blur(12px) saturate(1.4); transition: background-color .15s; }',
    '#tab .pill .name { font-weight: 650; }',
    '#tab .lbl:not([aria-expanded="true"]):hover .pill { background: var(--tb); }',
    // A call for attention: the bar, the tab, or the strip flashes the accent, as on the board.
    '#bar.att, #tab.att .pill { animation: att 1s ease-in-out 5; }',
    '#bar.att .lbl, #bar.att .lbl svg, #tab.att .pill, #tab.att .pill svg { animation: att-ink 1s ease-in-out 5; }',
    '@keyframes att { 50% { background: var(--accent); } }',
    '@keyframes att-ink { 50% { color: var(--on-accent); } }',
    // ---- The back: big rows, grouped, in one column up to 600 px wide, inside the safe area. The header is as wide, so
    // Done sits over the rows' right edge. layout() centers the column where it fits (mid), with a scroll bar's room on
    // both sides (--gut-l, --gut-r), and a big window (the panel) draws it bigger (big).
    '#back { --colw: 600px; background: var(--back); display: flex; flex-direction: column; padding: var(--bp-t, 0px) var(--bp-r, 0px) var(--bp-b, 0px) var(--bp-l, 0px); }',
    '#back, #pop, #toast { zoom: var(--up, 1); }',
    '#back header { flex: none; display: flex; align-items: center; gap: 10px; width: 100%; margin-inline: auto; padding: 10px calc(16px + var(--gut-r, 0px)) 8px calc(16px + var(--gut-l, 0px)); min-height: 60px; }',
    '#back.mid header { max-width: calc(var(--colw) + 32px + var(--gut-l, 0px) + var(--gut-r, 0px)); }',
    '#back header .appicon[hidden], #backbtn[hidden] { display: none; }',
    '#backbtn { flex: none; height: 44px; margin-left: -8px; padding: 0 12px 0 4px; border: 0; border-radius: 22px; background: none; color: var(--accent); font-weight: 600; display: inline-flex; align-items: center; gap: 2px; cursor: pointer; }',
    '#backbtn svg { width: 24px; height: 24px; }',
    '#back header .appicon { width: 28px; height: 28px; } #back header .appicon svg { width: 18px; height: 18px; }',
    '#back h1 { margin: 0; font-size: 19px; font-weight: 700; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '#done { flex: none; height: 44px; min-width: 76px; padding: 0 18px; border: 0; border-radius: 22px; background: var(--accent); color: var(--on-accent); font-weight: 650; cursor: pointer; }',
    '#done:focus-visible, #backbtn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }',
    '#rows { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 0 16px 16px; }',
    '#back.mid #rows { scrollbar-gutter: stable both-edges; } #back.mid #rows .cols { max-width: var(--colw); margin-inline: auto; }',
    '#rows.more { -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 36px), transparent); mask-image: linear-gradient(to bottom, #000 calc(100% - 36px), transparent); }',
    '@media (max-height: 460px) { #back header { min-height: 50px; padding-top: 6px; padding-bottom: 4px; } #back .row { min-height: 46px; padding-top: 6px; padding-bottom: 6px; } }',
    '.sec { margin: 0 0 14px; container-type: inline-size; }',
    // Reset…, last and on its own, 24 px under the rest.
    '#rows .sec.end { margin: 24px 0 0; }',
    // A long run of switches (Weather's Show) takes two columns where they fit.
    '@container (min-width: 500px) { .box.many { display: grid; grid-template-columns: 1fr 1fr; } .box.many > :nth-child(2) { box-shadow: none; } .box.many > :nth-child(odd) { border-right: 1px solid var(--sep); } }',
    '.sec h2 { margin: 6px 4px 6px; font-size: 13px; font-weight: 600; color: var(--head); letter-spacing: .01em; }',
    '.box { background: var(--row); border-radius: 12px; overflow: hidden; }',
    '.row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 50px; padding: 8px 14px; border: 0; background: none; text-align: left; font-size: 17px; position: relative; color: var(--text); }',
    '.box > * + * { box-shadow: inset 0 1px 0 var(--sep); } .box > .rowlab + * { box-shadow: none; }',
    'button.row { cursor: pointer; } button.row:active:not([disabled]) { background: var(--surface-2); }',
    '.row .lab { flex: 1; min-width: 0; }',
    '.row .val { color: var(--muted); font-size: 15px; }',
    '.row .ic { width: 28px; height: 28px; display: grid; place-items: center; color: var(--muted); flex: none; }',
    '.row .ic svg { width: 21px; height: 21px; }',
    '.row.act { color: var(--accent); } .row.act .ic { color: var(--accent); }',
    '.row.danger { color: var(--danger); } .row.danger .ic { color: var(--danger); }',
    '.row[disabled] { opacity: .45; cursor: default; }',
    '.row.info { min-height: 0; padding: 10px 14px; font-size: 13.5px; color: var(--muted); }',
    '.row.link { min-height: 44px; padding: 8px 14px; font-size: 13.5px; }',
    '.row .dotc { width: 14px; height: 14px; border-radius: 50%; background: var(--accent); flex: none; }',
    '.row .tick { color: var(--accent); width: 22px; height: 22px; } .row .tick svg { width: 22px; height: 22px; stroke-width: 2.6; }',
    // Every row, choice, and color takes the same 3 px ring from the keyboard.
    '.row:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; border-radius: 12px; }',
    '.chip:focus-visible, .swatch:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }',
    '.row.link .ic { width: 18px; height: 18px; } .row.link .ic svg { width: 16px; height: 16px; }',
    '.row .more { color: var(--muted); width: 18px; height: 18px; }',
    // A switch: an on/off row, 51 × 31.
    '.sw { flex: none; width: 51px; height: 31px; border-radius: 16px; background: var(--switch-off); box-shadow: inset 0 0 0 1.5px var(--ring); position: relative; transition: background .2s; }',
    '.sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.25); transition: transform .2s; }',
    '[aria-checked="true"] > .sw { background: var(--success); box-shadow: none; } [aria-checked="true"] > .sw::after { transform: translateX(20px); }',
    // Choices: a row of buttons (one of a few), number circles, color circles. 44 px each.
    '.chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 12px; }',
    '.chip { min-height: 44px; padding: 0 16px; border-radius: 22px; border: 1.5px solid var(--border); background: var(--bg); color: var(--text); font-size: 16px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }',
    '.chip[aria-checked="true"] { background: var(--accent); border-color: var(--accent); color: var(--on-accent); font-weight: 600; }',
    '.chip svg { width: 16px; height: 16px; stroke-width: 3; }',
    '.chip[disabled] { opacity: .45; cursor: default; }',
    '.num { width: 44px; height: 44px; padding: 0; justify-content: center; border-radius: 50%; font-variant-numeric: tabular-nums; }',
    '.swatch { width: 44px; height: 44px; border-radius: 50%; border: 0; padding: 5px; background: var(--swbg); cursor: pointer; box-shadow: inset 0 0 0 1px rgba(0,0,0,.15); }',
    '.swatch i { display: block; width: 100%; height: 100%; border-radius: 50%; background: var(--sw); }',
    '.swatch[aria-checked="true"] { box-shadow: 0 0 0 3px var(--row), 0 0 0 5.5px var(--text); }',
    '.rowlab { padding: 12px 14px 0; font-size: 17px; }',
    // A short window (the small window, a Chromebook, or 1408 × 860): a little less air, so more fits before it scrolls.
    '@media (max-height: 880px) { #rows { padding-bottom: 8px; } #rows .sec { margin-bottom: 12px; } #rows .sec.end { margin-top: 18px; } #rows .sec h2 { margin-top: 4px; } #rows .chips { padding-top: 10px; padding-bottom: 10px; } }',
    // The panel: a little wider, and rows a step bigger, to read and tap from across the room.
    '#back.big { --colw: 620px; } #back.big #rows .row:not(.info):not(.link) { min-height: 52px; font-size: 18px; } #back.big #rows .row .val { font-size: 16px; } #back.big #rows .chip { font-size: 17px; } #back.big #rows .sec h2 { font-size: 14px; }',
    // ---- The list under the name ⌄.
    '#pop { position: fixed; z-index: 6; min-width: 230px; overflow-y: auto; padding: 6px; border-radius: 14px; background: var(--surface); box-shadow: 0 14px 40px rgba(0,0,0,.28), 0 0 0 1px var(--border); transform-origin: top center; }',
    '#pop[hidden] { display: none; }',
    '#pop .row { min-height: 46px; border-radius: 9px; font-size: 16.5px; padding: 6px 10px; }',
    '#pop .row:hover:not([disabled]) { background: var(--surface-2); }',
    '#pop .row:focus-visible { outline-offset: -2px; border-radius: 9px; }',
    '#pop hr { border: 0; border-top: 1px solid var(--border); margin: 5px 6px; }',
    '#pop .row.set { font-weight: 600; color: var(--text); } #pop .row.set .ic { color: var(--text); }',
    // A heading over its group, and a number row's circles, as the board's window menu draws them (36 px).
    '#pop .grp { display: contents; }',
    '#pop .head { padding: 8px 10px 2px; font-size: 13px; font-weight: 600; color: var(--muted); letter-spacing: .02em; }',
    '#pop .mchoices { display: flex; flex-wrap: wrap; gap: 8px; padding: 6px 8px 8px; max-width: 300px; }',
    '#pop .mchoice { width: 36px; height: 36px; padding: 0; border: 0; border-radius: 50%; overflow: hidden; white-space: nowrap; background: var(--surface-2); box-shadow: inset 0 0 0 1px rgba(128,128,128,.35); color: var(--text); font-size: calc(16px * var(--fit, 1)); font-weight: 650; cursor: pointer; }',
    '#pop .mchoice[aria-checked="true"] { color: var(--accent); box-shadow: inset 0 0 0 1px rgba(0,0,0,.2), 0 0 0 2px var(--surface), 0 0 0 5px var(--accent); }',
    '#pop .mchoice:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; } #pop .mchoice[aria-checked="true"]:focus-visible { outline-offset: 7px; }',
    // A list too tall for the window: tighter rows, then tighter still.
    '#pop.compact .row { min-height: 38px; padding-top: 4px; padding-bottom: 4px; font-size: 15px; } #pop.compact hr { margin: 3px 6px; } #pop.compact .head { padding-top: 4px; } #pop.compact .mchoice { width: 32px; height: 32px; }',
    '#pop.tight { padding: 4px; } #pop.tight .row { min-height: 30px; padding-top: 2px; padding-bottom: 2px; font-size: 14px; } #pop.tight hr { margin: 2px 6px; } #pop.tight .head { padding: 2px 8px 0; font-size: 12px; } #pop.tight .mchoice { width: 26px; height: 26px; font-size: calc(13px * var(--fit, 1)); }',
    // Reset's question, a message, and the ring of a call for attention.
    '#ask { position: fixed; inset: 0; z-index: 8; display: grid; place-items: center; padding: max(16px, var(--sa-t)) max(16px, var(--sa-r)) max(16px, var(--sa-b)) max(16px, var(--sa-l)); background: rgba(0,0,0,.35); }',
    '#ask[hidden] { display: none; }',
    '#ask .card { width: min(340px, 100%); padding: 20px 18px 14px; border-radius: 16px; background: var(--surface); box-shadow: var(--shadow); text-align: center; }',
    '#ask b { display: block; font-size: 18px; margin-bottom: 6px; } #ask p { margin: 0 0 16px; color: var(--muted); }',
    '#ask .btns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }',
    '#ask button { height: 46px; border-radius: 12px; border: 0; background: var(--surface-2); color: var(--text); font-weight: 600; cursor: pointer; }',
    '#ask button.yes { background: var(--danger); color: #fff; }',
    '#ask button:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }',
    '#toast { position: fixed; left: var(--tst-l, 0px); right: var(--tst-r, 0px); bottom: var(--tst-b, 14px); margin-inline: auto; width: max-content; z-index: 9; display: flex; align-items: center; gap: 14px; transform: translateY(20px); max-width: var(--tst-w, calc(100vw - 32px)); padding: 10px 16px; border-radius: 12px; background: #111827; color: #fff; font-size: 15px; opacity: 0; transition: opacity .2s, transform .2s; pointer-events: none; }',
    '#toast.on { opacity: 1; transform: none; } #toast.on.act { padding-right: 6px; } #toast.on.act button { pointer-events: auto; }',
    '#toast button { height: 44px; padding: 0 14px; border: 0; border-radius: 10px; background: none; color: #93c5fd; font-weight: 700; cursor: pointer; } #toast button[hidden] { display: none; }',
    '#toast button:focus-visible { outline: 3px solid #93c5fd; outline-offset: -3px; }',
    '#ring { position: fixed; z-index: 4; left: var(--bx, 0px); top: calc(var(--st-top, 0px) + var(--by, 0px)); width: var(--bw, 100%); height: var(--bh, 100%); pointer-events: none; box-shadow: inset 0 0 0 0 var(--accent); }',
    '#ring.on { animation: ring 1.25s ease-in-out 4; }',
    '@keyframes ring { 50% { box-shadow: inset 0 0 0 6px var(--accent); } }',
    '@media (prefers-reduced-motion: reduce) { #bar, .lbl, .lbl svg, #tab .pill, .sw, .sw::after, #toast { transition: none; } #ring.on { animation: none; box-shadow: inset 0 0 0 6px var(--accent); } #bar.att, #tab.att .pill, #bar.att .lbl, #bar.att .lbl svg, #tab.att .pill svg { animation: none; } #bar.att, #tab.att .pill { background: var(--accent); color: var(--on-accent); } #bar.att .lbl svg, #tab.att .pill svg { color: var(--on-accent); } }'
  ].join('\n');

  var el = {};
  // The registry's icon, drawn white on the widget's color, as its Widget Picker tile.
  var appIcon = function (cls) { return '<span class="appicon ' + (cls || '') + '" style="background:' + esc(safeColor(W.color) || '#6b7280') + '">' + safeSVG(W.icon) + '</span>'; };
  var LABEL = '<span class="name"></span>' + svg('chevron');
  function build() {
    var st = document.createElement('style'); st.textContent = STYLE; document.head.appendChild(st);
    document.body.innerHTML =
      '<div id="probe"></div>' +
      '<div id="bar" hidden><div class="area"><button class="lbl" id="barbtn" type="button" aria-haspopup="menu" aria-expanded="false">' + LABEL + '</button></div></div>' +
      '<div id="tab" hidden><button class="lbl" id="tabbtn" type="button" aria-haspopup="menu" aria-expanded="false"><span class="pill">' + LABEL + '</span></button></div>' +
      '<div id="pop" role="menu" hidden></div>' +
      '<div id="stage">' +
        '<div class="face" id="front"><div id="away" hidden>' + appIcon() + '<span id="awaytext"></span><button id="awayback" type="button"></button></div></div>' +
        '<section class="face away" id="back" aria-labelledby="backname" aria-hidden="true" inert>' +
          '<header><button id="backbtn" type="button" hidden>' + svg('chevLeft') + '<span></span></button>' + appIcon() + '<h1 id="backname"></h1><button id="done" type="button"></button></header>' +
          '<div id="rows"></div>' +
        '</section>' +
      '</div>' +
      '<div id="ask" hidden role="alertdialog" aria-modal="true" aria-labelledby="askq" aria-describedby="askp"><div class="card"><b id="askq"></b><p id="askp"></p><div class="btns"><button class="no" type="button"></button><button class="yes" type="button"></button></div></div></div>' +
      '<div id="ring"></div><div id="toast" role="status"><span></span><button type="button" hidden></button></div>';
    ['probe', 'bar', 'barbtn', 'tab', 'tabbtn', 'stage', 'front', 'back', 'rows', 'done', 'backbtn', 'pop', 'ask', 'ring', 'toast', 'backname', 'away', 'awaytext', 'awayback'].forEach(function (k) { el[k] = document.getElementById(k); });
    [el.barbtn, el.tabbtn].forEach(function (b) {
      // Its list. With nothing up front, Settings at once, and a second tap turns it back, as Done does.
      b.addEventListener('click', function (e) {
        if (!direct()) { togglePop(b); return; }
        if (S.popOpen) closePop();
        flip(!S.flipped, e.detail === 0 ? 'key' : 'tap');
      });
      // A menu button: the arrow keys open its list too.
      b.addEventListener('keydown', function (e) { if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !S.popOpen && !direct()) { e.preventDefault(); openPop(b); } });
    });
    // Done: from the keyboard (a click with no detail), the keyboard goes to the name ⌄; a tap gives it to the widget.
    el.done.addEventListener('click', function (e) { flip(false, e.detail === 0 ? 'key' : 'tap'); });
    el.backbtn.addEventListener('click', function () { showPage('main'); });
    el.rows.addEventListener('click', onRow);
    el.rows.addEventListener('scroll', function () { moreBelow(); poke(); }, { passive: true });
    ['pointerdown', 'keydown', 'wheel'].forEach(function (k) { el.back.addEventListener(k, poke, { passive: true }); });
    el.toast.querySelector('button').addEventListener('click', function () { var run = S.toastAction; hideToast(); if (run) run(); });
    // The list: the arrow keys go round it, greyed rows skipped; Tab closes it; so does focus leaving it.
    el.pop.addEventListener('keydown', function (e) {
      var k = e.key, bs = Array.prototype.filter.call(el.pop.querySelectorAll('button'), function (b) { return !b.disabled; });
      if (k === 'Tab') { closePop(); return; }
      if (!/^(ArrowDown|ArrowUp|Home|End)$/.test(k) || !bs.length) return;
      e.preventDefault();
      var i = bs.indexOf(document.activeElement);
      var n = k === 'Home' ? 0 : k === 'End' ? bs.length - 1 : i < 0 ? (k === 'ArrowDown' ? 0 : bs.length - 1) : (i + (k === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
      bs[n].focus();
    });
    el.pop.addEventListener('focusout', function (e) { var to = e.relatedTarget; if (S.popOpen && to && !el.pop.contains(to) && to !== S.anchor) closePop(); });
    el.pop.addEventListener('click', onPop);
    window.addEventListener('resize', function () { if (S.flipped) moreBelow(); });
    if (IOS && window.ResizeObserver) new ResizeObserver(layout).observe(el.probe, { box: 'border-box' });   // (an iPad's status bar that comes or goes with no new size)
    el.awayback.addEventListener('click', function () { Pip.close(); });
    el.ask.querySelector('.no').addEventListener('click', function () { closeAsk(); });
    el.ask.querySelector('.yes').addEventListener('click', function () { closeAsk(); resetWindow(); });
    // Reset's question keeps the keyboard inside it.
    el.ask.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var bs = [el.ask.querySelector('.no'), el.ask.querySelector('.yes')], i = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(i + (e.shiftKey ? -1 : 1) + 2) % 2].focus();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') escape(); });
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', function (e) { if (S.popOpen && !el.pop.contains(e.target) && !(S.anchor && S.anchor.contains(e.target))) closePop(); }, true);
    // No browser menu on the app's own parts, as on the board, and none of the app's either.
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    words();
  }
  function words() {
    el.backname.textContent = S.page === 'language' ? ui('language') : S.page === 'theme' ? ui('theme') : ui('settings');
    el.backbtn.querySelector('span').textContent = ui('back');
    el.done.textContent = ui('done');
    el.ask.querySelector('.no').textContent = ui('cancel');
    el.ask.querySelector('.yes').textContent = ui('reset.yes');
    document.getElementById('askq').textContent = ui('reset.ask');
    document.getElementById('askp').textContent = ui('reset.what');
    el.awaytext.textContent = t('pip.away');
    el.awayback.textContent = t('pip.back');
    el.away.lang = LOCALES[S.lang] || 'en-US';
    renderTitle();
  }

  // ------------------------------------------------------------------ theme
  function applyTheme() {
    S.theme = themeNow();
    var p = paletteFor(S.theme);
    [document].concat(Pip.win ? [Pip.win.document] : []).forEach(function (d) {
      var root = d.documentElement;
      root.setAttribute('data-theme', S.theme);
      Object.keys(p).forEach(function (k) { if (k !== 'font' && k !== 'radius') root.style.setProperty('--' + k, p[k]); });
    });
    // (The SDK peeks at this, so the widget's first paint has the right colors.)
    window.__board21Host = { theme: S.theme, palette: p };
    if (Pip.win) Pip.win.__board21Host = window.__board21Host;
    paintBar();
  }
  function themeChanged() { applyTheme(); post('theme', { theme: S.theme, palette: paletteFor(S.theme) }); setTimeout(sampleEdges, 120); setTimeout(sampleEdges, 600); }
  // The bar's colors: the board's title bar tint, stronger while the window has focus.
  function paintBar() {
    var tn = tints(S.theme), ink = TITLE_INK[S.theme], root = document.documentElement.style;
    root.setProperty('--tb', S.focused ? tn.focus : tn.faint);
    root.setProperty('--tb-ink', ink[0]);
    root.setProperty('--tb-muted', ink[1]);
    root.setProperty('--tb-hover', S.theme === 'dark' ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.07)');
    root.setProperty('--tab-bg', rgba(tn.faint, 0.9));
    metaColor();
  }

  // ------------------------------------------------------------------ where the name ⌄ goes, the safe area, the layout
  // 'bar' (our title bar), 'tab', or 'strip'.
  function where() {
    if (DM.full.matches || document.fullscreenElement) return CHOICE;
    var o = navigator.windowControlsOverlay;
    if (o && o.visible) { var r = titlebarArea(); if (r && r.h > 0) return 'bar'; }
    if (o && (DM.standalone.matches || DM.wco.matches)) return 'tab';   // (our title bar switched off: never a second bar)
    return CHOICE;
  }
  function titlebarArea() {
    try { var r = navigator.windowControlsOverlay.getTitlebarAreaRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; } catch (e) { return null; }
  }
  // A Home Screen app on an iPad or iPhone keeps clear of the screen's top and bottom (STYLE, .edges), by the board's own
  // check (board.js Edge). .below: iOS already starts the page below its status bar, as it's as wide as the screen and
  // shorter by a status bar. Shorter still, it's an iPadOS window. An iPhone's screen.width and height don't turn with it.
  var IOS = navigator.standalone === true && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  function edges() {
    if (!IOS) return;
    var w = window.innerWidth, h = window.innerHeight, long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height), gap = (w > h ? short : long) - h, root = document.documentElement.classList;
    root.add('edges');
    root.toggle('below', w >= (w > h ? long : short) - 1 && gap >= 20 && gap <= 70);
  }
  function insets() {
    edges();
    var cs = getComputedStyle(el.probe), px = function (v) { return Math.max(0, Math.round(parseFloat(v) || 0)); };
    return { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };
  }
  // The window, in px: the safe area, the bar or strip, and the box the widget gets.
  function geometry() {
    var vw = window.innerWidth, vh = window.innerHeight, sa = insets(), ui2 = where();
    // The tab and the strip grow on a big screen, as the board's Size does (1.5 on a 1920 × 1080 panel). Our title bar never does.
    var k = Math.min(vw / 1280, vh / 720); k = k >= 1.15 ? Math.min(k, 3) : 1;
    var top = 0, tb = null;
    if (ui2 === 'bar') { tb = titlebarArea(); top = tb.y + tb.h; k = 1; }
    else if (ui2 === 'strip') top = sa.t + Math.round(STRIP_H * k);
    var y = top || sa.t;   // (below a bar or the strip, the bar already took the top inset)
    var box = { x: sa.l, y: y, w: Math.max(0, vw - sa.l - sa.r), h: Math.max(0, vh - y - sa.b) };
    return { vw: vw, vh: vh, sa: sa, ui: ui2, k: k, top: top, tb: tb, box: box };
  }
  // The button that opens the list, where there is one.
  function label() { var g = S.geo; return !g ? null : g.ui === 'tab' ? (el.tab.hidden ? null : el.tabbtn) : el.barbtn; }

  // The widget in its box, as the board's Size lays a window out: in a big box (1.15 × 1280 × 720 or more) at 1280 ×
  // 720's share of it, drawn bigger by up (at most 3). A box smaller than the widget's minimum draws it smaller, so it
  // still fills the box. A shape lock is kept, centered, with the widget's own color around it.
  var lay = { w: 0, h: 0, s: 1, up: 1 };
  function layout() {
    var root = document.documentElement.style, px = function (v) { return Math.round(v * 100) / 100 + 'px'; };
    var g = S.geo = geometry();
    el.bar.hidden = g.ui === 'tab';
    el.bar.classList.toggle('wco', g.ui === 'bar'); el.bar.classList.toggle('strip', g.ui === 'strip');   // (keeping att, a call for attention)
    el.tab.hidden = g.ui !== 'tab' || S.flipped || S.busy;
    root.setProperty('--k', String(g.k));
    root.setProperty('--bar-h', px(g.top));
    root.setProperty('--st-top', px(g.top));
    if (g.tb) { root.setProperty('--tb-x', px(g.tb.x)); root.setProperty('--tb-y', px(g.tb.y)); root.setProperty('--tb-w', px(g.tb.w)); root.setProperty('--tb-h', px(g.tb.h)); }
    root.setProperty('--lbl-h', px(g.ui === 'bar' ? Math.max(22, Math.min(32, g.tb.h - 4)) : STRIP_H * g.k));
    if (S.popOpen && label() !== S.anchor) closePop();
    var box = Pip.win ? { x: 0, y: 0, w: Pip.win.innerWidth, h: Pip.win.innerHeight } : g.box;
    var up = Math.min(box.w / 1280, box.h / 720);
    up = up >= 1.15 ? Math.min(up, 3) : 1;
    root.setProperty('--up', String(Pip.win ? 1 : up));
    // The box (the ring and the mini window's note sit on it), and the back's, the message's, and the list's room.
    var u = Pip.win ? 1 : up;
    el.back.classList.toggle('big', u > 1);
    fitBack();
    root.setProperty('--bx', px(g.box.x)); root.setProperty('--by', px(g.box.y - g.top)); root.setProperty('--bw', px(g.box.w)); root.setProperty('--bh', px(g.box.h));
    root.setProperty('--bp-t', px((g.top ? 0 : g.sa.t) / u)); root.setProperty('--bp-r', px(g.sa.r / u)); root.setProperty('--bp-b', px(g.sa.b / u)); root.setProperty('--bp-l', px(g.sa.l / u));
    root.setProperty('--tst-b', px((14 + g.sa.b) / u)); root.setProperty('--tst-l', px(g.sa.l / u)); root.setProperty('--tst-r', px(g.sa.r / u));
    root.setProperty('--tst-w', px(Math.max(0, g.box.w - 32) / u));
    if (frame) {
      var cw = box.w / up, ch = box.h / up;
      var minW = S.rt.minW || (W.window && W.window.minWidth) || 0, minH = S.rt.minH || (W.window && W.window.minHeight) || 0;
      var s0 = Math.min(1, minW ? cw / minW : 1, minH ? ch / minH : 1) || 1;
      var w = cw / s0, h = ch / s0;
      var ratio = S.rt.ratio || (W.window && W.window.aspectRatio);
      if (ratio > 0) { if (w / h > ratio) w = h * ratio; else h = w / ratio; }
      var s = s0 * up;
      lay = { w: Math.round(w * 100) / 100, h: Math.round(h * 100) / 100, s: s, up: up };
      var oy = Pip.win ? 0 : box.y - g.top;   // (the stage starts below the bar or strip)
      lay.x = box.x + (box.w - w * s) / 2; lay.y = oy + (box.h - h * s) / 2;
      frame.style.width = px(lay.w); frame.style.height = px(lay.h);
      frame.style.transform = 'translate(' + px(lay.x) + ',' + px(lay.y) + ')' + (Math.abs(s - 1) > 1e-6 ? ' scale(' + s + ')' : '');
      notifyInfo();
    }
    placePop();
    paintEdges();
  }
  // The widget's own background at its top and bottom edges: the background of the biggest thing there (its page, or a
  // scene that fills it, such as Weather's sky, whose top and bottom colors are kept). A bar or a card is not a
  // background. Read again every second, as a widget may change it (night, a timer that has finished).
  function edgeOf(doc, x, y, fw, fh) {
    var win = doc.defaultView, e = doc.elementFromPoint(x, y);
    while (e && e.nodeType === 1) {
      var r = e.getBoundingClientRect();
      if (r.width >= fw * 0.9 && r.height >= fh * 0.5) {
        var cs = win.getComputedStyle(e), img = cs.backgroundImage;
        if (/^linear-gradient/.test(img || '')) {
          var cols = img.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi) || [];
          var good = cols.map(parseColor).filter(function (p) { return p && p[3] > 0.5; });
          if (good.length) return { top: hexOf(good[0]), bottom: hexOf(good[good.length - 1]) };
        }
        var bg = parseColor(cs.backgroundColor);
        if (bg && bg[3] > 0.5) return { top: hexOf(bg), bottom: hexOf(bg) };
      }
      e = e.parentElement;
    }
    return null;
  }
  function sampleEdges() {
    var c = null;
    try {
      var d = frame && !Pip.win && frame.contentDocument;
      if (d && d.body) {
        var fw = d.documentElement.clientWidth, fh = d.documentElement.clientHeight;
        var tp = edgeOf(d, fw / 2, 1, fw, fh), bt = edgeOf(d, fw / 2, fh - 1, fw, fh);
        if (tp || bt) c = { top: (tp || bt).top, bottom: (bt || tp).bottom };
      }
    } catch (e) { c = null; }
    if (sameJSON(c, S.edges)) return;
    S.edges = c;
    paintEdges();
  }
  function paintEdges() {
    var g = S.geo, root = document.documentElement.style, bg = paletteFor(S.theme).bg;
    var top = (S.edges && S.edges.top) || bg, bot = (S.edges && S.edges.bottom) || top;
    var y0 = g ? g.box.y - g.top : 0, y1 = g ? y0 + g.box.h : 0;
    root.setProperty('--edge-top', top);
    root.setProperty('--edge', top === bot || !g ? top : 'linear-gradient(180deg, ' + top + ' 0px, ' + top + ' ' + y0 + 'px, ' + bot + ' ' + y1 + 'px, ' + bot + ' 100%)');
    metaColor();
  }
  // theme-color: the bar's color under our title bar or the strip; otherwise the widget's top edge, or the back's while
  // Settings shows. (On an iPad or a phone, the status bar may take it.)
  function metaColor() {
    var g = S.geo, tn = tints(S.theme), c;
    if (g && g.ui !== 'tab') c = S.focused ? tn.focus : tn.faint;
    else if (S.flipped) c = S.theme === 'dark' ? '#121212' : '#f2f2f7';
    else c = (S.edges && S.edges.top) || paletteFor(S.theme).bg;
    Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { if (m.content !== c) m.content = c; });
  }

  // ------------------------------------------------------------------ the frame
  var frame = null;
  function dropFrame() { if (frame) { frame.remove(); frame = null; } S.connected = false; }
  function makeFrame() {
    dropFrame();
    S.menu = []; S.menuIn = false; S.status = ''; S.rt = {}; S.lastInfo = '';
    var f = document.createElement('iframe');
    f.id = 'frame';
    f.title = NAME;
    f.setAttribute('sandbox', SANDBOX);
    f.setAttribute('allow', ['fullscreen', 'clipboard-read', 'clipboard-write', 'autoplay'].concat(Array.isArray(W.permissions) ? W.permissions : []).join('; '));
    // Tells the SDK it's in a 21Board window, and its language, before any of its code runs, as the board does.
    f.name = 'b21-board:app-' + ID + '-' + S.n + (S.lang === 'en' ? '' : ';' + S.lang);
    (Pip.win ? Pip.win.document.body : el.front).appendChild(f);
    frame = f;
    layout();
    f.src = BASE + W.entry;
    renderTitle();
    if (S.flipped || S.busy) renderBack();
  }
  // A message to the widget. It must come from the frame's own parent (the SDK checks), which is the mini window while
  // the widget is in it: then it goes through a function made in that window.
  var relay = null;
  function post(type, payload) {
    if (!frame || (!S.connected && type !== 'init')) return;
    var m = Object.assign({ b21: PROTOCOL, type: type }, payload || {});
    try { if (relay) relay(frame, m, ORIGIN); else frame.contentWindow.postMessage(m, ORIGIN); } catch (e) { /* gone */ }
  }
  function ack(reqId, ok, result, error) { if (reqId != null) post('ack', { reqId: reqId, ok: ok, result: result === undefined ? null : result, error: error || null }); }
  // An app takes nothing from its widget's window: every corner is 0.
  var NO_CORNERS = { left: 0, right: 0, height: 0, top: { left: 0, right: 0, height: 0 } };
  // How far the name tab reaches down into the widget, in the widget's px: 0 with the bar or the strip, and in a mini window.
  function tabReach() {
    var g = S.geo;
    if (!g || g.ui !== 'tab' || Pip.win || !(lay.s > 0)) return 0;
    var gap = (g.box.h - lay.h * lay.s) / 2;   // (a shape lock centers the widget, below the tab's top)
    return Math.max(0, Math.round((STRIP_H * g.k - gap) / lay.s * 100) / 100);
  }
  function info() {
    var focused = Pip.win ? Pip.win.document.hasFocus() : S.focused;
    return { width: Math.round(lay.w), height: Math.round(lay.h), x: 0, y: 0, maximized: true, focused: focused, zoom: Math.round(lay.s * 100) / 100, corners: NO_CORNERS, tab: tabReach() };
  }
  function notifyInfo() {
    if (!S.connected) return;
    var i = info(), sig = JSON.stringify(i);
    if (sig === S.lastInfo) return;
    S.lastInfo = sig;
    post('window', { info: i });
  }
  // The name only: in the bar, the tab, the strip, and the window's title. The widget's status is the button's
  // description, for screen readers.
  function renderTitle() {
    document.title = NAME;
    if (Pip.win) Pip.win.document.title = NAME;
    if (!el.barbtn) return;
    [el.barbtn, el.tabbtn].forEach(function (b) {
      b.querySelector('.name').textContent = NAME;
      if (S.status) b.setAttribute('aria-description', S.status); else b.removeAttribute('aria-description');
    });
    labelSay();
  }
  // What the name ⌄ does, for its tooltip and screen readers: the window menu, or with nothing up front "21Timer
  // Settings", no list, and expanded while Settings shows.
  function labelSay() {
    if (!el.barbtn) return;
    var d = direct();
    [el.barbtn, el.tabbtn].forEach(function (b) {
      b.title = d ? ui('settings') : ui('menu');
      if (d) { b.setAttribute('aria-label', ui('settings.app')); b.removeAttribute('aria-haspopup'); b.setAttribute('aria-expanded', String(S.flipped)); }
      else { b.removeAttribute('aria-label'); b.setAttribute('aria-haspopup', 'menu'); if (!S.popOpen) b.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ------------------------------------------------------------------ the SDK's messages
  function onMessage(e) {
    if (!frame || e.source !== frame.contentWindow || e.origin !== location.origin) return;
    var m = e.data;
    if (!m || m.b21 !== PROTOCOL || typeof m.type !== 'string') return;
    switch (m.type) {
      case 'hello':
        S.connected = true; S.lastInfo = '';
        // F10 and the menu key reach the name ⌄ from inside the widget too.
        try { frame.contentWindow.addEventListener('keydown', onKey, true); } catch (err) { /* (another origin) */ }
        post('init', { context: {
          sdkProtocol: PROTOCOL, boardVersion: APP_VERSION, widgetId: W.id, widgetName: W.name, widgetVersion: W.version, instance: 2000 + S.n,
          data: clone(S.data), config: clone(S.conf), pin: null, theme: S.theme, palette: paletteFor(S.theme), window: info(),
          language: S.lang, uiLanguage: 'en', uiLocale: 'en-US', locale: LANGS.length > 1 ? LOCALES[S.lang] : (navigator.language || 'en-US'),
          devMode: false, host: 'app', kiosk: false, locked: false, timers: []
        } });
        S.lastInfo = JSON.stringify(info());
        setTimeout(sampleEdges, 300); setTimeout(sampleEdges, 1500);
        break;
      case 'activate': touched(); if (S.popOpen) closePop(); break;
      case 'key': touched(); if (m.key === 'Escape') escape(); break;
      case 'save': saveKind('data', m.data, m.reqId); break;
      case 'saveConfig': saveKind('conf', m.config, m.reqId); break;
      case 'getInfo': ack(m.reqId, true, info()); break;
      case 'window': windowOp(String(m.op), Array.isArray(m.args) ? m.args : []); break;
      case 'menu':
        S.menu = cleanMenu(m.items); S.menuIn = true;
        labelSay();
        if (S.flipped || S.busy) renderBack();
        if (S.popOpen) { if (direct()) closePop(true); else renderPop(); }
        break;
      case 'toast': toast(String(m.text || '').slice(0, 200)); break;
      // 'paste' and 'drop': there's no board here to open a picture or a video in.
    }
  }
  window.addEventListener('message', onMessage);

  // Saving: under the window's key, then the ack. A write that fails acks "Not saved yet", says so, and tries again every
  // 5 seconds with the latest value, as the board's Writer does. An unchanged value is acked with no write, but only
  // while no retry of that key waits.
  var retrying = {}, writes = 0;
  function write(kind) {
    var key = K[kind](), v = S[kind];
    writes++;
    return (v === null ? Store.del(key) : Store.put(key, v)).then(function () { writes--; }, function (e) { writes--; throw e; });
  }
  function saveKind(kind, value, reqId) {
    var v;
    try { v = clone(value); } catch (err) { ack(reqId, false, null, 'Value is not JSON-serializable'); return; }
    if (sameJSON(S[kind], v) && !retrying[kind]) { ack(reqId, true); return; }
    S[kind] = v;
    if (retrying[kind]) { ack(reqId, false, null, 'Not saved yet'); return; }   // (the retry takes the latest value)
    write(kind).then(function () { ack(reqId, true); }, function () {
      ack(reqId, false, null, 'Not saved yet');
      if (!failing()) toast(ui('notSaved'));
      retry(kind);
    });
  }
  function retry(kind) {
    if (retrying[kind]) return;
    retrying[kind] = setTimeout(function again() {
      write(kind).then(function () { retrying[kind] = 0; }, function () { retrying[kind] = setTimeout(again, 5000); });
    }, 5000);
  }
  var failing = function () { return !!(retrying.data || retrying.conf); };
  // The window's work isn't stored: storage is blocked, so it's kept in memory, or a write is failing. (The board
  // asks the same with SaveNote.state().)
  var unsaved = function () { return !!Store.mem || failing(); };
  // The database came back after it closed: the window's work goes in it again, as the board writes back what it holds.
  function restore() {
    if (!S.loaded) return;   // (nothing read yet: the start reads it from the new database)
    ['data', 'conf'].forEach(function (k) { if (!retrying[k]) write(k).catch(function () { retry(k); }); });
    saveApp();
  }
  var stopRetries = function () { ['data', 'conf'].forEach(function (k) { clearTimeout(retrying[k]); retrying[k] = 0; }); };
  // Until the writes have settled, or ms pass.
  function settled(ms) {
    return new Promise(function (res) { var t0 = Date.now(); (function look() { if (!writes || Date.now() - t0 >= ms) res(); else setTimeout(look, 50); })(); });
  }

  function windowOp(op, a) {
    var pos = function (v) { return typeof v === 'number' && v > 0 && isFinite(v) ? v : null; };
    switch (op) {
      case 'setTitle': S.status = String(a[0] == null ? '' : a[0]).slice(0, 80); renderTitle(); break;
      case 'attention': attention(); break;
      case 'setMinSize': S.rt.minW = pos(a[0]) || undefined; S.rt.minH = pos(a[1]) || undefined; layout(); break;
      case 'setAspectRatio': S.rt.ratio = pos(a[0]) || undefined; layout(); break;
      // (setSize, setMaxSize, setResizable, setDragFromContent, maximize, restore: the teacher owns an app's window.)
      case 'focus': try { window.focus(); } catch (e) { /* ignore */ } break;
      case 'close': try { window.close(); } catch (e) { /* ignore */ } break;
    }
  }

  // A call for attention: Settings turns back first, so the class sees the widget. Then the bar, the tab, or the strip
  // flashes the accent 5 times in 5 seconds and a ring pulses inside the widget's box, as on the board. Behind other
  // windows, a dot on the app's icon until the window is used again.
  function attention() {
    var front = function () { return S.flipped ? flip(false, 'tap') : null; };
    var flash = function () {
      [el.ring, el.bar, el.tab].forEach(function (x) { x.classList.remove('on', 'att'); });
      void el.ring.offsetWidth;
      el.ring.classList.add('on'); el.bar.classList.add('att'); el.tab.classList.add('att');
      clearTimeout(S.ringT); S.ringT = setTimeout(function () { el.ring.classList.remove('on'); el.bar.classList.remove('att'); el.tab.classList.remove('att'); }, 5200);
    };
    // (A turn under way ends first, either way.)
    (S.busy && S.turn ? S.turn.then(front, front) : Promise.resolve().then(front)).then(flash, flash);
    if (!S.focused && navigator.setAppBadge) navigator.setAppBadge().catch(function () {});
  }
  // Focus: the bar takes the stronger tint while the window has it. (Focus in the widget's frame counts.)
  function focusSoon() {
    setTimeout(function () {
      var f = document.hasFocus();
      if (f === S.focused) return;
      S.focused = f; paintBar();
      if (f && navigator.clearAppBadge) navigator.clearAppBadge().catch(function () {});
      if (S.connected) { post(f ? 'focus' : 'blur'); notifyInfo(); }
    }, 0);
  }
  window.addEventListener('focus', focusSoon);
  window.addEventListener('blur', focusSoon);
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', function () { setTimeout(layout, 60); });
  document.addEventListener('fullscreenchange', layout);
  Object.keys(DM).forEach(function (k) { var q = DM[k]; if (q.addEventListener) q.addEventListener('change', layout); else if (q.addListener) q.addListener(layout); });
  if (navigator.windowControlsOverlay && navigator.windowControlsOverlay.addEventListener) navigator.windowControlsOverlay.addEventListener('geometrychange', function () { layout(); });
  // The page is going (a reload, an update, or the window closing): the mini window goes with it, so an old widget
  // never runs on beside a new one.
  window.addEventListener('pagehide', function (e) {
    post('beforeclose');
    var pw = Pip.win;
    if (pw && !e.persisted) { Pip.win = null; relay = null; try { pw.close(); } catch (err) { /* gone */ } }
  });

  // F10 (no modifier) or the menu key puts the keyboard on the name ⌄ (on Done while Settings shows with the tab
  // stepped aside), and opens nothing.
  function onKey(e) {
    var f10 = e.key === 'F10' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey;
    if (!f10 && e.key !== 'ContextMenu') return;
    var b = label() || (S.flipped ? el.done : null);
    if (!b || !el.ask.hidden) return;
    e.preventDefault(); e.stopPropagation();
    if (S.popOpen) closePop();
    b.focus();
  }

  // ------------------------------------------------------------------ the widget's rows: the first menu and Settings
  // The menu, read as the back shows it. A section runs from a heading or a line to the next. In each:
  //   choices, swatches    a setting: number or color circles
  //   checked rows         a setting. Two or more in a row whose ids share a start (sound:beep, sound:chime), with
  //                        exactly one checked, are one row of choices. Any other checked row is a switch, and so is
  //                        any whose id starts with one of the registry's switches (Weather's Show).
  //   a submenu            a setting: its rows as choices under its label
  //   a plain row          an action. Greyed, with no icon and more than 24 letters, it's a note (a credit): small
  //                        text on the back. In a section of notes, it's a link with them.
  // The protocol has no word for "one of these": the rule guesses it from the ids. A start once seen with more or fewer
  // than one checked stays switches (peek: only look, so the name ⌄ can ask without deciding that). A row that app.first
  // names goes in the first menu, under its section's heading: an action, link, note, switch, or number row, or a run of
  // choices (by any of its ids, or the start they share), or a checked row alone by its start (Carrots' recent:volcano,
  // while there's only one). Every other row goes on the back, and colors and submenus always do. line: a line comes
  // before the section.
  var prefixOf = function (id) { var m = /^(.+)[:-][^:-]+$/.exec(id || ''); return m ? m[1] : ''; };
  var isSwitch = function (id) { return SWITCHES.some(function (s) { return String(id || '').indexOf(s) === 0; }); };
  var notRadio = {};
  function sections(peek) {
    var out = [], cur = null, line = false;
    var start = function (lab, ln) { cur = { heading: lab || '', line: !!ln, items: [] }; out.push(cur); };
    start('');
    S.menu.forEach(function (i) {
      if (i.separator) { start('', true); return; }
      if (i.heading) { if (cur.items.length || cur.heading) start(i.label); else cur.heading = i.label; return; }
      cur.items.push(i);
    });
    out.forEach(function (sec) {
      var rows = [], k = 0, items = sec.items;
      while (k < items.length) {
        var i = items[k];
        if (i.swatches) { rows.push({ kind: 'swatches', item: i }); k++; continue; }
        if (i.choices) { rows.push({ kind: 'choices', item: i }); k++; continue; }
        if (i.sub) { rows.push({ kind: 'sub', item: i }); k++; continue; }
        if (i.checked === undefined) {
          var note = i.disabled && !i.icon && Array.from(i.label).length > 24;
          rows.push({ kind: note ? 'info' : 'action', item: i }); k++; continue;
        }
        if (isSwitch(i.id)) { rows.push({ kind: 'toggle', item: i }); k++; continue; }
        var p = prefixOf(i.id), run = [i];
        while (p && k + run.length < items.length) {
          var nx = items[k + run.length];
          if (nx.checked === undefined || nx.swatches || nx.choices || nx.sub || isSwitch(nx.id) || prefixOf(nx.id) !== p) break;
          run.push(nx);
        }
        var on = run.filter(function (x) { return x.checked; }).length;
        if (run.length >= 2 && on !== 1 && !peek) notRadio[p] = true;
        if (run.length >= 2 && on === 1 && !notRadio[p]) { rows.push({ kind: 'radio', items: run, label: sec.heading }); k += run.length; continue; }
        rows.push({ kind: 'toggle', item: i }); k++;
      }
      if (rows.some(function (r) { return r.kind === 'info'; })) rows.forEach(function (r) { if (r.kind === 'action') r.kind = 'link'; });
      sec.rows = rows;
    });
    // (An empty section's line goes to the next one.)
    return out.filter(function (s) { s.line = s.line || line; line = !s.rows.length && s.line; return s.rows.length; });
  }
  var inFirst = function (id) { return FIRST.indexOf(id) >= 0; };
  var upFront = function (r) {
    if (r.kind === 'radio') return inFirst(prefixOf(r.items[0].id)) || r.items.some(function (x) { return inFirst(x.id); });
    return /^(action|link|info|toggle|choices)$/.test(r.kind) && (inFirst(r.item.id) || (r.kind === 'toggle' && inFirst(r.item.id.split(':')[0])));
  };
  // The first menu's own sections, each with only its first rows, in the widget's order, and a line before one where the
  // widget has a line between them. A row the widget isn't showing now isn't there.
  function firstGroups(peek) {
    var out = [], gap = false;
    sections(peek).forEach(function (sec) {
      var rows = sec.rows.filter(upFront);
      gap = gap || sec.line;
      if (!rows.length) return;
      out.push({ heading: sec.heading, line: gap && out.length > 0, rows: rows });
      gap = false;
    });
    return out;
  }
  var pipRow = function () { return PIP && Pip.ok(); };
  // Nothing up front (an app with no first rows, and no mini window): the name ⌄ turns the window over to Settings at
  // once, so there's never a list of one row. An app with first rows keeps its list until its widget's menu says otherwise.
  var direct = function () { return !pipRow() && (!FIRST.length || S.menuIn) && !firstGroups(true).length; };
  // The app's own rows at the foot of Settings: Install while Chrome offers it, and Update while a new version waits.
  // Then, last and on its own after a gap, Reset… in red.
  var appRow = function (id, label2, icon, cls) { return '<button class="row act' + (cls || '') + '" type="button" data-id="' + id + '"><span class="ic">' + svg(icon) + '</span><span class="lab">' + esc(label2) + '</span></button>'; };
  function appRowsHTML() {
    var rows = (S.installEvent && !installed() ? appRow('app:install', ui('install'), 'install') : '') + (S.update ? appRow('app:update', ui('update'), 'update') : '');
    return rows ? '<div class="sec"><div class="box">' + rows + '</div></div>' : '';
  }
  var resetHTML = function () { return '<div class="sec end"><div class="box">' + appRow('app:reset', ui('reset'), 'reset', ' danger') + '</div></div>'; };
  var installed = function () { return S.installed || DM.standalone.matches || DM.wco.matches || navigator.standalone === true; };
  // Language and Theme, each a row that opens its own page. (One more tap keeps a stray tap from changing the language.)
  function windowRowsHTML() {
    var more = '<span class="more">' + svg('chevRight') + '</span>', rows = '';
    if (LANGS.length > 1) rows += '<button class="row" type="button" data-id="app:page:language"><span class="lab">' + esc(ui('language')) + '</span><span class="val" lang="' + esc(LOCALES[S.lang] || 'en-US') + '">' + esc(NAMES[S.lang]) + '</span>' + more + '</button>';
    rows += '<button class="row" type="button" data-id="app:page:theme"><span class="lab">' + esc(ui('theme')) + '</span><span class="val">' + esc(ui('theme.' + S.look)) + '</span><span class="dotc" aria-hidden="true"></span>' + more + '</button>';
    return '<div class="sec"><div class="box">' + rows + '</div></div>';
  }
  function languagePageHTML() {
    return '<div class="sec"><div class="box" role="radiogroup" aria-label="' + esc(ui('language')) + '">' + LANGS.map(function (c) {
      return '<button class="row" type="button" role="radio" lang="' + esc(LOCALES[c] || c) + '" data-id="app:lang:' + esc(c) + '" aria-checked="' + (c === S.lang) + '"><span class="lab">' + esc(NAMES[c] || c) + '</span>' + (c === S.lang ? '<span class="tick">' + svg('check') + '</span>' : '') + '</button>';
    }).join('') + '</div></div>';
  }
  function themePageHTML() {
    return '<div class="sec"><div class="box"><div class="chips" role="radiogroup" aria-label="' + esc(ui('theme')) + '">' +
      ['auto', 'light', 'dark'].map(function (k) { return '<button class="chip" type="button" role="radio" data-id="app:look:' + k + '" aria-checked="' + (S.look === k) + '">' + (S.look === k ? svg('check') : '') + esc(ui('theme.' + k)) + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="sec"><h2>' + esc(ui('color')) + '</h2><div class="box"><div class="chips" role="radiogroup" aria-label="' + esc(ui('color')) + '">' +
      Object.keys(ACCENTS).map(function (k) { var c = ACCENTS[k][S.theme === 'dark' ? 1 : 0]; return '<button class="swatch" type="button" role="radio" data-id="app:accent:' + k + '" aria-checked="' + (S.accent === k) + '" aria-label="' + esc(ui('color.' + k)) + '" title="' + esc(ui('color.' + k)) + '" style="--sw:' + c + ';--swbg:transparent"><i></i></button>'; }).join('') +
      '</div></div></div>';
  }
  function showPage(p) {
    S.page = p;
    words();
    renderBack();
    el.rows.scrollTop = 0;
    var f = p === 'main' ? null : el.rows.querySelector('[aria-checked="true"]');
    (f || (p === 'main' ? el.done : el.backbtn)).focus({ preventScroll: true });
  }

  // ---- The back: every row the first menu doesn't show, then Language and Theme, Install and Update, and Reset… last.
  // The keyboard stays on its row. If that row went (Install, once used), on the row now in its place.
  function renderBack() {
    var html = '', foot = '';
    var live = function () { return Array.prototype.filter.call(el.rows.querySelectorAll('button'), function (b) { return !b.disabled; }); };
    var cur = document.activeElement && el.rows.contains(document.activeElement) ? document.activeElement : null;
    var focusId = cur && cur.dataset ? cur.dataset.id : null, at = cur ? live().indexOf(cur) : -1;
    var sub = S.page !== 'main';
    el.backbtn.hidden = !sub;
    el.back.querySelector('header .appicon').hidden = sub;
    if (S.page === 'language') html = languagePageHTML();
    else if (S.page === 'theme') html = themePageHTML();
    else {
      sections().forEach(function (sec) {
        var rows = sec.rows.filter(function (r) { return !upFront(r); });
        if (!rows.length) return;
        rows.forEach(function (r) { r.under = sec.heading; });
        var many = rows.length >= 4 && rows.every(function (r) { return r.kind === 'toggle'; });
        html += '<div class="sec">' + (sec.heading ? '<h2>' + esc(sec.heading) + '</h2>' : '') + '<div class="box' + (many ? ' many' : '') + '">' + rows.map(rowHTML).join('') + '</div></div>';
      });
      html += windowRowsHTML() + appRowsHTML();
      foot = resetHTML();
    }
    el.rows.innerHTML = '<div class="cols">' + html + foot + '</div>';
    fitBack();
    moreBelow();
    if (cur) { var bs = live(), b = (focusId && el.rows.querySelector('[data-id="' + CSS.escape(focusId) + '"]:not([disabled])')) || bs[Math.min(Math.max(at, 0), bs.length - 1)]; if (b) b.focus({ preventScroll: true }); }
  }
  // Settings' one column: centered where the window is wider, with a scroll bar's room on both sides, so it never shifts
  // as one comes and goes; else the window's width. The header takes the same sides, so Done's right edge is the rows'
  // right edge. (A scroll bar drawn over the rows, as on an iPad, takes no room.)
  function fitBack() {
    var b = el.back, r = el.rows, root = document.documentElement.style;
    var mid = r.offsetWidth >= (parseFloat(getComputedStyle(b).getPropertyValue('--colw')) || 600) + 32;
    b.classList.toggle('mid', mid);
    var g = r.offsetWidth - r.clientWidth, gl = mid ? g / 2 : 0;
    root.setProperty('--gut-l', gl + 'px'); root.setProperty('--gut-r', (g - gl) + 'px');
  }
  // A fade at the foot while there's more to scroll to.
  function moreBelow() { var r = el.rows; r.classList.toggle('more', r.scrollTop + r.clientHeight < r.scrollHeight - 4); }
  function rowHTML(r) {
    var i = r.item;
    if (r.kind === 'toggle') {
      return '<button class="row" type="button" role="switch" data-id="' + esc(i.id) + '" aria-checked="' + !!i.checked + '"' + (i.disabled ? ' disabled' : '') + '>' +
        (i.icon ? '<span class="ic">' + i.icon + '</span>' : '') + '<span class="lab">' + esc(i.label) + '</span><span class="sw" aria-hidden="true"></span></button>';
    }
    if (r.kind === 'radio') {
      return '<div class="chips" role="radiogroup"' + (r.label ? ' aria-label="' + esc(r.label) + '"' : '') + '>' + r.items.map(function (x) {
        return '<button class="chip" type="button" role="radio" data-id="' + esc(x.id) + '" aria-checked="' + !!x.checked + '"' + (x.disabled ? ' disabled' : '') + '>' + (x.checked ? svg('check') : '') + esc(x.label) + '</button>';
      }).join('') + '</div>';
    }
    if (r.kind === 'choices') {
      return (i.label === r.under ? '' : '<div class="rowlab" aria-hidden="true">' + esc(i.label) + '</div>') + '<div class="chips" role="radiogroup" aria-label="' + esc(i.label) + '">' + i.choices.map(function (c) {
        return '<button class="chip num" type="button" role="radio" data-id="' + esc(c.id) + '" aria-checked="' + c.checked + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>';
    }
    if (r.kind === 'swatches') {
      return (i.label === r.under ? '' : '<div class="rowlab" aria-hidden="true">' + esc(i.label) + '</div>') + '<div class="chips" role="radiogroup" aria-label="' + esc(i.label) + '">' + i.swatches.map(function (s) {
        return '<button class="swatch" type="button" role="radio" data-id="' + esc(s.id) + '" aria-checked="' + s.checked + '" aria-label="' + esc(s.label) + '" title="' + esc(s.label) + '" style="--sw:' + s.color + ';--swbg:' + (s.background || 'transparent') + '"><i></i></button>';
      }).join('') + '</div>';
    }
    // A submenu: its checked rows as choices, and any other row as an action after them. The checked chip shows its
    // value, so the label is the row's name alone. A heading in it starts another group of choices, under the heading's
    // words, as the Timer's Rings for under its sounds.
    if (r.kind === 'sub') {
      var groups = [{ label: i.label, rows: [] }];
      i.sub.forEach(function (x) {
        if (x.heading) groups.push({ label: x.label, rows: [] });
        else if (!x.separator) groups[groups.length - 1].rows.push(x);
      });
      return groups.filter(function (g) { return g.rows.length; }).map(function (g) {
        return '<div class="rowlab" aria-hidden="true">' + esc(g.label) + '</div><div class="chips" role="radiogroup" aria-label="' + esc(g.label) + '">' + g.rows.filter(function (x) { return x.checked !== undefined; }).map(function (x) {
          return '<button class="chip" type="button" role="radio" data-id="' + esc(x.id) + '" aria-checked="' + !!x.checked + '"' + (x.disabled ? ' disabled' : '') + '>' + esc(x.label) + '</button>';
        }).join('') + '</div>' + g.rows.filter(function (x) { return x.checked === undefined; }).map(function (x) {
          return '<button class="row act" type="button" data-id="' + esc(x.id) + '" data-kind="action"' + (x.disabled ? ' disabled' : '') + '><span class="lab">' + esc(x.label) + '</span></button>';
        }).join('');
      }).join('');
    }
    if (r.kind === 'info') return '<div class="row info">' + esc(i.label) + '</div>';
    // An action or a link: a button. One that opens something in the widget ("…") shows a chevron.
    return '<button class="row act' + (r.kind === 'link' ? ' link' : '') + '" type="button" data-id="' + esc(i.id) + '" data-kind="' + r.kind + '"' + (i.disabled ? ' disabled' : '') + '>' +
      (i.icon ? '<span class="ic">' + i.icon + '</span>' : '') + '<span class="lab">' + esc(i.label) + '</span>' + (/…$/.test(i.label) ? '<span class="more">' + svg('chevRight') + '</span>' : '') + '</button>';
  }
  function onRow(e) {
    var b = e.target.closest('button');
    if (!b || b.disabled || S.busy) return;
    var id = b.dataset.id;
    if (!id) return;
    if (/^app:page:/.test(id)) { showPage(id.slice(9)); return; }
    if (/^app:/.test(id)) { appAct(id); return; }
    // A settings row whose label ends in "…" opens something in the widget: the window turns back over first. Any other
    // (a link, say) acts here, and Settings stays.
    if (b.dataset.kind === 'action' && /…$/.test(b.querySelector('.lab').textContent)) { flip(false, 'tap').then(function () { act(id); }); return; }
    act(id);
  }
  // A widget's row, by id: a plain one, a submenu's, or the row of swatches or choices it's in. null if there's none.
  function findItem(id) {
    for (var k = 0; k < S.menu.length; k++) {
      var i = S.menu[k], row = i.swatches || i.choices;
      if (row) { if (row.some(function (c) { return c.id === id; })) return i; continue; }
      if (i.sub) { var x = i.sub.filter(function (x) { return x.id === id && !x.heading && !x.separator; })[0]; if (x) return x; continue; }
      if (i.id === id && !i.heading && !i.separator) return i;
    }
    return null;
  }
  // Whether a pick in the list leaves it open, as on the board's window menu: the row's keepOpen, else a choice, a
  // number, a swatch, or a switch keeps it, and an action or a row ending in "…" closes it.
  function keeps(id) {
    var i = findItem(id);
    if (!i) return false;
    if (typeof i.keepOpen === 'boolean') return i.keepOpen;
    return !!(i.swatches || i.choices) || (i.checked !== undefined && !/…\s*$/.test(i.label));
  }
  // A widget's row. After one that erases work (app.undo), Undo puts back what was there before.
  function act(id) {
    var before = UNDO.indexOf(id) >= 0 ? { data: clone(S.data), conf: clone(S.conf) } : null;
    post('menu', { id: id });
    if (before) setTimeout(function () {
      if (!sameJSON(before.data, S.data) || !sameJSON(before.conf, S.conf)) toast(ui('cleared'), { label: ui('undo'), run: function () { putBack(before); } });
    }, 700);
  }

  // ---- The list under the name ⌄: the widget's first rows, a line, Mini window, a line, and Settings. As the board's
  // window menu draws them: a heading over its group, an action with its icon, an on/off row (or one of a run of
  // choices) with a check while it's on, a number row as circles, and a line where the widget has one.
  function renderPop() {
    var live = function () { return Array.prototype.filter.call(el.pop.querySelectorAll('button'), function (b) { return !b.disabled; }); };
    var cur = document.activeElement && el.pop.contains(document.activeElement) ? document.activeElement : null;
    var had = cur ? cur.dataset.id : null, at = cur ? live().indexOf(cur) : -1;
    var row = function (r) {
      var i = r.item, sw = i.checked !== undefined;
      return '<button class="row act" type="button" role="' + (sw ? 'menuitemcheckbox" aria-checked="' + !!i.checked : 'menuitem') + '" data-id="' + esc(i.id) + '"' + (i.disabled ? ' disabled' : '') + '><span class="ic">' + (i.icon || '') + '</span><span class="lab">' + esc(i.label) + '</span>' + (sw && i.checked ? '<span class="tick">' + svg('check') + '</span>' : '') + '</button>';
    };
    var nums = function (i) {
      return '<div class="mchoices" role="group" aria-label="' + esc(i.label) + '">' + i.choices.map(function (c) {
        return '<button class="mchoice" type="button" role="menuitemradio" aria-checked="' + c.checked + '" aria-label="' + esc(c.label) + '" data-id="' + esc(c.id) + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>';
    };
    var widget = firstGroups().map(function (g) {
      var rows = g.rows.map(function (r) { return r.kind === 'choices' ? nums(r.item) : r.kind === 'radio' ? r.items.map(function (x) { return row({ item: x }); }).join('') : row(r); }).join('');
      return (g.line ? '<hr>' : '') + (g.heading ? '<div class="grp" role="group" aria-label="' + esc(g.heading) + '"><div class="head" aria-hidden="true">' + esc(g.heading) + '</div>' + rows + '</div>' : rows);
    }).join('');
    var mini = pipRow() ? row({ item: { id: 'app:pip', label: ui('pip'), icon: svg('pip') } }) : '';
    var set = '<button class="row act set" type="button" role="menuitem" data-id="app:settings"><span class="ic">' + svg('gear') + '</span><span class="lab">' + esc(ui('settings')) + '</span><span class="more">' + svg('chevRight') + '</span></button>';
    el.pop.innerHTML = [widget, mini, set].filter(Boolean).join('<hr>');
    // The keyboard stays on its row. If that row went or turned grey, on the row now in its place.
    if (cur) { var bs = live(), b = el.pop.querySelector('[data-id="' + CSS.escape(had || '') + '"]:not([disabled])') || bs[Math.min(Math.max(at, 0), bs.length - 1)]; if (b) b.focus({ preventScroll: true }); }
    placePop();
  }
  // A number too wide for its circle is drawn smaller, as the board's fitChoices does.
  function fitChoices() {
    Array.prototype.forEach.call(el.pop.querySelectorAll('.mchoice'), function (b) {
      b.style.setProperty('--fit', '1');
      var r = document.createRange(); r.selectNodeContents(b);
      var text = r.getBoundingClientRect().width, room = b.getBoundingClientRect().width * 0.78;
      if (text > room && room > 0) b.style.setProperty('--fit', (room / text).toFixed(3));
    });
  }
  // Under its button, centered on it, 4 px below, kept 8 px inside the safe area, and never past its bottom. Too tall for
  // that, its rows get tighter first, as the board's menu does. Still too tall on an iPhone on its side, it opens beside
  // its button, as high as it needs. (Its offsets are in its own zoomed px.)
  function placePop() {
    if (!S.popOpen || !S.anchor) return;
    var g = S.geo, a = S.anchor.querySelector('.pill') || S.anchor;
    var r = a.getBoundingClientRect(), p = el.pop, z = lay.up || 1;
    var room = g.vw - g.sa.l - g.sa.r - 16, top = r.bottom + 4, tall = Math.max(120, g.vh - g.sa.b - 8 - top);
    p.style.maxWidth = room / z + 'px';
    p.style.maxHeight = 'none'; p.style.left = '0px';   // (measured at the left, where nothing squeezes it)
    p.classList.remove('compact', 'tight');
    if (p.getBoundingClientRect().height > tall) p.classList.add('compact');
    if (p.getBoundingClientRect().height > tall) p.classList.add('tight');
    var h = p.getBoundingClientRect().height, beside = IOS && h > tall;
    if (beside) { tall = g.vh - g.sa.b - g.sa.t; top = Math.max(g.sa.t, g.vh - g.sa.b - h); }
    p.style.maxHeight = tall / z + 'px';
    p.style.top = top / z + 'px';
    fitChoices();
    var w = p.getBoundingClientRect().width;
    var left = Math.min(Math.max(beside ? r.right + 4 : r.left + r.width / 2 - w / 2, g.sa.l + 8), g.vw - g.sa.r - 8 - w);
    p.style.left = left / z + 'px';
  }
  function togglePop(b) { if (S.popOpen) closePop(); else openPop(b); }
  function openPop(b) {
    S.anchor = b || label();
    if (!S.anchor) return;
    S.popOpen = true; el.pop.hidden = false; S.anchor.setAttribute('aria-expanded', 'true');
    renderPop();
    if (!rm.matches) el.pop.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 140, easing: 'ease-out' });
    var first = el.pop.querySelector('button:not([disabled])'); if (first) first.focus({ preventScroll: true });
  }
  function closePop(focus) {
    S.popOpen = false; el.pop.hidden = true;
    [el.barbtn, el.tabbtn].forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (focus && S.anchor && !S.anchor.closest('[hidden]')) S.anchor.focus();
  }
  function onPop(e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    var id = b.dataset.id, how = e.detail === 0 ? 'key' : 'tap';   // (0: Enter or Space, not a tap)
    // Mini window asks for its window straight from the tap, before anything else, so the tap still counts.
    if (id === 'app:pip') { Pip.open(); closePop(); if (S.flipped) flip(false, 'tap'); return; }
    // A choice keeps the list open for the next, the keyboard on its row; the widget's rows come back drawn in place.
    if (!/^app:/.test(id) && !S.flipped && keeps(id)) { act(id); return; }
    closePop();
    if (id === 'app:settings') { if (S.flipped) showPage('main'); else flip(true); return; }
    if (/^app:/.test(id)) { appAct(id); return; }
    // A widget's row runs on the front: from Settings, the window turns back first. Then the keyboard goes where it goes
    // after Done.
    if (S.flipped) { flip(false, how).then(function () { act(id); }); return; }
    act(id);
    home(how);
  }

  function appAct(id) {
    var m = /^app:(lang|look|accent):(\w+)$/.exec(id);
    if (m && m[1] === 'lang') { setLang(m[2]); return; }
    if (m && m[1] === 'look' && /^(auto|light|dark)$/.test(m[2])) { S.look = m[2]; saveApp(); themeChanged(); renderBack(); return; }
    if (m && m[1] === 'accent' && ACCENTS[m[2]]) { S.accent = m[2]; saveApp(); themeChanged(); renderBack(); return; }
    if (id === 'app:reset') { openAsk(); return; }
    if (id === 'app:install' && S.installEvent) { var ev = S.installEvent; S.installEvent = null; try { ev.prompt(); } catch (e) { /* (used) */ } renderBack(); return; }
    if (id === 'app:update') applyUpdate();
  }
  // Reset's question, as the board's window menu asks it. Any message with Undo goes first, so Cancel and Undo never
  // show together.
  function openAsk() {
    if (S.toastAction) hideToast();
    el.ask.hidden = false;
    el.ask.querySelector('.no').focus();
  }
  // (The keyboard goes back to Reset… on Settings, where the question came from.)
  function closeAsk() { el.ask.hidden = true; var b = (S.flipped && el.rows.querySelector('[data-id="app:reset"]')) || label() || (S.flipped ? el.done : null); if (b) b.focus({ preventScroll: true }); }
  // Reset: the old widget goes first (nothing it still sends can save over this), then its content and settings in this
  // window. Its Language and Theme stay. Undo, for 15 seconds, puts both back.
  function resetWindow() {
    var before = { data: clone(S.data), conf: clone(S.conf) };
    post('beforeclose');
    dropFrame();
    stopRetries();
    S.data = null; S.conf = null;
    Promise.all([Store.del(K.data()), Store.del(K.conf())]).catch(function () { ['data', 'conf'].forEach(retry); }).then(function () {
      makeFrame();
      toast(ui('reset.done'), { label: ui('undo'), run: function () { putBack(before); } });
    });
  }
  // Undo: the work from before is saved again, and the widget starts again with it.
  function putBack(before) {
    post('beforeclose');
    dropFrame();
    stopRetries();
    S.data = before.data; S.conf = before.conf;
    Promise.all([write('data'), write('conf')]).catch(function () { ['data', 'conf'].forEach(retry); }).then(function () { makeFrame(); });
  }
  // A new language starts the widget's page again in it, as the board does.
  function setLang(l) {
    if (LANGS.indexOf(l) < 0 || l === S.lang) return;
    post('beforeclose');
    S.lang = l;
    saveApp();
    words();
    renderBack();
    setTimeout(makeFrame, 80);
  }
  // Escape: Reset's question first, then the list, then Settings turns back.
  function escape() {
    if (!el.ask.hidden) { closeAsk(); return; }
    if (S.popOpen) { closePop(true); return; }
    if (S.flipped) flip(false, 'key');
  }

  // ---- Turning over: in two halves, so no face relies on backface-visibility, which a frame may ignore. With Reduce
  // Motion, a fade. The tab steps aside while the back shows; a bar or strip stays, as the window's own title bar.
  // how: where the keyboard goes after turning back: 'key' the name ⌄, 'tap' the widget, where the class works.
  function flip(toBack, how) {
    if (S.busy || S.flipped === !!toBack) return Promise.resolve();
    S.busy = true;
    el.tab.hidden = true;
    if (toBack) { closePop(); S.page = 'main'; words(); renderBack(); el.rows.scrollTop = 0; } else clearTimeout(S.autoT);
    var out = toBack ? el.front : el.back, inn = toBack ? el.back : el.front;
    var done = function () {
      S.flipped = !!toBack; S.busy = false;
      labelSay();
      el.front.setAttribute('aria-hidden', String(!!toBack)); el.front.inert = !!toBack;
      el.back.setAttribute('aria-hidden', String(!toBack)); el.back.inert = !toBack;
      layout();
      metaColor();
      if (toBack) { el.done.focus({ preventScroll: true }); poke(); } else home(how);
    };
    if (rm.matches) {
      inn.classList.remove('away'); inn.style.opacity = '0'; inn.style.zIndex = '2';
      return (S.turn = inn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }).finished.then(function () {
        inn.style.opacity = ''; inn.style.zIndex = ''; out.classList.add('away'); done();
      }));
    }
    var dir = toBack ? 1 : -1;
    el.stage.classList.add('turning');
    return (S.turn = out.animate([{ transform: 'rotateY(0deg) scale(1)' }, { transform: 'rotateY(' + (90 * dir) + 'deg) scale(.84)' }], { duration: 190, easing: 'cubic-bezier(.55,0,.85,.45)' }).finished.then(function () {
      out.classList.add('away'); inn.classList.remove('away');
      return inn.animate([{ transform: 'rotateY(' + (-90 * dir) + 'deg) scale(.84)' }, { transform: 'rotateY(0deg) scale(1)' }], { duration: 230, easing: 'cubic-bezier(.15,.55,.45,1)' }).finished;
    }).then(function () { el.stage.classList.remove('turning'); done(); }));
  }
  // Where the keyboard goes on the front: 'key' the name ⌄, 'tap' the widget.
  function home(how) {
    if (how === 'key') { var b = label(); if (b) b.focus({ preventScroll: true }); }
    else if (frame && !Pip.win) { frame.focus({ preventScroll: true }); try { frame.contentWindow.focus(); } catch (e) { /* ignore */ } }
  }
  // The back turns itself over after 30 seconds untouched, so the class sees the widget again. Never while Reset's
  // question shows.
  function poke() {
    clearTimeout(S.autoT);
    if (S.flipped) S.autoT = setTimeout(function again() { if (!S.flipped) return; if (!el.ask.hidden) { S.autoT = setTimeout(again, 30000); return; } flip(false, 'tap'); }, 30000);
  }

  // ------------------------------------------------------------------ the mini window (Document Picture-in-Picture)
  var Pip = {
    win: null, broken: false,
    ok: function () { return 'documentPictureInPicture' in window && !Pip.broken; },
    open: function () {
      if (Pip.win) { try { Pip.win.focus(); } catch (e) { /* ignore */ } return; }
      if (!Pip.ok()) return;
      var w = Math.max(320, (W.window && W.window.minWidth) || 0), h = Math.max(220, (W.window && W.window.minHeight) || 0);
      var asked;
      try { asked = window.documentPictureInPicture.requestWindow({ width: w, height: h }); } catch (e) { return; }
      Promise.resolve(asked).then(function (pw) {
        try {
          var d = pw.document, st = d.createElement('style');
          st.textContent = 'html, body { margin: 0; height: 100%; overflow: hidden; background: var(--bg); } #frame { position: absolute; left: 0; top: 0; border: 0; display: block; transform-origin: 0 0; }';
          d.head.appendChild(st);
          relay = new pw.Function('f', 'm', 'o', 'f.contentWindow.postMessage(m, o)');
        } catch (e) {
          // No relay into it: the widget stays here, and Mini window goes from the list.
          relay = null; Pip.broken = true; labelSay(); try { pw.close(); } catch (err) { /* ignore */ } return;
        }
        Pip.win = pw;
        pw.addEventListener('message', onMessage);
        pw.addEventListener('resize', layout);
        pw.addEventListener('focus', function () { if (S.connected) { post('focus'); notifyInfo(); } });
        pw.addEventListener('pagehide', Pip.back);
        applyTheme(); renderTitle();
        post('beforeclose');
        S.connected = false;
        if (frame) d.body.appendChild(frame);   // (it starts again in its new window, from its saved work)
        el.away.hidden = false;
        layout();
      }).catch(function () { /* (no mini window this time) */ });
    },
    // The mini window closed, or Show here: the widget comes back to this window.
    back: function () {
      if (!Pip.win) return;
      post('beforeclose');
      Pip.win = null; relay = null; S.connected = false;
      if (frame) el.front.appendChild(frame);
      el.away.hidden = true;
      layout();
    },
    close: function () { if (Pip.win) { try { Pip.win.close(); } catch (e) { Pip.back(); } } }
  };

  // ------------------------------------------------------------------ messages
  // action: { label, run }, a button in the message (Undo for 15 seconds, Update for 20).
  function toast(text, action, ms) {
    var b = el.toast.querySelector('button');
    el.toast.querySelector('span').textContent = text;
    S.toastAction = action ? action.run : null;
    b.hidden = !action;
    if (action) b.textContent = action.label;
    el.toast.classList.toggle('act', !!action);
    el.toast.classList.add('on');
    clearTimeout(S.toastT); S.toastT = setTimeout(hideToast, ms || (action ? 15000 : 3200));
  }
  function hideToast() { el.toast.classList.remove('on', 'act'); S.toastAction = null; clearTimeout(S.toastT); }

  // ------------------------------------------------------------------ updates and offline: the board's one worker
  // An app is one more page of the board's service worker (sw.js), and it updates by the board's rules (board.js section
  // 15). The page's build is APP_BUILD. A new version arrives as a whole new copy, which waits. This side of it:
  //   - a copy that downloads while the app is open waits quietly: no message, only Update in Settings. It installs
  //     itself when the app next starts with no other 21Board tab or app open (launchUpdate), or when the app is seen
  //     again after an hour out of sight with nothing going on (back). Never in the middle of a lesson;
  //   - an urgent copy (sw.js URGENT_BELOW, newer than APP_VERSION) installs itself sooner, with no message first: once
  //     the app in sight has gone 10 minutes with no touch, click, key, or wheel, with nothing going on (quiet);
  //   - a window open 3 days or more, with a copy waiting, says so once, in sight (nudge): "A new version of … is
  //     ready." with Update;
  //   - a window that is wrong until it starts again says so at once, in sight (owed): it runs another build than its
  //     copy, or a new copy took over while a write was failing;
  //   - starts again when a new copy takes over: Update was tapped, here or in another tab or app. Its writes settle
  //     first. With one failing, it offers Update instead, so the work isn't lost.
  // An app never runs one version's page with another's files.
  // The timings, the board's. Tests change UPDATE_WAITS through window.__board21.updateWaits: away, old, idle, and tick. (So
  // tests/lib.js UPDATE_WAITS reaches a board tab and an app window alike. Nothing else reads it.)
  var UPDATE_AWAY_MS = 60 * 60 * 1000;            // out of sight this long, or asleep: a waiting copy installs itself (back)
  var UPDATE_OLD_MS = 3 * 24 * 60 * 60 * 1000;    // a window open this long says a copy is waiting (nudge)
  var UPDATE_IDLE_MS = 10 * 60 * 1000;            // untouched this long: an urgent copy installs itself (quiet)
  var UPDATE_LOOK_MS = 1500;                      // at most this long, at start, to see whether a copy waits (launchUpdate)
  var UPDATE_SWITCH_MS = 4000;                    // and to see it take over, before the app starts as it is
  var UPDATE_TICK_MS = 60 * 1000;                 // how often the clock is checked for a jump (the device slept), and for a quiet moment
  var UPDATE_WAITS = { away: UPDATE_AWAY_MS, old: UPDATE_OLD_MS, idle: UPDATE_IDLE_MS, tick: UPDATE_TICK_MS };
  window.__board21 = { updateWaits: UPDATE_WAITS };
  var updating = false, restarting = false;
  // The last touch, click, key, or wheel: on the app, in its widget (its 'activate' and 'key'), or the app seen again.
  var touchedAt = Date.now();
  function touched() { touchedAt = Date.now(); }
  // Is release a older than release b, as board.js olderRelease tells? A date and a counter, such as 2026.12.11-16,
  // compared as numbers. Any other name, or '', is never older.
  function olderRelease(a, b) {
    var parts = function (v) { var m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})-(\d+)$/.exec(typeof v === 'string' ? v : ''); return m ? m.slice(1).map(Number) : null; };
    var x = parts(a), y = parts(b);
    if (!x || !y) return false;
    for (var i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] < y[i];
    return false;
  }
  // Is the copy waiting urgent? Its URGENT_BELOW (tools/release.js --urgent) is a release newer than this one.
  var urgent = false;
  function urgentFor(sw) {
    return new Promise(function (resolve) {
      var ch = new MessageChannel(), t = setTimeout(function () { resolve(false); }, 3000);
      ch.port1.onmessage = function (e) { clearTimeout(t); resolve(!!e.data && olderRelease(APP_VERSION, e.data.urgent)); };
      try { sw.postMessage({ type: 'GET_VERSION' }, [ch.port2]); } catch (e) { clearTimeout(t); resolve(false); }
    });
  }
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // The 21Board tabs and apps open, from the Web Locks (board.js boardTabs): each board tab holds 21board-tab, and each
  // app's window one of its own (claim). null: the browser can't say.
  function boardTabs() {
    try {
      return navigator.locks.query().then(function (q) {
        return q.held.concat(q.pending).filter(function (l) { return l.name === '21board-tab' || /^21Board app /.test(l.name || ''); }).length;
      }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  // A widget at work, by its content, as the board tells (board.js inTheWay, with Timers.ofTimer and ofTask): keep the
  // two in step. A Timer with an end (one from before today is over), a Task Timer running, a Stopwatch running, and a
  // Player showing a video or a deck.
  var RUNS = {
    timer: function (d, now) { return typeof d.endsAt === 'number' && d.endsAt - now <= 864e5 && !(d.endsAt <= now && d.endsAt < new Date(now).setHours(0, 0, 0, 0)); },
    'task-timer': function (d, now) {
      var tasks = Array.isArray(d.tasks) ? d.tasks.slice(0, 50) : [], i = Number.isInteger(d.activeIndex) && d.activeIndex >= 0 && d.activeIndex < tasks.length ? d.activeIndex : 0, t = tasks[i];
      var full = (t && Number.isInteger(t.minutes) && t.minutes >= 1 && t.minutes <= 720 ? t.minutes : 5) * 60000;
      return tasks.length > 0 && d.running === true && typeof d.endsAt === 'number' && isFinite(d.endsAt) && d.endsAt - now <= full + 3601000 && d.endsAt >= new Date(now).setHours(0, 0, 0, 0);
    },
    stopwatch: function (d) { return typeof d.startedAt === 'number'; },
    'youtube-player': function (d) {
      return typeof d.videoId === 'string' && !!d.videoId && (d.source === undefined || d.source === 'youtube' || d.source === 'vimeo' || d.source === 'slides' || (d.source === 'drive' && d.kind === undefined));
    }
  };
  // A copy is waiting. update: that copy, or true when starting again is all it takes. now: say so at once (owed), for a
  // window that is wrong until it starts again. Otherwise it waits quietly, with only Update in Settings, unless this
  // window is open 3 days or more. Once said, it isn't said again in this window. The message waits until the app is in
  // sight, so that its 20 seconds aren't spent out of sight.
  var said = false, owed = false;
  var old = function () { return Date.now() - performance.timeOrigin >= UPDATE_WAITS.old; };
  var due = function () { return owed || old(); };
  function nudge() {
    if (!S.update || said || document.visibilityState !== 'visible') return;
    said = true; owed = false;
    toast(ui('update.ready'), { label: ui('update'), run: applyUpdate }, 20000);
  }
  function offer(update, now) {
    if (update !== S.update) {
      urgent = false;
      if (update !== true) urgentFor(update).then(function (u) { if (S.update === update) urgent = u; });
    }
    S.update = update;
    if (!said && now) owed = true;
    if (S.flipped || S.busy) renderBack();
    if (due()) nudge();
  }
  function restart() {
    if (restarting) return;
    restarting = true;
    settled(1500).then(function () {
      location.reload();
      [5000, 20000].forEach(function (ms) { setTimeout(function () { location.reload(); }, ms); });
    });
  }
  function applyUpdate() {
    var sw = S.update;
    if (!sw) return;
    updating = true;
    if (sw === true) { restart(); return; }
    try { sw.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* gone */ }
    setTimeout(restart, 4000);
  }
  // A copy that waits takes over as the app starts, when no other 21Board tab or app is open, as board.js launchUpdate
  // does: the copy takes over, and the app starts again on it. No cover and no words: the app has no start screen. It
  // looks before this window takes its number (claim), so that it doesn't count itself, for at most UPDATE_LOOK_MS, and
  // not at all when no copy waits. Not where the browser can't tell (no Web Locks). Once per window for each copy
  // (sessionStorage): one that doesn't take over within UPDATE_SWITCH_MS is left, and the app starts as it is. true:
  // starting again.
  function launchUpdate() {
    var sws; try { sws = navigator.serviceWorker; } catch (e) { return Promise.resolve(false); }
    if (!sws || !sws.controller || !navigator.locks || !/^https?:$/.test(location.protocol)) return Promise.resolve(false);
    var until = Date.now() + UPDATE_LOOK_MS, sw = null;
    var soon = function (p) { return Promise.race([p, sleep(Math.max(0, until - Date.now())).then(function () { return null; })]); };
    return soon(sws.getRegistration()).then(function (reg) {
      sw = reg && reg.waiting;
      if (!sw) return false;
      // (A window reloaded may still see its own lock from before for a moment: look once more.)
      return soon(boardTabs()).then(function (tabs) { return tabs ? sleep(250).then(function () { return soon(boardTabs()); }) : tabs; }).then(function (tabs) {
        if (tabs !== 0) return null;
        return soon(new Promise(function (res) { var ch = new MessageChannel(); ch.port1.onmessage = function (e) { res(e.data || null); }; sw.postMessage({ type: 'GET_VERSION' }, [ch.port2]); }));
      }).then(function (v) {
        if (!v || !v.build || v.copy === false) return false;
        if (sessionStorage.getItem('21app-launch') === v.build) return false;   // tried already: start as it is
        sessionStorage.setItem('21app-launch', v.build);
        var taken = new Promise(function (res) { sws.addEventListener('controllerchange', function () { res(true); }, { once: true }); });
        sw.postMessage({ type: 'SKIP_WAITING' });
        return Promise.race([taken, sleep(UPDATE_SWITCH_MS).then(function () { return false; })]);
      });
    }).then(function (go) { if (go) restart(); return !!go; }, function () { return false; });
  }
  function registerSW() {
    if (!/^https?:$/.test(location.protocol)) return;
    var sws; try { sws = navigator.serviceWorker; } catch (e) { return; }
    if (!sws) return;
    var ask = function (sw) {
      return new Promise(function (res) {
        var ch = new MessageChannel(), tm = setTimeout(function () { res(null); }, 3000);
        ch.port1.onmessage = function (e) { clearTimeout(tm); res(e.data || null); };
        try { sw.postMessage({ type: 'GET_VERSION' }, [ch.port2]); } catch (e) { clearTimeout(tm); res(null); }
      });
    };
    var same = function (v) { return !!v && v.build === APP_BUILD; };
    // (Said at once: this window is wrong until it starts again, or its widget now comes from the new copy.)
    var controlled = function () { if (sws.controller) ask(sws.controller).then(function (v) { if (v && v.build && !same(v)) offer(S.update || true, true); }); };
    var meet = function (sw, newest) { ask(sw).then(function (v) { if (sws.controller || !v) return; if (same(v)) sw.postMessage({ type: 'CLAIM' }); else if (newest) offer(S.update || true, true); }); };
    var had = !!sws.controller;
    sws.addEventListener('controllerchange', function () {
      if (!had) { had = true; controlled(); }
      else if (unsaved() && !updating) offer(true, true);   // (its work isn't stored: said at once, so it isn't lost)
      else restart();
    });
    var reg = null, failed = false;
    var start = function () {
      var p;
      failed = false;
      try { p = sws.register(BASE + 'sw.js', { scope: BASE, updateViaCache: 'none' }); } catch (e) { failed = true; return; }
      Promise.resolve(p).then(function (r) {
        if (!r) return;
        reg = r;
        var watch = function (sw) {
          if (!sw) return;
          sw.addEventListener('statechange', function () {
            if (sw.state === 'installed' && sws.controller) offer(sw);   // (downloaded while the app is open: quietly)
            if (sw.state === 'activated' && !sws.controller) meet(sw, true);
          });
        };
        if (reg.waiting && sws.controller) offer(reg.waiting);   // (left waiting at start, as another tab or app is open: quietly)
        [reg.installing, reg.waiting, reg.active].forEach(watch);
        reg.addEventListener('updatefound', function () { watch(reg.installing); });
        if (sws.controller) controlled();
        else if (reg.active && reg.active.state === 'activated') meet(reg.active, false);
      }, function () { failed = true; });
    };
    start();
    // An app window may stay open all day: look for a new version every hour. A window open 3 days or more says one is
    // waiting.
    setInterval(function () {
      if (old()) nudge();
      if (reg) reg.update().catch(function () {}); else if (failed) start();
    }, 60 * 60 * 1000);

    // Back after an hour away: out of sight that long (hidden, or the device asleep with the app showing, which the
    // clock's jump between two checks tells), then seen again. A waiting copy installs itself then, with no question,
    // unless that would get in the way (inTheWay): then it waits for the next hour away or the next start. Seen again
    // sooner, a window open 3 days or more says a copy is waiting, and so does one owed the message.
    var hiddenAt = document.visibilityState === 'visible' ? 0 : Date.now(), tick = Date.now();
    var back = function () {
      if (!S.update || updating || restarting) return;
      inTheWay(urgent).then(function (busy) {
        if (busy) { if (due()) nudge(); return; }
        if (S.update && !updating) applyUpdate();
      });
    };
    // An urgent copy installs itself at the first quiet moment, checked on each beat: the app in sight, untouched for
    // UPDATE_WAITS.idle, and nothing going on (inTheWay), as board.js quiet does.
    var untouched = function () { return Date.now() - touchedAt >= UPDATE_WAITS.idle; };
    var quiet = function () {
      if (!urgent || !S.update || updating || restarting || document.visibilityState !== 'visible' || !untouched()) return;
      inTheWay(true).then(function (busy) { if (!busy && urgent && S.update && !updating && untouched()) applyUpdate(); });
    };
    ['pointerdown', 'keydown', 'wheel'].forEach(function (t) { document.addEventListener(t, touched, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () {
      tick = Date.now();
      if (document.visibilityState !== 'visible') { if (!hiddenAt) hiddenAt = Date.now(); return; }
      touched();
      var away = !!hiddenAt && Date.now() - hiddenAt >= UPDATE_WAITS.away;
      hiddenAt = 0;
      if (away) back(); else if (due()) nudge();
    });
    var beat = function () {
      var now = Date.now(), slept = document.visibilityState === 'visible' && now - tick - UPDATE_WAITS.tick >= UPDATE_WAITS.away;
      tick = now;
      if (slept) back(); else quiet();
      setTimeout(beat, UPDATE_WAITS.tick);
    };
    setTimeout(beat, UPDATE_WAITS.tick);
    // A finger or mouse down on the app. (One left behind, as its lifting went to the widget's frame, counts for a minute.)
    var downs = new Map();
    document.addEventListener('pointerdown', function (e) { downs.set(e.pointerId, Date.now()); }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function (e) { downs.delete(e.pointerId); }, true); });
    var pressed = function () { downs.forEach(function (at, id) { if (Date.now() - at > 60000) downs.delete(id); }); return downs.size > 0; };
    // Would starting again now get in the way? The window's work isn't stored (storage blocked: it is kept in memory),
    // or a write is failing or still settling; the window is in full screen, unless the copy is urgent; a finger or
    // mouse is down; the list, Settings, or Reset's question is open; the mini window is open (starting again would close
    // it); its widget is at work (RUNS); another 21Board tab or app is open.
    var inTheWay = function (urgent) {
      var d = S.data, runs = RUNS[ID];
      if (unsaved() || writes > 0 || (!urgent && (document.fullscreenElement || document.webkitFullscreenElement))) return Promise.resolve(true);
      if (pressed() || S.popOpen || S.flipped || S.busy || !el.ask.hidden || Pip.win) return Promise.resolve(true);
      if (runs && d && typeof d === 'object' && runs(d, Date.now())) return Promise.resolve(true);
      return boardTabs().then(function (n) { return n !== 1; });
    };
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.installEvent = e; if (S.flipped || S.busy) renderBack(); });
  window.addEventListener('appinstalled', function () { S.installed = true; S.installEvent = null; if (S.flipped || S.busy) renderBack(); });

  // ------------------------------------------------------------------ start
  function start() {
    build();
    S.focused = document.hasFocus();
    applyTheme();
    layout();
    if (mq.addEventListener) mq.addEventListener('change', function () { if (S.look === 'auto') { themeChanged(); if (S.flipped) renderBack(); } });
    setInterval(function () { if (document.visibilityState === 'visible') sampleEdges(); }, 1000);
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* ignore */ }
    // A missing or unreadable record is none. A language, look, or accent the app doesn't know reads as the device's,
    // auto, and blue.
    var read = function (k) { return Store.get(k).then(function (v) { return v === undefined ? null : v; }, function () { return null; }); };
    // A copy that waits takes over first, before this window takes its number (launchUpdate).
    Promise.all([Store.open(), launchUpdate()]).then(function (r) {
      return r[1] ? new Promise(function () {}) : claim();   // (starting again on the new copy)
    }).then(function (n) {
      S.n = n;
      return Promise.all([read(K.data()), read(K.conf()), read(K.app())]);
    }).then(function (r) {
      S.data = r[0]; S.conf = r[1]; S.loaded = true;
      var a = r[2] && typeof r[2] === 'object' ? r[2] : {};
      S.lang = LANGS.indexOf(a.lang) >= 0 ? a.lang : deviceLang();
      S.look = /^(auto|light|dark)$/.test(a.look || '') ? a.look : 'auto';
      S.accent = Object.prototype.hasOwnProperty.call(ACCENTS, a.accent) ? a.accent : 'blue';
      applyTheme();
      words();
      makeFrame();
      registerSW();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
