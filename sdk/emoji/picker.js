/*
 * 21Board's emoji picker: one picker for every widget (docs/WIDGET-SDK.md, "Emoji").
 *
 * Widgets never load this file. They call Board21.pickEmoji(), and the host loads it the first time a picker opens:
 *   - inside 21Board, board.js draws it as a sheet beside the window, at the size of the board's menus;
 *   - anywhere else (a 21Board app, the dev window, a widget on its own), the SDK draws it in the widget's page.
 * Either way it is drawn inside a shadow root, so the page's own styles never reach it.
 *
 *   Board21Emoji.load()           loads the data in this folder (emoji.json, school.json, and words-<lang>.json), once
 *   Board21Emoji.open(options)    draws a picker in options.mount: { kind: 'board' | 'page', lang, locale, words, value,
 *                                 title, search, keyboard, calm, done(emoji | null, how) }. how: 'pick', 'key' (Escape or
 *                                 ✕), or 'outside'. keyboard: it was opened from the keyboard, so the keyboard's ring
 *                                 shows. calm: Reduce motion is on, so it opens without moving (so does the device's own
 *                                 setting).
 *                                 search: words to start with, such as a row's name. They show in the search box with
 *                                 their results, unless they find nothing. The first key typed replaces them, and
 *                                 Escape closes at once while only they are there. Returns { root, close(emoji, how) }.
 *   Board21Emoji.suggest(text, lang)   the emoji for a name a teacher types, or null (after load())
 *
 * words: the picker's words in the window's language, from the SDK's common words (b21.emoji.*), without b21.emoji.
 * Recent picks and the skin tone are kept on this device only (localStorage), shared by every widget on it.
 * Each device draws its own emoji: one it can't draw is never shown.
 */
