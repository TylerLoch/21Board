// The Mini Browser's engine: which addresses it opens, its bookmarks, where a site's icon may be, and the view's math for
// Zoom and Crop. Plain functions, with no page, no words, and no colors in them, so the window can be redesigned without
// touching this file: self.B21Browser in the page, module.exports in Node (tests/mini-browser-engine.js).
// Nothing here changes what it's given. Each function returns a new list or a new view.
(function () {
  'use strict';
  const MAX_URL = 2000, MAX_BOOKMARKS = 60, MAX_NAME = 60;
  const num = (n, d) => Number.isFinite(n) ? n : d, clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // #region Addresses
  // The only way an address reaches the window's frame, a bookmark, or an icon. Two rules: https only, and never
  // 21Board's own pages. own: the hosts that are 21Board's, such as [location.hostname].
  // Returns { url }, or { why }: 'empty', 'scheme' (not a web address), 'own' (21Board itself), or 'bad' (not an address).
  // The browser's own parser decides. The patterns below only tell whether a scheme was typed.
  const bareHost = h => String(h || '').toLowerCase().replace(/\.+$/, '');
  function address(text, own) {
    if (typeof text !== 'string') return { why: 'empty' };
    const t = text.replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');   // (as the parser does)
    if (!t) return { why: 'empty' };
    if (t.length > MAX_URL) return { why: 'bad' };
    const port = /^[^\s/\\:?#@]+\.[^\s/\\:?#@]+:\d{1,5}(?=[/\\?#]|$)/.test(t);   // example.org:8443 is a host, not a scheme
    const scheme = port ? null : /^([a-z][a-z0-9+.-]*):/i.exec(t);
    if (scheme && !/^https?$/i.test(scheme[1])) return { why: 'scheme' };
    let u;
    try { u = new URL(scheme ? t : 'https://' + t.replace(/^[/\\]+/, '')); } catch (e) { return { why: 'bad' }; }
    if (u.protocol === 'http:') u.protocol = 'https:';
    if (u.protocol !== 'https:') return { why: 'scheme' };
    const host = bareHost(u.hostname);
    if ((Array.isArray(own) ? own : []).some(o => bareHost(o) && bareHost(o) === host)) return { why: 'own' };
    if (!host || host.split('.').some(p => !p) || (!scheme && !host.includes('.') && !host.startsWith('['))) return { why: 'bad' };   // (a word typed alone isn't a site)
    u.username = u.password = '';
    return u.href.length > MAX_URL ? { why: 'bad' } : { url: u.href };
  }
  // What makes two links the same page: not http or https, a www., or a last slash.
  function pageKey(url) {
    try { const u = new URL(url); return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search + u.hash; } catch (e) { return String(url); }
  }
  // #endregion

  // #region Bookmarks: [{ id, url, name, emoji? }]. emoji is a pick from the Symbol Picker, one of the teacher's own images
  // too. Without one, its tile shows the site's own icon.
  const tidy = s => typeof s === 'string' ? Array.from(s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAX_NAME).join('').trim() : '';
  const goodEmoji = s => typeof s === 'string' && s.trim() !== '' && s.length <= 40;
  const newId = () => Array.from({ length: 10 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');
  // A first name for a bookmark, from its site: en.wikipedia.org is Wikipedia.
  function nameOf(url) {
    let host = ''; try { host = new URL(url).hostname; } catch (e) { /* not an address */ }
    const parts = host.split('.').filter(Boolean);
    while (parts.length > 2 && /^(www\d?|m|[a-z]{2})$/.test(parts[0])) parts.shift();
    const s = parts[0] || tidy(url);
    return tidy(s.charAt(0).toUpperCase() + s.slice(1));
  }
  // The letter a tile shows while its icon loads, or when the site has none.
  function letterOf(b) { const m = /[\p{L}\p{N}]/u.exec(b && b.name || ''); return m ? m[0].toLocaleUpperCase() : '•'; }
  // Saved, synced, and imported bookmarks. A link the rules refuse stays in the list, so nothing is lost. It opens
  // nothing, since every tap goes through address().
  function readBookmarks(list) {
    const out = [], ids = new Set();
    for (const b of Array.isArray(list) ? list : []) {
      if (out.length >= MAX_BOOKMARKS) break;
      if (!b || typeof b !== 'object' || typeof b.url !== 'string' || !b.url.trim() || b.url.length > MAX_URL) continue;
      let id = typeof b.id === 'string' && /^[A-Za-z0-9]{1,40}$/.test(b.id) ? b.id : '';
      while (!id || ids.has(id)) id = newId();
      ids.add(id);
      const o = { id, url: b.url.trim(), name: tidy(b.name) || nameOf(b.url.trim()) };
      if (goodEmoji(b.emoji)) o.emoji = b.emoji;
      out.push(o);
    }
    return out;
  }
  const findBookmark = (list, url) => { const k = pageKey(url); return list.findIndex(b => pageKey(b.url) === k); };
  // add and edit return { ok, list }, with at (where it is), or why: address()'s, 'same' (at says which has it), or 'full'.
  function addBookmark(list, b, own, makeId) {
    const a = address(b && b.url, own);
    if (!a.url) return { ok: false, why: a.why, list };
    const at = findBookmark(list, a.url);
    if (at >= 0) return { ok: false, why: 'same', at, list };
    if (list.length >= MAX_BOOKMARKS) return { ok: false, why: 'full', list };
    const o = { id: (makeId || newId)(), url: a.url, name: tidy(b.name) || nameOf(a.url) };
    if (goodEmoji(b.emoji)) o.emoji = b.emoji;
    return { ok: true, at: list.length, list: list.concat(o) };
  }
  function editBookmark(list, id, change, own) {
    const i = list.findIndex(b => b.id === id);
    if (i < 0) return { ok: false, why: 'gone', list };
    const o = Object.assign({}, list[i]);
    if ('url' in change) {
      const a = address(change.url, own);
      if (!a.url) return { ok: false, why: a.why, list };
      const at = findBookmark(list, a.url);
      if (at >= 0 && at !== i) return { ok: false, why: 'same', at, list };
      o.url = a.url;
    }
    if ('name' in change) o.name = tidy(change.name) || nameOf(o.url);
    if ('emoji' in change) { if (goodEmoji(change.emoji)) o.emoji = change.emoji; else delete o.emoji; }
    return { ok: true, at: i, list: list.map((b, j) => j === i ? o : b) };
  }
  function moveBookmark(list, id, to) {
    const i = list.findIndex(b => b.id === id);
    if (i < 0) return list;
    const out = list.slice(), [b] = out.splice(i, 1);
    out.splice(Math.max(0, Math.min(out.length, to)), 0, b);
    return out;
  }
  const removeBookmark = (list, id) => list.filter(b => b.id !== id);
  // Where a site's icon may be, best first: the big one it keeps for phones, then its small one. Only ever from the site
  // itself. An icon service would learn every bookmark.
  function iconUrls(url, own) {
    const a = address(url, own);
    return a.url ? ['/apple-touch-icon.png', '/favicon.ico'].map(p => new URL(p, a.url).href) : [];
  }
  // How big to draw an icon that loaded, w × h, in a space of box pixels: never past twice its own size, so a small one
  // isn't a blur. 0 for one that's no icon, such as the 1 × 1 picture some sites answer with. Then try the next.
  const iconSize = (w, h, box) => { const n = Math.min(num(w, 0), num(h, 0)); return n < 16 ? 0 : Math.min(box, n * 2); };
  // #endregion

  // #region The view: what part of the site the window shows, and how big.
  // { pw, ph } the frame the site is laid out in, in its own pixels. { w, h } the window. s: the scale. { x, y } the
  // page's point at the window's top left. { bw, bh } the frame's size before zooming out gives the site more room.
  const MIN_SCALE = 0.25, MAX_SCALE = 5, MIN_SEE = 40, MIN_WIDTH = 320, MAX_WIDTH = 4000, USUAL_WIDTH = 1280;
  const STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  const scaled = s => clamp(num(s, 1), MIN_SCALE, MAX_SCALE);
  const grown = s => clamp(num(s, 1), 0.02, 60);   // a resize's: only the zoom has the limits above, so a crop fills any window
  const sizeOf = z => ({ w: clamp(num(z && z.w, 1), 1, 20000), h: clamp(num(z && z.h, 1), 1, 20000) });
  // Every view passes through here: the frame always fills the window, and the window never leaves the frame.
  function hold(v) {
    const pw = Math.max(v.bw, v.w / v.s), ph = Math.max(v.bh, v.h / v.s);
    return { pw, ph, w: v.w, h: v.h, s: v.s, x: clamp(v.x, 0, pw - v.w / v.s), y: clamp(v.y, 0, ph - v.h / v.s), bw: v.bw, bh: v.bh };
  }
  // The view before any zoom or crop. how: 'window' (the site is as wide as the window), 'width' (the site keeps one width
  // and scales to the window), or 'both' (as wide as the window, and never narrower than width: below it, it scales).
  // reach: how many windows tall the frame is, so a drag can go further down the page. 1 unless it's being tried.
  function fit(win, o) {
    const z = sizeOf(win), how = o && o.how, width = clamp(num(o && o.width, USUAL_WIDTH), MIN_WIDTH, MAX_WIDTH), reach = clamp(num(o && o.reach, 1), 1, 10);
    const s = how === 'width' || (how === 'both' && z.w < width) ? scaled(z.w / width) : 1;
    return hold({ w: z.w, h: z.h, s, x: 0, y: 0, bw: z.w / s, bh: z.h / s * reach });
  }
  // The scale, keeping the page's point under (px, py) in the window where it is.
  function zoomTo(v, scale, px, py) {
    const s = scaled(num(scale, v.s)), x = num(px, v.w / 2), y = num(py, v.h / 2);
    return hold(Object.assign({}, v, { s, x: v.x + x / v.s - x / s, y: v.y + y / v.s - y / s }));
  }
  // + (dir 1) and - (dir -1): the next step up or down.
  function zoomStep(v, dir, px, py) {
    const next = dir > 0 ? STEPS.find(s => s > v.s + 1e-6) : STEPS.slice().reverse().find(s => s < v.s - 1e-6);
    return next ? zoomTo(v, next, px, py) : v;   // (past the last step, nothing: a crop that fills a big window can be there)
  }
  // The slider, 0 to 1. Each part of it multiplies the scale by the same amount, so it feels even.
  const sliderToScale = t => t <= 0 ? MIN_SCALE : t >= 1 ? MAX_SCALE : MIN_SCALE * Math.pow(MAX_SCALE / MIN_SCALE, t);
  const scaleToSlider = s => Math.log(scaled(s) / MIN_SCALE) / Math.log(MAX_SCALE / MIN_SCALE);
  // A drag, in window pixels.
  const pan = (v, dx, dy) => hold(Object.assign({}, v, { x: v.x - num(dx, 0) / v.s, y: v.y - num(dy, 0) / v.s }));
  // Two fingers, from [[x, y], [x, y]] to the same. The page follows the point between them.
  function pinch(v, from, to) {
    const mid = f => [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2], far = f => Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]);
    const a = mid(from), b = mid(to), d = far(from), s = scaled(d < 1 ? v.s : v.s * far(to) / d);
    return hold(Object.assign({}, v, { s, x: v.x + a[0] / v.s - b[0] / s, y: v.y + a[1] / v.s - b[1] / s }));
  }
  // The window's new size in Zoom mode, or after a crop: the page scales with it, as a picture does. Give it the view from
  // when the resize began, not the last one, so passing a limit and coming back changes nothing.
  function scaleWith(v, win) {
    const z = sizeOf(win);
    return hold(Object.assign({}, v, { w: z.w, h: z.h, s: grown(v.s * z.w / v.w) }));
  }
  // The same for a window of another shape, such as one that fills the board. Returns { view, box }: box is where the
  // view goes in the window, { x, y, w, h }. A crop keeps its shape, in the middle, and nothing else of the page shows.
  // A zoomed page fills the window, and more of it shows on the longer side.
  function place(v, win, cropped) {
    const z = sizeOf(win), k = Math.min(z.w / v.w, z.h / v.h), full = { x: 0, y: 0, w: z.w, h: z.h };
    if (!cropped) return { view: hold(Object.assign({}, v, { w: z.w, h: z.h, s: grown(v.s * k) })), box: full };
    const w = v.w * k, h = v.h * k;
    if (z.w - w < 2 && z.h - h < 2) return { view: scaleWith(v, z), box: full };   // (the board rounds sizes to whole pixels)
    return { view: scaleWith(v, { w, h }), box: { x: (z.w - w) / 2, y: (z.h - h) / 2, w, h } };
  }
  // Crop. The page stays still on the screen while the window's edges move over it. startCrop keeps the site's layout as
  // it is. crop takes how far each edge has moved since then, right and down, in window pixels: { l, t, r, b }.
  const startCrop = v => hold(Object.assign({}, v, { bw: v.pw, bh: v.ph }));
  // The window's size changed in Crop, and no edge was dragged: the same scale and top left, with more or less of the page.
  const cropTo = (v, win) => { const z = sizeOf(win); return hold(Object.assign({}, v, { w: z.w, h: z.h })); };
  // How far out each edge can go before the page ends.
  const cropRoom = v => ({ l: Math.max(0, v.x * v.s), t: Math.max(0, v.y * v.s), r: Math.max(0, (v.pw - v.x) * v.s - v.w), b: Math.max(0, (v.ph - v.y) * v.s - v.h) });
  function crop(v, by) {
    const room = cropRoom(v), side = (lo, hi, size, roomLo, roomHi) => {
      const least = Math.min(MIN_SEE, size), b = clamp(num(hi, 0), least - size, roomHi);
      return [clamp(num(lo, 0), -roomLo, size + b - least), b];
    };
    const [l, r] = side(by.l, by.r, v.w, room.l, room.r), [t, b] = side(by.t, by.b, v.h, room.t, room.b);
    return hold(Object.assign({}, v, { w: v.w - l + r, h: v.h - t + b, x: v.x + l / v.s, y: v.y + t / v.s }));
  }
  const shape = v => v.w / v.h;   // the window keeps this after a crop
  // Saved as the part of the page that shows, in the page's own pixels, so it's the same on a screen of any size.
  const round = n => Math.round(n * 100) / 100;
  const saveView = v => ({ pw: round(v.pw), ph: round(v.ph), x: round(v.x), y: round(v.y), w: round(v.w / v.s), h: round(v.h / v.s) });
  function readView(o, win) {
    if (!o || typeof o !== 'object' || !['pw', 'ph', 'x', 'y', 'w', 'h'].every(k => Number.isFinite(o[k])) || !(o.w >= 1 && o.h >= 1 && o.pw >= 1 && o.ph >= 1 && o.pw <= 80000 && o.ph <= 200000 && o.w <= o.pw + 1 && o.h <= o.ph + 1)) return null;
    const z = sizeOf(win);
    return hold({ w: z.w, h: z.h, s: grown(z.w / o.w), x: o.x, y: o.y, bw: o.pw, bh: o.ph });
  }
  // How to draw the frame, with transform-origin 0 0 inside a box the window's size.
  function css(v) {
    const f = n => String(+n.toFixed(3) || 0);
    return { width: f(v.pw) + 'px', height: f(v.ph) + 'px', transform: v.s === 1 && !v.x && !v.y ? 'none' : `translate(${f(-v.x * v.s)}px, ${f(-v.y * v.s)}px) scale(${f(v.s)})` };
  }
  // #endregion

  const Browser = { MAX_URL, MAX_BOOKMARKS, MAX_NAME, address, nameOf, letterOf, readBookmarks, findBookmark, addBookmark, editBookmark, moveBookmark, removeBookmark, iconUrls, iconSize,
    MIN_SCALE, MAX_SCALE, MIN_SEE, STEPS, fit, zoomTo, zoomStep, sliderToScale, scaleToSlider, pan, pinch, scaleWith, place, startCrop, cropTo, cropRoom, crop, shape, saveView, readView, css };
  if (typeof module === 'object' && module.exports) module.exports = Browser;
  else self.B21Browser = Browser;
})();