(function () {
  'use strict';
  if (window.Board21Emoji) return;
  const me = document.currentScript;
  const BASE = (me && me.src ? me.src : '').replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const LANGS = ['en', 'es', 'ru', 'uk'];
  const LOCALES = { en: 'en-US', es: 'es-US', ru: 'ru-RU', uk: 'uk-UA' };
  const SECS = ['subjects', 'supplies', 'routines', 'feelings', 'food', 'play', 'places', 'people'];
  const TABS = ['school', 'faces', 'nature', 'food', 'places', 'play', 'objects', 'symbols'];
  const RECENT_KEY = '21board-emoji-recent', TONE_KEY = '21board-emoji-tone', RECENT_MAX = 24;
  const PIC = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;   // (a keycap, such as 1️⃣, is a digit and U+20E3)
  const FLAG = /[\u{1F1E6}-\u{1F1FF}]|[\u{E0061}-\u{E007A}]/u;
  const MB = /\p{Emoji_Modifier_Base}/u, TONES = ['\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
  const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Segoe UI Symbol", sans-serif';

  const ICON = {
    school: '<path d="M3 21h18"/><path d="M5 21V10.5L12 6l7 4.5V21"/><path d="M10 21v-4.5h4V21"/><path d="M12 6V2.8h3.2"/><path d="M8.5 13h.01M15.5 13h.01"/>',
    faces: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.2 4.2 0 0 0 7 0"/><path d="M9 9.6v.01M15 9.6v.01"/>',
    nature: '<path d="M6 19.5C4 12 8.5 4.5 19.5 4.5 20 14 14 19.5 6 19.5z"/><path d="M6 19.5l7.5-7.5"/>',
    food: '<path d="M12 7.6c-2.2-1.4-7-1-7 4.9 0 4.2 2.8 8 5 8 .9 0 1.3-.5 2-.5s1.1.5 2 .5c2.2 0 5-3.8 5-8 0-5.9-4.8-6.3-7-4.9z"/><path d="M12 7.6c0-2.2.9-3.6 3-4.4"/>',
    places: '<rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16"/><path d="M7.5 21v-3.5M16.5 21v-3.5"/><path d="M8 14.3v.01M16 14.3v.01"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M12 8l3.8 2.8-1.4 4.4H9.6l-1.4-4.4z"/><path d="M12 3v5M20.6 9.3l-4.8 1.5M3.4 9.3l4.8 1.5M17.3 19.3l-2.9-4.1M6.7 19.3l2.9-4.1"/>',
    objects: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
    symbols: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    recent: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'
  };
  const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

  // ---------------------------------------------------------------- The data, loaded once
  const E = [], BY = new Map(), SCHOOL = {};
  let TONED = {}, loading = null;
  function load() {
    if (loading) return loading;
    const get = f => fetch(BASE + f).then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
    loading = Promise.all([get('emoji.json'), get('school.json')].concat(LANGS.map(l => get('words-' + l + '.json')))).then(all => {
      if (!E.length) build(all[0], all[1], all.slice(2));
    }, err => { loading = null; throw err; });
    return loading;
  }
  function build(core, school, words) {
    TONED = core.tones || {};
    core.emoji.forEach((r, order) => {
      const w = words.map(list => (Array.isArray(list) && list[order]) || ['', []]);
      const e = { ch: r[0], v: +r[1], tab: +r[2], s: +r[3] || 0, tv: +r[4] || +r[1], order, name: w.map(x => String(x[0] || '')), tags: w.map(x => (Array.isArray(x[1]) ? x[1].map(String) : [])), kw: null, sec: null, si: null, cn: null };
      E.push(e); BY.set(e.ch, e);
    });
    // The School tab: our own names (school.names, else the first class word) and class words for search.
    const first = s => String(s || '').split(',')[0].trim();
    let si = 0;
    SECS.forEach(sec => {
      SCHOOL[sec] = (school[sec] || []).map(r => {
        const e = BY.get(r[0]);
        if (!e) return null;
        e.sec = sec; e.si = si++;
        e.cn = school.names && school.names[r[0]] ? school.names[r[0]].split('|') : r.slice(1).map(first);
        e.kw = r.slice(1).map((w, i) => w + ', ' + (e.cn[i] || ''));
        return e;
      }).filter(Boolean);
    });
    (school.extra || []).forEach(r => { const e = BY.get(r[0]); if (e && !e.kw) e.kw = r.slice(1); });
  }

  // ---- What this device can draw: the newest emoji version it shows in color as one picture, and flags.
  let SUPPORT = null;
  function support() {
    if (SUPPORT) return SUPPORT;
    try {
      const c = document.createElement('canvas'); c.width = 40; c.height = 40;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.font = '28px ' + EMOJI_FONT; x.textBaseline = 'top';
      const one = x.measureText('😀').width || 28;
      const ok = ch => {
        x.clearRect(0, 0, 40, 40); x.fillText(ch, 2, 2);
        const d = x.getImageData(0, 0, 40, 40).data;
        let color = false;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 60 && (Math.abs(d[i] - d[i + 1]) > 30 || Math.abs(d[i + 1] - d[i + 2]) > 30 || Math.abs(d[i] - d[i + 2]) > 30)) { color = true; break; } }
        return color && x.measureText(ch).width < one * 1.5;
      };
      // One emoji of each version (no person to tone, no flag), newest last.
      const probe = {};
      E.forEach(e => { if (!probe[e.v] && !e.s && e.v >= 1 && !FLAG.test(e.ch)) probe[e.v] = e.ch; });
      let max = 11;
      for (const v of Object.keys(probe).map(Number).sort((a, b) => a - b)) { if (v <= 11) continue; if (ok(probe[v])) max = v; else break; }
      SUPPORT = { max, flags: ok('\u{1F1FA}\u{1F1F8}') };
    } catch (e) { SUPPORT = { max: 13, flags: true }; }
    return SUPPORT;
  }
  const shows = e => e.v <= support().max && (support().flags || !FLAG.test(e.ch));

  // ---- Recent picks and the skin tone: on this device, shared by every widget.
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { /* blocked: this page only */ } return k in mem ? mem[k] : d; },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* this page only */ } }
  };
  const recent = () => { const r = store.get(RECENT_KEY, []); return (Array.isArray(r) ? r : []).filter(x => typeof x === 'string' && x.length <= 32 && PIC.test(x)).slice(0, RECENT_MAX); };
  const toneNow = () => { const t = store.get(TONE_KEY, 0); return t >= 0 && t <= 5 ? Math.round(t) : 0; };
  function remember(ch) { store.set(RECENT_KEY, [ch].concat(recent().filter(x => x !== ch)).slice(0, RECENT_MAX)); }
  // A skin tone only where the device draws that toned form as one picture. Else the yellow one.
  function toned(e, tone) {
    if (!tone || !e.s || e.tv > support().max) return e.ch;
    if (e.s === 2) return (TONED[e.ch] || [])[tone - 1] || e.ch;
    const cps = Array.from(e.ch);
    let out = '';
    for (let i = 0; i < cps.length; i++) { const c = cps[i]; if (c === '️' && i > 0 && MB.test(cps[i - 1])) continue; out += c; if (MB.test(c)) out += TONES[tone - 1]; }
    return out;
  }
  function entryOf(ch) {
    if (BY.has(ch)) return BY.get(ch);
    const base = ch.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
    if (BY.has(base)) return BY.get(base);
    const cps = Array.from(base);
    for (const e of [cps[0] + '️' + cps.slice(1).join(''), base.replace(/️/g, '')]) if (BY.has(e)) return BY.get(e);
    return null;
  }

  // ---- Search: whole words in every language, the start of a word, and the window's language first.
  const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'ʼ`­]/g, '');
  const words = s => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  let IDX = null, WHOLE = null;
  function index() {
    if (IDX) return IDX;
    WHOLE = LANGS.map(() => new Set());
    IDX = E.map(e => LANGS.map((l, i) => {
      const tags = new Set();
      e.tags[i].forEach(x => words(x).forEach(w => tags.add(w)));
      const row = [words(e.name[i]), Array.from(tags), fold(e.name[i]), e.kw ? words(e.kw[i]) : []];
      row[0].concat(row[1], row[3]).forEach(w => WHOLE[i].add(w));
      return row;
    }));
    return IDX;
  }
  // A word and its singular, for English and Spanish plurals: pencils, buses, lápices.
  const forms = q => { const f = [q]; if (q.length > 3 && /ces$/.test(q)) f.push(q.slice(0, -3) + 'z'); if (q.length > 3 && /es$/.test(q)) f.push(q.slice(0, -2)); if (q.length > 3 && /s$/.test(q)) f.push(q.slice(0, -1)); return f; };
  // One emoji against the query. Whole words count most: a School class word, a name, then CLDR's search words. A word
  // that only starts with the query counts when the window's language has no such whole word, so сум finds 😢 and not
  // сумка. Other languages count only whole words and the start of names. mode 'sub': inside a name, in the window's
  // language.
  function scoreOf(k, qs, qFull, part, mode, li) {
    let best = 0;
    for (let i = 0; i < 4; i++) {
      const [nw, tg, full, kw] = IDX[k][i];
      const here = i === li;
      let s = 0, whole = true;
      for (let j = 0; j < qs.length; j++) {
        let m = 0, w1 = false;
        for (const q of qs[j]) {
          if (q.length < 2 && !here) continue;   // (one letter: the window's language only)
          if (kw.includes(q)) { m = Math.max(m, 11); w1 = true; }
          if (nw.includes(q)) { m = Math.max(m, 10); w1 = true; }
          if (tg.includes(q)) { m = Math.max(m, 6); w1 = true; }
        }
        if (!m && part[j] && qs[j][0].length >= 2) {
          const q = qs[j][0];
          if (nw.some(w => w.startsWith(q))) m = 5;
          else if (here && kw.some(w => w.startsWith(q))) m = 4;
          else if (here && tg.some(w => w.startsWith(q))) m = 3;
        }
        if (!m && mode === 'sub' && here && qs[j][0].length >= 3 && nw.some(w => w.includes(qs[j][0]))) m = 1;
        if (!m) { s = 0; break; }
        if (!w1) whole = false;
        s += m;
      }
      if (!s) continue;
      if (full === qFull) s += 6;
      if (here) s += 3;
      if (whole) s += 100;
      if (s > best) best = s;
    }
    return best;
  }
  function search(q, li, tone) {
    index();
    const out = [];
    // An emoji typed or pasted in: itself first, when the picker has it and the device draws it.
    try {
      for (const g of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(q)) {
        const e = PIC.test(g.segment) && entryOf(g.segment);
        if (!e || !shows(e)) continue;
        const ch = toned(e, TONES.findIndex(x => g.segment.includes(x)) + 1);
        if (!out.includes(ch)) out.push(ch);
      }
    } catch (e) { /* no Segmenter */ }
    const qs = words(q.replace(/[#*0-9]\uFE0F?\u20E3|\p{Extended_Pictographic}/gu, ' '));
    if (!qs.length) return out;
    // The emoji the words find together, best first.
    const find = qs => {
      const qFull = qs.join(' ');
      const run = (qq, mode) => {
        const fq = mode === 'cut' ? qq.map(w => [w]) : qq.map(forms);
        const part = mode === 'cut' ? qq.map(() => true) : fq.map(f => !f.some(w => WHOLE[li].has(w)));
        const hits = [];
        E.forEach((e, k) => { if (!shows(e)) return; const s = scoreOf(k, fq, qFull, part, mode, li); if (s) hits.push([s + (e.sec ? 2 : 0), e]); });
        const at = e => (e.si == null ? 1e6 : e.si);
        return hits.sort((a, b) => b[0] - a[0] || at(a[1]) - at(b[1]) || a[1].order - b[1].order);
      };
      let hits = run(qs);
      // Nothing: a Russian or Ukrainian word a letter or two shorter, so карандаши finds карандаш and олівці finds олівець.
      for (let cut = 1; !hits.length && cut <= 2; cut++) {
        if (!qs.some(w => /\p{Script=Cyrillic}/u.test(w) && w.length - cut >= 4)) break;
        hits = run(qs.map(w => (/\p{Script=Cyrillic}/u.test(w) && w.length - cut >= 4 ? w.slice(0, -cut) : w)), 'cut');
      }
      // Still nothing: the word inside a name, in the window's language only.
      if (!hits.length) hits = run(qs, 'sub');
      return hits.map(h => h[1]);
    };
    let hits = find(qs);
    // Still nothing, from two words on, such as Clean up your desk: each word on its own. The emoji most of them find come
    // first, then the longest word's, the later word's when two are as long (a task's name tends to end on its thing). A
    // word of one or two letters only adds to an emoji a longer word found. Then nothing.
    if (!hits.length && qs.length > 1) {
      const got = new Map();
      Array.from(new Set(qs)).slice(0, 8).map((w, at) => [w, at]).sort((a, b) => b[0].length - a[0].length || b[1] - a[1]).forEach(([w], rank) => {
        find([w]).forEach((e, i) => { const g = got.get(e); if (g) g.n++; else if (w.length >= 3) got.set(e, { n: 1, rank, i }); });
      });
      hits = Array.from(got).sort((a, b) => b[1].n - a[1].n || a[1].rank - b[1].rank || a[1].i - b[1].i).map(x => x[0]);
    }
    hits.forEach(e => { const ch = toned(e, tone); if (!out.includes(ch)) out.push(ch); });
    return out;
  }
  // The picture for a name a teacher types, such as Story time 📖. Whole words only: a School class word in any
  // language, or a name in the window's language. From 3 letters on. When the whole name finds nothing, its longest
  // word; when that finds nothing either, none.
  function suggest(name, lang) {
    if (!E.length) return null;
    index();
    const li = Math.max(0, LANGS.indexOf(lang));
    const qs = words(name);
    if (!qs.length || qs.join('').length < 3) return null;
    const best = qq => {
      let top = null, topS = 0;
      const fq = qq.map(forms);
      E.forEach((e, k) => {
        if (!shows(e)) return;
        for (let i = 0; i < 4; i++) {
          const [nw, , , kw] = IDX[k][i];
          let s = 0;
          for (const f of fq) {
            const m = f.some(q => kw.includes(q)) ? 11 : i === li && f.some(q => nw.includes(q)) ? 10 : 0;
            if (!m) { s = 0; break; }
            s += m;
          }
          if (!s) continue;
          s += (i === li ? 3 : 0) + (e.sec ? 2 : 0);
          if (s > topS || (s === topS && top && (e.si == null ? 1e6 : e.si) < (top.si == null ? 1e6 : top.si))) { topS = s; top = e; }
        }
      });
      return top;
    };
    let e = best(qs);
    if (!e && qs.length > 1) for (const w of qs.filter(x => x.length >= 4).sort((a, b) => b.length - a.length)) { e = best([w]); if (e) break; }
    return e ? toned(e, toneNow()) : null;
  }

  // ---------------------------------------------------------------- How it looks
  // Sizes are the sheet's own px: the host draws it at its menus' size (CSS zoom), so its targets are 48 px or more.
  const CSS = `
:where(.b21ep button) { font: inherit; color: inherit; margin: 0; -webkit-appearance: none; appearance: none; }
.b21ep { --cell: 60px; --glyph: 36px; --tabh: 62px; --bar: 60px; --foot: 76px; --pad: 8px;
  position: relative; box-sizing: border-box; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; overflow: hidden;
  background: var(--ep-bg); color: var(--ep-text); font-size: 15px; line-height: 1.3; border-radius: 16px;
  box-shadow: 0 0 0 1px var(--ep-border), 0 12px 30px rgba(0, 0, 0, .18); text-align: left; cursor: default;
  font-style: normal; font-weight: 400; letter-spacing: normal; word-spacing: normal; text-transform: none; text-shadow: none; white-space: normal; direction: ltr;
  user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
.b21ep *, .b21ep *::before, .b21ep *::after { box-sizing: border-box; }
.b21ep[data-kind="board"] { --ep-bg: var(--toolbar-bg, #fff); --ep-solid: var(--surface, #fff); --ep-text: var(--text, #1f2937); --ep-muted: var(--muted, #6b7280);
  --ep-border: var(--border, #e5e7eb); --ep-field: var(--surface, #fff); --ep-hover: var(--hover-bg, #f3f4f6); --ep-press: var(--active-bg, #eff6ff);
  --ep-accent: var(--primary, #2563eb); --ep-accent-soft: var(--active-bg, #eff6ff); font-family: inherit;
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.b21ep[data-kind="page"] { --ep-bg: var(--b21-bg, #fff); --ep-solid: var(--b21-bg, #fff); --ep-text: var(--b21-text, #1f2937); --ep-muted: var(--b21-muted, #6b7280);
  --ep-border: var(--b21-border, #e5e7eb); --ep-field: var(--b21-surface, #f9fafb); --ep-hover: var(--b21-surface-2, #f3f4f6); --ep-press: var(--b21-accent-soft, #eff6ff);
  --ep-accent: var(--b21-accent, #2563eb); --ep-accent-soft: var(--b21-accent-soft, #eff6ff); font-family: var(--b21-font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif); }
.b21ep:focus { outline: none; }
.b21ep svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }
.b21ep-in { animation: b21ep-pop .14s ease-out; }
@keyframes b21ep-pop { from { transform: scale(.97); opacity: 0; } to { transform: none; opacity: 1; } }
.b21ep-top { flex: none; display: flex; gap: 8px; align-items: center; padding: var(--pad) var(--pad) 6px; }
.b21ep-search { position: relative; flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 8px; height: var(--bar); padding: 0 6px 0 16px; border-radius: 999px; background: var(--ep-field); box-shadow: inset 0 0 0 1px var(--ep-border); }
.b21ep-search:focus-within { box-shadow: inset 0 0 0 2px var(--ep-accent); }
.b21ep-search > svg { width: 22px; height: 22px; color: var(--ep-muted); }
.b21ep-search input { flex: 1 1 auto; min-width: 0; height: 100%; margin: 0; padding: 0; border: 0; outline: none; background: transparent; color: var(--ep-text); font: inherit; font-size: 18px; -webkit-appearance: none; appearance: none; }
.b21ep-search input::placeholder { color: var(--ep-muted); opacity: 1; }
.b21ep-search input::-webkit-search-cancel-button, .b21ep-search input::-webkit-search-decoration { -webkit-appearance: none; display: none; }
.b21ep-clear { flex: none; position: relative; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 999px; background: none; display: grid; place-items: center; color: var(--ep-muted); cursor: pointer; }
.b21ep-clear::after { content: ""; position: absolute; inset: -8px; }
.b21ep-clear[hidden] { display: none; }
.b21ep-clear svg { width: 20px; height: 20px; }
.b21ep-btn { flex: none; width: var(--bar); height: var(--bar); padding: 0; border: 0; border-radius: 999px; background: var(--ep-field); box-shadow: inset 0 0 0 1px var(--ep-border); display: grid; place-items: center; color: var(--ep-muted); cursor: pointer; }
.b21ep-btn svg { width: 22px; height: 22px; }
.b21ep-btn[aria-expanded="true"] { box-shadow: inset 0 0 0 2px var(--ep-accent); background: var(--ep-accent-soft); }
.b21ep-tonebtn { font-size: 28px; line-height: 1; font-family: ${EMOJI_FONT}; }
.b21ep-tones { flex: none; display: flex; flex-wrap: wrap; gap: 4px; padding: 0 var(--pad) 6px; }
.b21ep-tones[hidden] { display: none; }
.b21ep-tone { width: var(--cell); height: var(--cell); padding: 0; border: 0; border-radius: 14px; background: none; font-size: calc(var(--glyph) * .9); line-height: 1; font-family: ${EMOJI_FONT}; display: grid; place-items: center; cursor: pointer; }
.b21ep-tone[aria-checked="true"] { background: var(--ep-accent-soft); box-shadow: inset 0 0 0 2px var(--ep-accent); }
.b21ep-tabs { flex: none; display: flex; padding: 0; border-bottom: 1px solid var(--ep-border); overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; }
.b21ep-tabs::-webkit-scrollbar { display: none; }
/* Tab words 14 px and headings 15 px, as the board's menus are (12 on a Chromebook at Size 80%). */
.b21ep-tab { position: relative; flex: 1 0 auto; min-width: 56px; height: var(--tabh); padding: 0 3px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; border: 0; border-radius: 10px 10px 0 0; background: none; color: var(--ep-muted); font-weight: 600; font-size: 14px; line-height: 1.1; letter-spacing: -.02em; white-space: nowrap; cursor: pointer; }
.b21ep-tab svg { width: 22px; height: 22px; }
.b21ep-tab[aria-selected="true"] { color: var(--ep-accent); }
.b21ep-tab[aria-selected="true"]::after { content: ""; position: absolute; left: 8px; right: 8px; bottom: 0; height: 3px; border-radius: 3px 3px 0 0; background: var(--ep-accent); }
.b21ep-body { position: relative; flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; padding: 2px var(--pad) var(--pad); scrollbar-width: thin; }
.b21ep-h { display: flex; align-items: center; gap: 6px; margin: 0; padding: 12px 6px 4px; font-weight: 700; font-size: 15px; line-height: 1.2; color: var(--ep-muted); }
.b21ep-h svg { width: 16px; height: 16px; }
.b21ep-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--cell), 1fr)); }
.b21ep-cell { position: relative; min-width: var(--cell); height: var(--cell); padding: 0; border: 0; border-radius: 12px; background: none; display: grid; place-items: center; font-size: var(--glyph); line-height: 1; font-family: ${EMOJI_FONT}; cursor: pointer; }
/* The emoji the widget has now: a soft fill and a dot. The keyboard's place: a strong ring. Enter in search: a dashed ring. */
.b21ep-cell.on { background: var(--ep-accent-soft); }
.b21ep-cell.on::after { content: ""; position: absolute; left: 50%; bottom: 4px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: var(--ep-accent); }
.b21ep-cell.hit { background: var(--ep-accent-soft); outline: 2px dashed var(--ep-accent); outline-offset: -4px; }
.b21ep-cell:active { background: var(--ep-press); }
@media (hover: hover) { .b21ep-cell:hover, .b21ep-tone:hover, .b21ep-tab:hover, .b21ep-clear:hover { background: var(--ep-hover); } }
.b21ep-tab:focus-visible, .b21ep-cell:focus-visible, .b21ep-tone:focus-visible, .b21ep-btn:focus-visible, .b21ep-clear:focus-visible { outline: 3px solid var(--ep-accent); outline-offset: -3px; }
.b21ep-none { padding: 26px 16px; text-align: center; color: var(--ep-muted); font-size: 16px; }
.b21ep-foot { flex: none; height: var(--foot); display: flex; align-items: center; gap: 14px; min-width: 0; padding: 0 18px; border-top: 1px solid var(--ep-border); }
.b21ep-foot .big { flex: none; min-width: 1.15em; text-align: center; font-size: 46px; line-height: 1; font-family: ${EMOJI_FONT}; }
.b21ep-foot .nm { min-width: 0; font-weight: 700; font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.b21ep.compact .b21ep-foot { display: none; }
.b21ep-bubble { position: absolute; z-index: 5; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 12px 8px; border-radius: 18px; background: var(--ep-solid); color: var(--ep-text); box-shadow: 0 10px 28px rgba(0, 0, 0, .28), 0 0 0 1px var(--ep-border); }
.b21ep-bubble[hidden] { display: none; }
.b21ep-bubble .big { font-size: calc(var(--glyph) * 2); line-height: 1; font-family: ${EMOJI_FONT}; }
.b21ep-bubble .nm { max-width: 200px; font-weight: 700; font-size: 16px; line-height: 1.2; text-align: center; }
.b21ep-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* The keyboard's ring after keys only: the open's, or one in the picker. (Where the board opens it for a widget, the
   browser can't tell how it was opened.) */
.b21ep-keys :is(.b21ep-tab, .b21ep-cell, .b21ep-tone, .b21ep-btn, .b21ep-clear):focus { outline: 3px solid var(--ep-accent); outline-offset: -3px; }
.b21ep-pointer :is(.b21ep-tab, .b21ep-cell, .b21ep-tone, .b21ep-btn, .b21ep-clear):focus-visible { outline: none; }
/* Tab words that don't fit: closer and smaller, then pictures only. In the page, closer only, never smaller than the
   board's. */
.b21ep-tight .b21ep-tab { min-width: 0; padding: 0 1px; font-size: 12px; letter-spacing: -.03em; }
.b21ep[data-kind="page"].b21ep-tight .b21ep-tab { font-size: 14px; }
.b21ep-icons .b21ep-tab span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.b21ep-icons .b21ep-tab svg { width: 26px; height: 26px; }
/* In the page, filling it: a panel, as the window's own. Below an app's name tab, its top corners stay round. */
.b21ep-fill > .b21ep { border-radius: 0; box-shadow: none; }
.b21ep-fill.b21ep-below > .b21ep { border-radius: 16px 16px 0 0; box-shadow: 0 0 0 1px var(--ep-border); }
@media (prefers-reduced-motion: reduce) { .b21ep-in { animation: none; } }
`;

  function h(tag, attrs, kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'html') el.innerHTML = v; else if (k === 'text') el.textContent = v; else el.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(x => { if (x != null) el.append(x); });
    return el;
  }

  // ---------------------------------------------------------------- The picker
  // Focus starts on the grid, never the search box, so no touch keyboard pops up.
  let seq = 0;
  function open(o) {
    const lang = LANGS.indexOf(o.lang) >= 0 ? o.lang : 'en', li = LANGS.indexOf(lang), locale = o.locale || LOCALES[lang];
    const W = o.words || {};
    let rules = null;
    const t = (k, n) => {
      let v = W[k];
      if (v && typeof v === 'object') { try { rules = rules || new Intl.PluralRules(LOCALES[lang]); v = v[rules.select(n)] || v.other; } catch (e) { v = v.other; } }
      v = typeof v === 'string' && v ? v : k;
      return n == null ? v : v.replace('{n}', Number(n).toLocaleString('en-US'));
    };
    const cap = s => (s ? s.charAt(0).toLocaleUpperCase(locale) + s.slice(1) : s);
    const nameOf = ch => {
      const e = entryOf(ch);
      if (!e) return '';
      const n = cap((e.cn && e.cn[li]) || e.name[li] || e.name[0]);
      const k = TONES.findIndex(x => ch.includes(x));
      if (k < 0) return n;
      const tn = t('tone' + (k + 1));
      return n + ', ' + tn.charAt(0).toLocaleLowerCase(locale) + tn.slice(1);
    };

    // given: the search box holds only the words the widget gave (o.search), as if selected, so a key replaces them.
    const P = { tab: 0, q: '', given: false, toneOpen: false, closed: false, quiet: true, ready: false, tone: toneNow(), recent: recent() };
    const uid = 'b21ep' + (++seq);
    const value = typeof o.value === 'string' && o.value ? o.value : null;
    const given = typeof o.search === 'string' ? o.search.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    const tabsEl = h('div', { class: 'b21ep-tabs', role: 'tablist', 'aria-label': t('title') });
    const input = h('input', { type: 'search', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: t('search'), 'aria-label': t('search') });
    const clear = h('button', { type: 'button', class: 'b21ep-clear', 'aria-label': t('clear'), title: t('clear'), html: svg('close'), hidden: true });
    const toneBtn = h('button', { type: 'button', class: 'b21ep-btn b21ep-tonebtn', 'aria-label': t('tone'), title: t('tone'), 'aria-expanded': 'false' });
    const closeBtn = h('button', { type: 'button', class: 'b21ep-btn b21ep-close', 'aria-label': t('close'), title: t('close'), html: svg('close') });
    const searchBox = h('label', { class: 'b21ep-search', html: svg('search') }, [input, clear]);
    const tonesEl = h('div', { class: 'b21ep-tones', role: 'radiogroup', 'aria-label': t('tone'), hidden: true });
    const body = h('div', { class: 'b21ep-body', id: uid + '-body' });
    const foot = h('div', { class: 'b21ep-foot', 'aria-hidden': 'true' }, [h('span', { class: 'big' }), h('span', { class: 'nm' })]);
    const bubble = h('div', { class: 'b21ep-bubble', hidden: true, 'aria-hidden': 'true' }, [h('span', { class: 'big' }), h('span', { class: 'nm' })]);
    const live = h('div', { class: 'b21ep-sr', 'aria-live': 'polite' });
    // (o.calm: Reduce motion is on, as the board or the SDK says; the device's own setting counts too)
    const reduce = o.calm === true || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const root = h('div', { class: 'b21ep' + (reduce ? '' : ' b21ep-in'), 'data-kind': o.kind === 'board' ? 'board' : 'page', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title || t('title'), lang: { en: 'en-US', es: 'es-US', ru: 'ru', uk: 'uk' }[lang], translate: 'no', tabindex: '-1' },
      [h('div', { class: 'b21ep-top' }, [searchBox, toneBtn, closeBtn]), tonesEl, tabsEl, body, foot, bubble, live]);
    root.addEventListener('animationend', () => root.classList.remove('b21ep-in'), { once: true });
    // The keyboard's ring shows after keys, the open's or one in it, and not after a mouse, a finger, or a pen.
    const keys = on => { root.classList.toggle('b21ep-keys', on); root.classList.toggle('b21ep-pointer', !on); };
    keys(o.keyboard === true);
    root.addEventListener('pointerdown', () => keys(false), true);
    const where = o.mount.getRootNode ? o.mount.getRootNode() : document;
    if (!where.querySelector || !where.querySelector('style[data-b21ep]')) {
      const st = h('style', { 'data-b21ep': '' }); st.textContent = CSS;
      (where.head || where).appendChild(st);
    }
    const active = () => (where.activeElement !== undefined ? where.activeElement : document.activeElement);
    const $$ = sel => Array.from(root.querySelectorAll(sel));

    // Tabs: a picture and a word each.
    TABS.forEach((k, i) => tabsEl.append(h('button', { type: 'button', class: 'b21ep-tab', role: 'tab', id: uid + '-tab' + i, 'aria-controls': uid + '-body', 'aria-selected': String(i === P.tab), tabindex: i === P.tab ? '0' : '-1', 'data-i': i, html: svg(k) }, [h('span', { text: t('tab.' + k) })])));
    function markTabs() {
      Array.from(tabsEl.children).forEach((b, j) => { b.setAttribute('aria-selected', String(!P.q && j === P.tab)); b.tabIndex = j === P.tab ? 0 : -1; });
      if (P.q) { body.setAttribute('role', 'region'); body.removeAttribute('aria-labelledby'); body.setAttribute('aria-label', t('results')); }
      else { body.setAttribute('role', 'tabpanel'); body.removeAttribute('aria-label'); body.setAttribute('aria-labelledby', uid + '-tab' + P.tab); }
    }
    function setTab(i, focus) {
      P.tab = i;
      const tb = tabsEl.children[i];
      tb.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus) tb.focus();
      if (P.q) { P.q = ''; P.given = false; input.value = ''; clear.hidden = true; }
      draw();
      body.scrollTop = 0;
    }
    function clearSearch() { input.value = ''; P.q = ''; P.given = false; clear.hidden = true; draw(); body.scrollTop = 0; input.focus(); }
    tabsEl.addEventListener('click', e => { const b = e.target.closest('.b21ep-tab'); if (b) setTab(+b.dataset.i); });

    // Skin tone: six hands. The choice sticks for every widget on this device.
    const hand = k => (BY.get('✋') ? toned(BY.get('✋'), k) : '✋');
    function drawTones() {
      toneBtn.textContent = hand(P.tone);
      tonesEl.replaceChildren(...[0, 1, 2, 3, 4, 5].map(k => h('button', { type: 'button', class: 'b21ep-tone', role: 'radio', 'aria-checked': String(k === P.tone), tabindex: k === P.tone ? '0' : '-1', 'aria-label': t('tone' + k), title: t('tone' + k), 'data-k': k, text: hand(k) })));
    }
    function setToneOpen(on) {
      P.toneOpen = on; tonesEl.hidden = !on; toneBtn.setAttribute('aria-expanded', String(on));
      if (on) { const b = tonesEl.querySelector('[aria-checked="true"]'); if (b) b.focus(); }
      fit();
    }
    toneBtn.addEventListener('click', () => { if (P.ready) setToneOpen(!P.toneOpen); });
    tonesEl.addEventListener('click', e => {
      const b = e.target.closest('.b21ep-tone');
      if (!b) return;
      P.tone = +b.dataset.k; store.set(TONE_KEY, P.tone);
      drawTones(); setToneOpen(false); draw(); toneBtn.focus();
    });

    // The grid.
    let cur = null;   // the cell with tabindex 0
    const cell = ch => h('button', { type: 'button', class: 'b21ep-cell' + (ch === value ? ' on' : ''), 'data-ch': ch, 'aria-label': nameOf(ch) || ch, 'aria-current': ch === value ? 'true' : null, tabindex: '-1', text: ch });
    const grid = list => h('div', { class: 'b21ep-grid', role: 'group' }, list.map(cell));
    const heading = (text, icon) => h('div', { class: 'b21ep-h', role: 'heading', 'aria-level': '3', html: icon ? svg(icon) : '' }, [h('span', { text })]);
    function cols() { const c = parseFloat(getComputedStyle(root).getPropertyValue('--cell')) || 60; return Math.max(1, Math.floor((body.clientWidth - 16) / c)); }
    function draw() {
      if (!P.ready) return;
      const parts = [];
      if (P.q) {
        const r = search(P.q, li, P.tone);
        if (r.length) parts.push(grid(r));
        else parts.push(h('div', { class: 'b21ep-none', text: t('none') }));
        live.textContent = t('found', r.length);
      } else if (P.tab === 0) {
        const rec = P.recent.filter(ch => { const e = entryOf(ch); return !!e && shows(e); }).slice(0, cols() * 2);
        if (rec.length) parts.push(h('div', { role: 'group', 'aria-label': t('recent') }, [heading(t('recent'), 'recent'), grid(rec)]));
        SECS.forEach(s => parts.push(h('div', { role: 'group', 'aria-label': t('group.' + s) }, [heading(t('group.' + s)), grid(SCHOOL[s].filter(shows).map(e => toned(e, P.tone)))])));
      } else {
        parts.push(grid(E.filter(e => e.tab === P.tab && shows(e)).map(e => toned(e, P.tone))));
      }
      body.replaceChildren(...parts);
      markTabs();
      const cells = $$('.b21ep-cell');
      cur = ((!P.q || P.given) && cells.find(c => c.classList.contains('on'))) || cells[0] || null;
      if (cur) cur.tabIndex = 0;
      if (P.q && cells[0]) cells[0].classList.add('hit');   // (what Enter in the search box picks)
      preview(null);
    }
    // The preview row: the emoji under the mouse or the keyboard, else the first search result, else the current one,
    // else the first in the list.
    function preview(ch) {
      // (With the widget's words, it names the widget's emoji when they find it, since the keyboard starts there.)
      const c0 = (P.given && body.querySelector('.b21ep-cell.on')) || body.querySelector('.b21ep-cell');
      const show = ch || (P.q ? (c0 ? c0.dataset.ch : '') : value || (c0 ? c0.dataset.ch : ''));
      foot.firstChild.textContent = show; foot.lastChild.textContent = show ? nameOf(show) : '';
    }
    function setCur(c, focus) {
      if (!c) return;
      if (cur && cur !== c) cur.tabIndex = -1;
      cur = c; c.tabIndex = 0;
      if (focus) { c.focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); }
    }
    function pick(ch) {
      if (P.closed || !ch) return;
      remember(ch);
      close(ch, 'pick');
    }
    body.addEventListener('click', e => { const c = e.target.closest('.b21ep-cell'); if (c) pick(c.dataset.ch); });
    body.addEventListener('pointerover', e => { const c = e.target.closest('.b21ep-cell'); if (c && e.pointerType === 'mouse') preview(c.dataset.ch); });
    body.addEventListener('pointerleave', () => { const a = active(); preview(a && a.dataset ? a.dataset.ch : null); });
    // From the keyboard: the preview row, or the bubble where there's no room for the row.
    body.addEventListener('focusin', e => {
      const c = e.target.closest('.b21ep-cell');
      if (!c) return;
      const hit = body.querySelector('.b21ep-cell.hit');
      if (hit) hit.classList.remove('hit');
      setCur(c);
      if (!P.quiet) { preview(c.dataset.ch); if (root.classList.contains('compact') && root.classList.contains('b21ep-keys')) showBubble(c); }
    });
    body.addEventListener('focusout', () => { if (!pressed) bubble.hidden = true; });
    // Under a finger or a pen: a bigger preview above the target, with its name. It goes when the finger lifts.
    let pressed = null;
    body.addEventListener('pointerdown', e => {
      const c = e.target.closest('.b21ep-cell');
      if (!c || e.pointerType === 'mouse') return;
      pressed = c; showBubble(c); preview(c.dataset.ch);
    });
    const hide = () => { pressed = null; bubble.hidden = true; };
    ['pointerup', 'pointercancel'].forEach(ev => body.addEventListener(ev, hide));
    body.addEventListener('scroll', hide, { passive: true });
    function showBubble(c) {
      const rr = root.getBoundingClientRect(), cr = c.getBoundingClientRect(), z = rr.width / root.offsetWidth || 1;
      bubble.firstChild.textContent = c.dataset.ch; bubble.lastChild.textContent = nameOf(c.dataset.ch);
      bubble.hidden = false;
      const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
      const cx = (cr.left - rr.left + cr.width / 2) / z, top = (cr.top - rr.top) / z;
      bubble.style.left = Math.max(4, Math.min(root.offsetWidth - bw - 4, cx - bw / 2)) + 'px';
      bubble.style.top = Math.max(4, top - bh - 6) + 'px';
    }

    // Search as you type.
    input.addEventListener('input', () => { P.given = false; P.q = input.value.trim(); clear.hidden = !input.value; draw(); body.scrollTop = 0; });
    // The widget's words act as selected: whatever is typed, pasted, or dropped replaces them, and a delete clears them.
    const put = text => { input.value = text; input.setSelectionRange(text.length, text.length); input.dispatchEvent(new Event('input')); };
    input.addEventListener('beforeinput', e => {
      if (!P.given || !e.inputType) return;
      if (e.inputType.startsWith('insert') && e.inputType !== 'insertCompositionText') { e.preventDefault(); put(String(e.data != null ? e.data : e.dataTransfer ? e.dataTransfer.getData('text/plain') : '').replace(/[\r\n]+/g, ' ')); }
      else if (e.inputType.startsWith('delete')) { e.preventDefault(); put(''); }
    });
    input.addEventListener('compositionstart', () => { if (P.given) { P.given = false; input.value = ''; } });
    input.addEventListener('focus', () => { if (P.given) input.select(); });
    // (A paste, a drop, or a long press in the search box is its own: the board or the page around never sees it.)
    ['paste', 'drop', 'contextmenu', 'copy', 'cut'].forEach(ev => input.addEventListener(ev, e => e.stopPropagation()));
    clear.addEventListener('click', clearSearch);
    closeBtn.addEventListener('click', () => close(null, 'key'));

    // Keys: arrows move, Enter picks, Escape closes, Tab stays inside, and typing goes to the search box.
    function move(dir) {
      const cells = $$('.b21ep-cell');
      if (!cells.length) return;
      const i = Math.max(0, cells.indexOf(cur));
      let to = null;
      if (dir === 'left') to = cells[i - 1];
      else if (dir === 'right') to = cells[i + 1];
      else if (dir === 'home') to = cells[0];
      else if (dir === 'end') to = cells[cells.length - 1];
      else {
        const c = cells[i], ct = c.offsetTop, cl = c.offsetLeft;
        const rows = dir === 'down' || dir === 'pgdn' ? cells.filter(x => x.offsetTop > ct + 2) : cells.filter(x => x.offsetTop < ct - 2);
        if (rows.length) {
          let target = dir === 'down' ? Math.min(...rows.map(x => x.offsetTop)) : dir === 'up' ? Math.max(...rows.map(x => x.offsetTop)) : null;
          if (target == null) {   // (a page: as many rows as show)
            const step = Math.max(c.offsetHeight, body.clientHeight - c.offsetHeight);
            const want = dir === 'pgdn' ? ct + step : ct - step;
            const tops = [...new Set(rows.map(x => x.offsetTop))];
            target = tops.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
          }
          const row = rows.filter(x => x.offsetTop === target);
          to = row.reduce((a, b) => (Math.abs(b.offsetLeft - cl) < Math.abs(a.offsetLeft - cl) ? b : a));
        } else if (dir === 'up') { tabsEl.children[P.tab].focus(); return; }
      }
      if (to) setCur(to, true);
    }
    const focusables = () => [input, clear.hidden ? null : clear, toneBtn, closeBtn, P.toneOpen ? tonesEl.querySelector('.b21ep-tone[tabindex="0"]') : null, tabsEl.children[P.tab], cur].filter(Boolean);
    root.addEventListener('keydown', e => {
      e.stopPropagation();   // (the board's own keys, and the SDK's Escape, never act while it's open)
      if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) keys(true);
      const tg = e.composedPath ? e.composedPath()[0] : e.target;
      // Escape: the skin tones first, then a search with words typed in it, then the picker. The widget's own words
      // close it at once.
      if (e.key === 'Escape') { e.preventDefault(); if (P.toneOpen) { setToneOpen(false); toneBtn.focus(); } else if (input.value && !P.given) clearSearch(); else close(null, 'key'); return; }
      if (e.key === 'Tab') {
        const f = focusables(), i = f.indexOf(active());
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
        return;
      }
      if (tg === input) {
        if (P.given && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) P.given = false;   // (editing the words)
        if (e.key === 'ArrowDown') { e.preventDefault(); if (cur) setCur(cur, true); }
        else if (e.key === 'Enter') { e.preventDefault(); const c = body.querySelector('.b21ep-cell'); if (c && P.q) pick(c.dataset.ch); }
        return;
      }
      const cls = tg && tg.classList;
      if (!cls) return;
      if (cls.contains('b21ep-cell')) {
        const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Home: 'home', End: 'end', PageDown: 'pgdn', PageUp: 'pgup' };
        if (map[e.key]) { e.preventDefault(); move(map[e.key]); return; }
      }
      if (cls.contains('b21ep-tab')) {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) { e.preventDefault(); setTab((P.tab + d + TABS.length) % TABS.length, true); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); if (cur) setCur(cur, true); return; }
        if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); setTab(e.key === 'Home' ? 0 : TABS.length - 1, true); return; }
      }
      if (cls.contains('b21ep-tone')) {
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
        if (d) { e.preventDefault(); const all = $$('.b21ep-tone'), i = (all.indexOf(tg) + d + 6) % 6; all.forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; }); all[i].focus(); return; }
      }
      if (P.ready && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
        e.preventDefault();
        input.focus(); input.value = P.given ? e.key : input.value + e.key; input.dispatchEvent(new Event('input'));
      }
    });

    // A short picker hides its preview row, so the grid keeps room. Tab words that don't fit get smaller, and if they
    // still don't, only the pictures show, each with its word as its name and tooltip.
    function fit() {
      root.classList.toggle('compact', root.clientHeight > 0 && root.clientHeight < 400);
      root.classList.remove('b21ep-tight', 'b21ep-icons');
      const over = () => tabsEl.clientWidth > 0 && tabsEl.scrollWidth > tabsEl.clientWidth + 1;
      if (over()) { root.classList.add('b21ep-tight'); if (over()) root.classList.add('b21ep-icons'); }
      const icons = root.classList.contains('b21ep-icons');
      Array.from(tabsEl.children).forEach(b => { if (icons) b.title = b.textContent; else b.removeAttribute('title'); });
    }
    function close(ch, how) {
      if (P.closed) return;
      P.closed = true;
      hide();
      root.remove();
      o.done(ch || null, how || 'key');
    }
    o.mount.append(root);
    fit();
    root.focus({ preventScroll: true });
    const start = () => {
      if (P.closed) return;
      P.ready = true;
      if (given && search(given, li, P.tone).length) { input.value = given; P.q = given; P.given = true; clear.hidden = false; }
      drawTones(); fit(); draw();
      requestAnimationFrame(() => { if (!P.closed) { fit(); if (P.tab === 0 && P.recent.length) draw(); if (root.contains(active()) || active() === root || !active() || active() === document.body) setCur(cur, true); P.quiet = false; } });
    };
    load().then(start, () => { if (!P.closed) { body.replaceChildren(h('div', { class: 'b21ep-none', text: t('failed') })); foot.hidden = true; } });
    return { root, close, fit };
  }

  window.Board21Emoji = { version: 1, load, open, suggest, base: BASE };
})();
