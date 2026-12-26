// 21Board Helper, websites: Live sync. In a website window, and in the frames inside it, while the teacher's other device
// shows the same one. What a person does here goes to that device, and what a person does there is done here again: a
// scroll, a tap, a drag, a key, a choice, words typed in a box, and a video's play, pause, and seek. Each device has its
// own copy of the website, so what's sent is where and what, never the page. Only the website's answer to a tap goes too.
//
// Never sent, and never done: anything in a password box, or in a form that has one, a card number, a one-time code, or a
// file. The background page never puts this in a sign-in page, or in one on the never list. A copy never sends anything: a
// form, a post, or a point goes out once, from the device where a person tapped, and the website's answer to it comes over
// (again.js).
//
// One of the two leads: the one a person touched last. Only it says what happens, so nothing comes back as an echo.
(() => {
  'use strict';
  if (self.b21follow && self.b21follow()) return;   // (here already, from this same Helper)
  const alive = () => !!(chrome.runtime && chrome.runtime.id);
  self.b21follow = alive;
  const SITE = window.parent !== window.top && window.parent.parent === window.top;   // the website itself, not a frame inside it
  let on = true, sound = 'starter';   // sound: 'here', 'there', or 'starter' (where it was started)
  const tell = (m, fast) => { if (on && alive()) chrome.runtime.sendMessage({ b21: 'sites', op: 'act', m: Object.assign({ u: SITE ? location.pathname : undefined }, m, { o: location.host }), fast: !!fast }).catch(() => {}); };
  const now = () => performance.now(), doc = document, root = () => doc.scrollingElement || doc.documentElement;
  let mine = 0, theirs = 0;   // when a person touched this page last, here and there
  const leads = () => mine > theirs, note = (name, v) => doc.dispatchEvent(new CustomEvent('b21-' + name, { detail: JSON.stringify(v === undefined ? 0 : v) }));   // (to again.js)
  // The other frames of this website hear it too: a tap in a game's frame can have the page around it send the score.
  let armed = '', armedAt = 0;
  const arm = what => { if (what === armed && now() - armedAt < 1500) return; armed = what; armedAt = now(); if (alive()) chrome.runtime.sendMessage({ b21: 'sites', op: 'arm', what }).catch(() => {}); };
  const hand = () => { mine = now(); note('mine'); arm('mine'); };
  self.b21hand = hand;        // (frame.js: a drag in Zoom scrolls this page, and that's a person too)

  // ---- Finding the same thing on the other device: by its place in the page, checked against what it is and says.
  const inside = el => el.shadowRoot || (chrome.dom && chrome.dom.openOrClosedShadowRoot && el instanceof HTMLElement ? chrome.dom.openOrClosedShadowRoot(el) : null);
  const place = (el, top, ids) => {
    const out = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (n === doc.documentElement) { out.unshift('html'); break; }
      if (ids && n.id && n.id.length < 80 && top.querySelectorAll('#' + CSS.escape(n.id)).length === 1) { out.unshift('#' + CSS.escape(n.id)); break; }
      let i = 1;
      for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (s.localName === n.localName) i++;
      out.unshift(CSS.escape(n.localName) + ':nth-of-type(' + i + ')');
    }
    return out.join('>');
  };
  const brief = new WeakMap();   // the last few scrolled parts, named once a second at most
  const paths = (el, ids) => { const out = []; for (let n = el; n;) { const r = n.getRootNode(); out.unshift(place(n, r, ids)); n = r instanceof ShadowRoot ? r.host : null; } return out; };
  const words = el => { if (el.childElementCount > 12) return undefined; const t = (el.textContent || '').replace(/\s+/g, ' ').trim(); return t.length > 80 ? undefined : t; };
  const IS = [['r', 'role'], ['a', 'aria-label'], ['n', 'name'], ['y', 'type'], ['h', 'href']];
  function named(el, little) {   // little: for what's said many times a second
    const had = little && brief.get(el);
    if (had && now() - had.at < 1000) return had.d;
    const d = { t: el.localName, q: paths(el, true) };
    if (little) { brief.set(el, { d, at: now() }); return d; }
    const w = paths(el, false);
    if (w.join() !== d.q.join()) d.w = w;
    for (const [k, at] of IS) { const v = el.getAttribute(at); if (v !== null && v.length < 300) d[k] = v; }
    const x = words(el), w0 = row(el);
    if (x !== undefined) d.x = x;
    if (w0) d.w0 = w0;
    return d;
  }
  // The row of a list or a table it's in, by what the row says: Remove is the same word on every line.
  const ROW = 'li, tr, [role=row], [role=listitem], [role=option], [role=treeitem], article';
  const row = el => { const r = el.closest(ROW); if (!r || r === el) return undefined; const t = (r.textContent || '').replace(/\s+/g, ' ').trim(); return t && t.length < 1000 ? loose(t).slice(0, 160) : undefined; };
  const walk = p => { let el = null, r = doc; for (const q of Array.isArray(p) ? p : []) { if (!r) return null; try { el = r.querySelector(q); } catch (e) { return null; } if (!el) return null; r = inside(el); } return el; };
  const loose = s => String(s).replace(/[\d.,:]+/g, '#');
  const same = (el, d, near) => el.localName === d.t && IS.every(([k, at]) => d[k] === undefined || el.getAttribute(at) === d[k] || (near && (k === 'h' || (k === 'a' && loose(el.getAttribute(at)) === loose(d[k]))))) &&
    (d.x === undefined || words(el) === d.x || (near && loose(words(el)) === loose(d.x))) && (d.w0 === undefined || row(el) === d.w0);
  const missed = new Map();
  function find(d) {
    if (!d || typeof d !== 'object') return null;
    const at = [walk(d.q), d.w ? walk(d.w) : null].filter(Boolean);
    let el = at.find(e => same(e, d));
    if (el) return el;
    // It moved, or this copy of the page has something more or less in it: by what it says, if one thing says so.
    // (Not found is remembered for a moment, since a long page takes time to look through.)
    const id = JSON.stringify([d.q, d.x, d.w0]);
    if ((d.x || d.a || d.h || d.n) && !(now() - (missed.get(id) || -1e9) < 3000)) {
      const with1 = IS.filter(([k]) => d[k] !== undefined && k !== 'h').map(([k, at]) => '[' + at + '=' + JSON.stringify(d[k]) + ']').join('');
      let all = [];
      try { all = Array.from(doc.querySelectorAll(CSS.escape(String(d.t || 'x')) + with1)).slice(0, 2000).filter(e => same(e, d)); } catch (e) { /* no such name */ }
      if (all.length === 1) return all[0];
      if (missed.size > 50) missed.clear();
      missed.set(id, now());
    }
    el = at.find(e => same(e, d, true));   // (a count or a time in it that differs)
    if (el) return el;
    el = Array.isArray(d.q) && d.q.length === 1 && /^#[^>]+$/.test(d.q[0]) ? walk(d.q) : null;   // (its own name in the page, whatever it says now)
    return el && el.localName === d.t && (el.getAttribute('type') || '') === (d.y || '') && (d.w0 === undefined || row(el) === d.w0) ? el : null;
  }
  // A point in a box, as parts of it.
  const point = (el, x, y) => { const r = el.getBoundingClientRect(); return { x: r.width ? +((x - r.left) / r.width).toFixed(4) : 0.5, y: r.height ? +((y - r.top) / r.height).toFixed(4) : 0.5 }; };
  const spot = (r, p) => ({ clientX: r.left + r.width * p.x, clientY: r.top + r.height * p.y });
  // What was touched. A page can close a part of itself off (closed shadow DOM), and the event then stops at its edge.
  const first = e => {
    let t = e.composedPath()[0];
    for (let r; t instanceof Element && !t.shadowRoot && (r = inside(t));) { const n = typeof e.clientX === 'number' && e.detail !== 0 ? r.elementFromPoint(e.clientX, e.clientY) : r.activeElement; if (!(n instanceof Element) || n === t) break; t = n; }
    return t instanceof Element ? t : null;
  };
  const up = (el, ok) => { for (let n = el; n;) { if (n instanceof Element && ok(n)) return n; n = n.parentElement || (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null); } return null; };
  const TAPS = 'a[href], button, input, select, textarea, label, summary, option, [role], [onclick], [jsaction], [tabindex], video, canvas, svg';
  const tapped = el => up(el, n => n.matches(TAPS)) || el;

  // ---- What stays here
  const SECRET = /passw|passcode|passphrase|passkey|contrase|парол|(^|[^a-z])(pass|pwd|pin|ssn|otp|mfa|2fa|cvc|cvv)([^a-z]|$)|cc-|one-time|verif[a-z]*.{0,6}code|c[oó]digo de verif|код (підтв|подтв)|card.?num|security.?code|user-?name|e-?mail/i;
  const CODE = /(^|[^a-z])(code|token|verif\w*|c[oó]digo|код)([^a-zа-я]|$)/i;
  const hidden = new WeakSet();   // boxes that were a password box, even once a page shows what's in them
  const hide = () => { for (const b of doc.querySelectorAll('input[type=password]')) hidden.add(b); };
  function secret(el) {
    const box = up(el, n => n.matches('input, textarea, select'));
    if (!box) return false;
    if (box.type === 'password') hidden.add(box);
    if (hidden.has(box) || /^(file|hidden)$/.test(box.type)) return true;
    const says = [box.autocomplete, box.name, box.id, box.type, box.placeholder, box.getAttribute('aria-label')].concat(Array.from(box.labels || []).map(l => l.textContent.slice(0, 80))).join(' ');
    if (SECRET.test(says) || (box.localName === 'input' && CODE.test(says) && ((box.maxLength > 0 && box.maxLength < 11) || /^(numeric|tel|decimal)$/.test(box.inputMode)))) return true;
    return !!(box.form && (box.form.querySelector('input[type=password]') || Array.from(box.form.elements).some(b => hidden.has(b))));
  }
  hide(); addEventListener('focusin', hide, true); addEventListener('load', hide);
  // An address that holds a key to someone's account, as a sign-in hands one back.
  const KEYED = /[?#&;](\w*token|code|state|ticket|session\w*|sid|auth\w*|api_?key|key|sig|signature|jwt|saml\w*|pass\w*)=/i;
  const typedIn = el => !!el && (el.isContentEditable || el.localName === 'textarea' || (el.localName === 'input' && !/^(button|submit|reset|checkbox|radio|range|color|image|file)$/.test(el.type)));

  // ---- Out: scrolls. Each part that scrolled, as it scrolls, and once more when it rests.
  const moved = new Map();   // the part (or the page) -> its rest timer
  let frame = 0, scrolled = 0;
  function where(el, rest) {
    const page = el === root();
    return { k: 'scroll', d: page ? 0 : named(el, !rest), x: Math.round(el.scrollLeft), y: Math.round(el.scrollTop), w: el.scrollWidth - el.clientWidth, h: el.scrollHeight - el.clientHeight, a: rest ? anchor(el) : undefined };
  }
  // What's at the top of the view, and how far down it. For a copy that's laid out another way, as in a window of another width.
  function anchor(el) {
    const r = el === root() ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : el.getBoundingClientRect(), y = r.top + Math.min(90, r.height / 4);
    const e = doc.elementFromPoint(r.left + r.width / 2, y);
    return e && e !== el && e !== doc.body && e !== doc.documentElement ? { d: named(e), y: Math.round(e.getBoundingClientRect().top - r.top) } : undefined;
  }
  doc.addEventListener('scroll', e => {
    const el = e.target === doc ? root() : e.target;
    if (!on || !leads() || now() - mine > 4000 || !(el instanceof Element)) return;
    clearTimeout(moved.get(el));
    moved.set(el, setTimeout(() => { moved.delete(el); if (leads() && el.isConnected) tell(where(el, true)); }, 130));
    if (!frame && now() - scrolled > 14) frame = requestAnimationFrame(() => { frame = 0; scrolled = now(); if (leads()) for (const x of moved.keys()) if (x.isConnected) tell(where(x), true); });
  }, { capture: true, passive: true });

  // ---- Out: taps, drags, keys, choices, and words
  let press = null, viaLabel = null, sent = null;
  const isPlain = e => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  for (const t of ['pointerdown', 'wheel', 'keydown', 'touchstart', 'touchmove']) addEventListener(t, e => { if (e.isTrusted) { if (/down$/.test(t) && reloaded()) { e.stopImmediatePropagation(); return; } hand(); } }, { capture: true, passive: true });
  addEventListener('pointerdown', e => {
    const t = first(e);
    if (!on || !e.isTrusted || !isPlain(e) || !t || !e.isPrimary || secret(t)) { press = null; return; }
    press = { id: e.pointerId, touch: e.pointerType !== 'mouse', t, r: t.getBoundingClientRect(), x: e.clientX, y: e.clientY, n: 0, at: 0, going: false };
  }, true);
  const part = e => ({ x: press.r.width ? +((e.clientX - press.r.left) / press.r.width).toFixed(4) : 0.5, y: press.r.height ? +((e.clientY - press.r.top) / press.r.height).toFixed(4) : 0.5 });
  let dragged = 0, dragT = 0;
  addEventListener('pointermove', e => {
    if (!press || !e.isTrusted || e.pointerId !== press.id) return;
    if (!press.going) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) return;
      // (A finger that scrolls: the browser takes it over a moment after it moves, with pointercancel.)
      press.n++; press.at = press.at || now();
      if (press.touch && (press.n < 4 || now() - press.at < 60)) return;
      press.going = true;
      const c = tapped(press.t);
      tell({ k: 'down', d: named(press.t), c: c !== press.t ? named(c) : undefined, p: { x: press.r.width ? (press.x - press.r.left) / press.r.width : 0.5, y: press.r.height ? (press.y - press.r.top) / press.r.height : 0.5 } });
    }
    hand();
    clearTimeout(dragT);
    const go = () => { dragged = now(); if (press) tell({ k: 'move', p: part(e) }, true); };
    if (now() - dragged < 24) dragT = setTimeout(go, 24); else go();
  }, true);
  const lift = e => {
    if (!press || !e.isTrusted || e.pointerId !== press.id) return;
    const p = press; if (p.going) tell({ k: 'up', p: part(e), off: e.type === 'pointercancel' ? 1 : undefined });
    press = null;
    if (p.going) { sent = { t: p.t, at: now() }; }
  };
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);

  // A form sent. The page's own handler may take it, and then it's done there again. Else the browser sends it, and the
  // other device follows the address it leads to. Never sent twice.
  let gone = null, tapNow = 0;
  addEventListener('submit', e => {
    const f = e.target, by = e.submitter;
    if (!(f instanceof HTMLFormElement)) return;
    const g = gone = { e, tap: !!tapNow };
    setTimeout(() => {
      if (gone === g) gone = null;
      if (!on || !leads()) return;
      if (!e.defaultPrevented) { if (/^post$/i.test((by && by.getAttribute('formmethod')) || f.getAttribute('method') || '')) tell({ k: 'post' }); }
      else if (!g.tap && !f.querySelector('input[type=password]')) tell({ k: 'submit', d: named(f), by: by ? named(by) : undefined });   // (Enter, in a search box)
    }, 0);
  }, true);
  // ---- This copy, out of date. stale: someone wrote in an editor there, and its words don't come over. spoiled: the page here
  // waits for an answer that never came. Both are put right by loading the page again: a spoiled one once nobody's busy, and
  // either one before a person's first tap here, so nobody works on an old copy. Never where someone typed.
  let stale = false, spoiled = 0;
  const outdated = () => SITE && on && !typedEver && (stale || spoiled > 0);
  const reloaded = () => {
    if (!outdated()) return false;
    stale = false; spoiled = 0; location.reload();
    // (The rest of that tap would still land in the old page.)
    for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick', 'auxclick', 'keydown', 'keypress', 'keyup', 'beforeinput']) addEventListener(t, e => { if (e.isTrusted) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
    return true;
  };
  const heard = f => e => { let v = null; try { v = JSON.parse(e.detail); } catch (x) { return; } f(v); };
  doc.addEventListener('b21-held', heard(n => { spoiled = +n || 0; if (on) tell({ k: 'held', n: spoiled }); }));   // (to this device's own window too)
  doc.addEventListener('b21-want', heard(v => { if (on && v) tell({ k: 'want', i: cut(v.i, 40), m: cut(v.m, 20), p: cut(v.p, 3000), b: cut(v.b, 400) }); }));
  doc.addEventListener('b21-give', heard(v => {
    if (!on || !v) return;
    const d = typeof v.d === 'string' ? v.d : '', of = Math.max(1, Math.ceil(d.length / PART));
    if (of > PARTS) return;
    for (let n = 0; n < of; n++) tell({ k: 'give', i: cut(v.i, 40), s: +v.s || 0, t: cut(v.t, 200), n, of, d: d.slice(n * PART, (n + 1) * PART) });
  }));
  const PART = 15000, PARTS = 30, parts = new Map(), cut = (s, n) => String(s === undefined ? '' : s).slice(0, n);   // (an answer comes over in parts)
  doc.addEventListener('b21-post', () => { if (on && leads()) tell({ k: 'post' }); });   // (again.js: the page posted a form by itself)

  function tap(e) {
    const t = first(e);
    if (!on || !e.isTrusted || !t) return;
    hand();
    if (viaLabel === t) return;   // (the box a label stands for: the label's tap does it there too)
    if (secret(t) && !/^(checkbox|radio)$/.test(t.type)) return;
    const link = up(t, n => n.matches('a[href], area[href]')), plain = isPlain(e) && e.type === 'click', c = tapped(t), lab = up(t, n => n.localName === 'label'), box = lab ? lab.control : t.matches('input') ? t : null;
    const m = { k: 'tap', u: SITE ? location.pathname : undefined, d: named(t), c: c !== t ? named(c) : undefined, p: e.detail ? point(t, e.clientX, e.clientY) : { x: 0.5, y: 0.5 }, dbl: e.detail > 1 ? e.detail : undefined };
    if (sent && sent.t === t && now() - sent.at < 60) m.bare = 1;   // (the end of a drag that went over already)
    if (lab) viaLabel = box;
    // Once the page has had its say: as the tap comes back up to the window, or a moment later where the page stops it.
    // (A link's page can be gone by then.)
    const my = tapNow = now(), timer = setTimeout(() => done(true), 0), rise = () => done(false);
    addEventListener(e.type, rise, { once: true });
    const done = late => {
      if (!late && !link) return;   // (what a tap does to a box, or a form, comes after)
      clearTimeout(timer); removeEventListener(e.type, rise);
      if (tapNow === my) tapNow = 0;
      viaLabel = null;
      if (link) {
        if (link.hasAttribute('download') || !/^https?:/i.test(link.href)) return;
        const here = link.href.split('#')[0] === location.href.split('#')[0] && link.href.includes('#');
        // (An address with a key in it stays here. The other device taps its own copy of the link.)
        if ((!plain || (!e.defaultPrevented && !here)) && !KEYED.test(link.href)) { tell({ k: 'go', to: link.href }); return; }
      }
      if (!plain || (gone && !gone.e.defaultPrevented)) return;
      if (box && /^(checkbox|radio)$/.test(box.type)) m.on = box.checked;
      tell(m);
    };
  }
  addEventListener('click', tap, true);
  addEventListener('auxclick', e => { if (e.button === 1) tap(e); }, true);

  // The wheel, where the page itself takes it, as a map does.
  let turned = null;
  addEventListener('wheel', e => {
    const t = first(e);
    if (!on || !e.isTrusted || !t) return;
    const d = turned && turned.t === t ? null : named(t);
    setTimeout(() => {
      if (!e.defaultPrevented) return;
      if (turned && turned.t === t && turned.c === e.ctrlKey) { turned.x += e.deltaX; turned.y += e.deltaY; return; }
      const w = turned = { t, c: e.ctrlKey, x: e.deltaX, y: e.deltaY };
      setTimeout(() => { if (turned === w) turned = null; if (t.isConnected) tell({ k: 'wheel', d: d || named(t), p: point(t, e.clientX, e.clientY), x: w.x, y: w.y, m: e.deltaMode, c: w.c || undefined }); }, 30);
    }, 0);
  }, { capture: true, passive: true });

  const KEYS = /^(Enter|Escape|ArrowUp|ArrowDown)$/;
  function key(e) {
    const t = first(e);
    if (!on || !e.isTrusted || !t || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || secret(t)) return;
    if (t.isContentEditable) return;             // (an editor: its words don't go over, so nothing does. A line break in an empty copy could be saved over what's written here.)
    if (typedIn(t) && !KEYS.test(e.key)) return;   // (its words go over as words)
    tell({ k: 'key', e: e.type === 'keyup' ? 'keyup' : 'keydown', d: t === doc.body || t === doc.documentElement ? 0 : named(t), key: e.key, code: e.code, n: e.keyCode, s: e.shiftKey || undefined, re: e.repeat || undefined });
  }
  addEventListener('keydown', key, true); addEventListener('keyup', key, true);

  // Someone types here. Its window hears so: a page turned there waits. And what's done there waits for a pause here, or
  // isn't done at all while a letter is written: it could take the words away, or hold back this page's own save of them.
  let typedAt = -1e9, typedLong = false, typedEver = false, typedSaid = -1e9, richAt = -1e9;
  const typing = t => {
    typedLong = (typedLong && now() - typedAt < 20000) || t.isContentEditable || t.localName === 'textarea'; typedAt = now();
    if (!typedEver) { typedEver = true; note('typed'); arm('typed'); }
    if (now() - typedSaid > 2000) { typedSaid = now(); tell({ k: 'typed', long: typedLong || undefined }); }
    // (An editor's words don't go over, so the copy there has an old letter. It loads again before anyone works on it.)
    if (t.isContentEditable && now() - richAt > 10000) { richAt = now(); if (location.hostname !== 'docs.google.com') tell({ k: 'rich' }); }
  };
  const busy = () => now() - typedAt < (typedLong ? 20000 : 3000), line = [];
  const next = () => { while (line.length && !busy()) act(line.shift()); if (line.length) setTimeout(next, 200); };
  addEventListener('input', e => { const t = first(e); if (on && e.isTrusted && t && typedIn(t)) typing(t); }, true);
  const said = new Map();   // a box -> its timer, so fast typing goes over a few times a second
  function value(e) {
    const t = first(e);
    if (!on || !e.isTrusted || !t || !t.matches('input, textarea, select') || /^(checkbox|radio|button|submit|image|reset)$/.test(t.type) || secret(t)) return;
    hand();
    const go = done => { said.delete(t); if (t.isConnected && t.value.length < 8000) tell({ k: 'words', d: named(t), v: t.value, i: t.localName === 'select' ? t.selectedIndex : undefined, end: done || undefined }); };
    clearTimeout(said.get(t));
    if (e.type === 'change') go(1); else said.set(t, setTimeout(go, 70));
  }
  addEventListener('input', value, true); addEventListener('change', value, true);

  // ---- Out and in: videos and sounds. Only one a person started is shared, never one that plays by itself, as an ad does.
  // One device has the sound. The other goes quiet only while it hears that the sound is on there (sounds), so there's
  // never none. A gap is closed with a jump, and each jump that didn't help makes it more patient, as on slow Wi-Fi.
  const shared = new Map();   // the element -> { want: { p, t, r, at }, held, fix, slack, by, hushed, heard }
  const fresh = () => ({ held: 0, fix: 0, slack: 0.6, by: 'here', hushed: false, heard: -1e9, blocked: false });
  const mayQuiet = s => sound === 'there' || (sound === 'starter' && s.by === 'there');
  function hush(el, s) {
    const quiet = s.blocked || (mayQuiet(s) && now() - s.heard < 5000);
    if (quiet && !s.hushed) { s.hushed = !el.muted; el.muted = true; } else if (!quiet && s.hushed) { s.hushed = false; el.muted = false; }
  }
  const playing = (el, more) => Object.assign({ k: 'media', d: named(el), p: !el.paused && !el.ended, t: +el.currentTime.toFixed(3), r: el.playbackRate, live: Number.isFinite(el.duration) ? undefined : 1 }, more);
  const sounds = (el, s) => { if (!el.paused && !s.blocked && !mayQuiet(s)) tell({ k: 'media', d: named(el), sounds: 1 }); };
  for (const type of ['play', 'playing', 'pause', 'seeked', 'ratechange', 'ended']) doc.addEventListener(type, e => {
    const el = first(e);
    if (!on || !(el instanceof HTMLMediaElement) || !el.isConnected) return;
    let s = shared.get(el);
    if (type === 'playing') { if (s) sounds(el, s); return; }
    if (s && now() < s.held) return;   // (its own doing, to follow)
    if (type === 'ended' || (type === 'pause' && el.ended)) { if (s) s.want = { p: false, t: el.currentTime, r: 1, at: now() }; return; }
    if (now() - mine > 2500 || !leads()) return;
    if (!s) { if (type !== 'play' && type !== 'seeked') return; shared.set(el, s = fresh()); }
    Object.assign(s, { by: 'here', slack: 0.6, blocked: false, want: { p: !el.paused, t: el.currentTime, r: el.playbackRate, at: now() } });
    hush(el, s);
    tell(playing(el)); sounds(el, s);
  }, true);
  setInterval(() => {
    if (!on) return;
    if (spoiled > 0 && !leads() && now() - theirs > 5000 && reloaded()) return;
    for (const [el, s] of shared) {
      if (!el.isConnected) { shared.delete(el); continue; }
      hush(el, s); sounds(el, s);
      if (leads() && !el.paused && !el.seeking && el.readyState > 2) tell(playing(el, { beat: 1 }));
    }
  }, 2000);
  function media(m) {
    const all = Array.from(doc.querySelectorAll('video, audio')), el = find(m.d) || (all.length === 1 ? all[0] : null);
    if (!(el instanceof HTMLMediaElement) || (m.beat && leads())) return;   // (a beat from before a person here took over)
    let s = shared.get(el);
    if (m.beat && s && now() < s.fix) return;
    if (m.sounds) { if (s) { s.heard = now(); hush(el, s); } return; }
    if (!s) shared.set(el, s = fresh());
    s.want = { p: !!m.p, t: +m.t || 0, r: +m.r || 1, at: now() };
    if (!m.beat) { s.slack = 0.6; s.blocked = false; }
    s.by = 'there';
    const off = m.live ? 0 : el.currentTime - s.want.t, far = Math.abs(off) > (m.p ? s.slack : 0.05);
    hush(el, s);
    if (el.paused === !m.p && !far && Math.abs(el.playbackRate - s.want.r) < 0.01) return;
    s.held = now() + 1200; s.fix = now() + 4000;
    if (m.beat && far) s.slack = Math.min(6, s.slack * 1.8);
    if (Math.abs(el.playbackRate - s.want.r) > 0.01) el.playbackRate = s.want.r;
    if (far && el.readyState > 0) { try { el.currentTime = s.want.t + (m.p && !el.paused ? 0.15 : 0); } catch (e) { /* not yet */ } }
    // (No sound here until someone taps the screen: it plays without, and the other device keeps the sound.)
    if (m.p && el.paused) el.play().catch(e => { if (e && e.name === 'NotAllowedError' && !el.muted) { s.blocked = true; hush(el, s); s.held = now() + 1200; el.play().catch(() => {}); } });
    else if (!m.p && !el.paused) el.pause();
  }

  // ---- Google Slides, in its own page for windows. Its address says which slide shows, and Back and Forward lead there
  // with nothing loaded. (Read in its viewer's script, December 2026.)
  const deck = location.hostname === 'docs.google.com' && /^\/presentation\//.test(location.pathname);
  const slideNow = () => (/[?&#]slide=(id\.[^&#]+)/.exec(location.href) || [])[1] || '';
  let slide = deck ? slideNow() : '', slideAt = 0;
  if (deck) setInterval(() => {
    const s = slideNow();
    if (s === slide) return;
    slide = s;
    if (on && s && (leads() || !theirs) && now() - slideAt > 700) tell({ k: 'slide', s });
  }, 120);
  function goSlide(s) {
    if (!deck || typeof s !== 'string' || !/^id\.[\w.-]{1,120}$/.test(s) || slideNow() === s) return;
    slide = s; slideAt = now();
    const u = new URL(location.href);
    if (/slide=/.test(u.hash)) u.hash = 'slide=' + s; else u.searchParams.set('slide', s);
    history.replaceState(history.state, '', u.href);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }

  // ---- In: done here again
  const pointer = (el, type, p, more) => {
    const o = Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, detail: 0, button: 0, buttons: 0 }, p, more);
    return el.dispatchEvent(/^pointer/.test(type) || type === 'click' ? new PointerEvent(type, Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true, width: 1, height: 1, pressure: o.buttons ? 0.5 : 0 }, o)) : new MouseEvent(type, o));
  };
  const both = (el, a, b, p, more) => { pointer(el, a, p, more); pointer(el, b, p, more); };
  const over = (el, p) => { both(el, 'pointerover', 'mouseover', p); pointer(el, 'pointerenter', p, { bubbles: false }); pointer(el, 'mouseenter', p, { bubbles: false }); both(el, 'pointermove', 'mousemove', p); };
  const target = m => { const t = find(m.d), c = m.c ? find(m.c) : null; return t && (!m.c || (c && (c === t || c.contains(t)))) ? t : c || (m.c ? null : t); };
  const again = () => note('again');   // (again.js: what follows is a copy)
  let drag = null;
  const set = (el, v) => { const P = el.localName === 'textarea' ? HTMLTextAreaElement : el.localName === 'select' ? HTMLSelectElement : HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(el, v); };
  const does = {
    tap(m) {
      const el = target(m);
      if (!el || (secret(el) && !/^(checkbox|radio)$/.test(el.type))) return;
      const p = spot(el.getBoundingClientRect(), m.p || { x: 0.5, y: 0.5 }), n = m.dbl || 1;
      again();
      if (!m.bare) { over(el, p); both(el, 'pointerdown', 'mousedown', p, { buttons: 1, detail: n }); both(el, 'pointerup', 'mouseup', p, { detail: n }); }
      pointer(el, 'click', p, { detail: n });
      if (n === 2) pointer(el, 'dblclick', p, { detail: 2 });
      if (typeof m.on !== 'boolean') return;
      const lab = up(el, x => x.localName === 'label'), box = lab ? lab.control : el;
      if (box && /^(checkbox|radio)$/.test(box.type) && box.checked !== m.on) { box.checked = m.on; for (const t of ['input', 'change']) box.dispatchEvent(new Event(t, { bubbles: true })); }
    },
    down(m) { const el = target(m); drag = el ? { el, r: el.getBoundingClientRect() } : null; if (!el) return; again(); const p = spot(drag.r, m.p); over(el, p); both(el, 'pointerdown', 'mousedown', p, { buttons: 1, detail: 1 }); },
    move(m) { if (!drag || !drag.el.isConnected) return; again(); both(drag.el, 'pointermove', 'mousemove', spot(drag.r, m.p), { buttons: 1 }); },
    up(m) { if (!drag) return; const d = drag, p = spot(d.r, m.p); drag = null; again(); if (!m.off) both(d.el, 'pointermove', 'mousemove', p, { buttons: 1 }); if (m.off) { pointer(d.el, 'pointercancel', p); pointer(d.el, 'mouseup', p); } else both(d.el, 'pointerup', 'mouseup', p, { detail: 1 }); },
    wheel(m) { const el = find(m.d); if (!el) return; const p = spot(el.getBoundingClientRect(), m.p); el.dispatchEvent(new WheelEvent('wheel', Object.assign({ bubbles: true, cancelable: true, composed: true, view: window, deltaX: m.x, deltaY: m.y, deltaMode: m.m || 0, ctrlKey: !!m.c }, p))); },
    key(m) {
      const el = m.d ? find(m.d) : doc.body;
      if (!el || secret(el)) return;
      again();
      const o = { bubbles: true, cancelable: true, composed: true, view: window, key: String(m.key), code: String(m.code || ''), keyCode: +m.n || 0, which: +m.n || 0, shiftKey: !!m.s, repeat: !!m.re };
      const went = el.dispatchEvent(new KeyboardEvent(m.e === 'keyup' ? 'keyup' : 'keydown', o));
      if (went && m.e !== 'keyup' && (o.key.length === 1 || o.key === 'Enter')) el.dispatchEvent(new KeyboardEvent('keypress', Object.assign(o, { charCode: o.key === 'Enter' ? 13 : o.key.charCodeAt(0) })));
    },
    words(m) {
      const el = find(Object.assign({}, m.d, { x: undefined }));
      again();
      if (!el || !el.matches('input, textarea, select') || secret(el) || typeof m.v !== 'string') return;
      if (el.value !== m.v) { if (el.localName === 'select' && Array.from(el.options).every(o => o.value !== m.v)) el.selectedIndex = m.i; else set(el, m.v); el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText' })); }
      if (m.end) el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    submit(m) { const f = find(Object.assign({}, m.d, { x: undefined })); if (f instanceof HTMLFormElement && !f.querySelector('input[type=password]')) { again(); const by = m.by && find(m.by); try { f.requestSubmit(by && by.form === f ? by : undefined); } catch (e) { /* its boxes aren't filled in */ } } },
    scroll(m) {
      const el = m.d ? find(m.d) : root();
      if (!el) return;
      want = { el, m, until: now() + 5000 };
      put();
    },
    go(m) { if (/^https?:/i.test(m.to) && !SITE) location.assign(m.to); },   // (a link in a frame inside the website. The website's own go through its window.)
    media, slide(m) { goSlide(m.s); },
    rich() { if (SITE) stale = true; else arm('stale'); },
    want(m) { note('ask', { i: cut(m.i, 40), m: cut(m.m, 20), p: cut(m.p, 3000), b: cut(m.b, 400) }); },
    give(m) {
      if (!(m.of >= 1 && m.of <= PARTS && m.n >= 0 && m.n < m.of) || typeof m.d !== 'string') return;
      const had = parts.get(m.i) || []; had[m.n] = m.d; parts.set(m.i, had);
      if (parts.size > 20) parts.delete(parts.keys().next().value);
      if (had.filter(d => d !== undefined).length === m.of) { parts.delete(m.i); note('got', { i: m.i, s: m.s, t: m.t, d: had.join('') }); }
    },
    // The other device just got this page: where is it here? Only the one a person touched last answers, or the first of the two.
    hi(m) {
      if (theirs > mine && !m.first) return;
      if (!mine) return;
      const el = root();
      if (el.scrollTop > 2 || el.scrollLeft > 2) tell(where(el, true));
      for (const [v, s] of shared) if (v.isConnected && s) tell(playing(v));
      if (deck && slide) tell({ k: 'slide', s: slide });
    }
  };
  // A scroll, put here: the same place where the page is as long here as there, else by the thing at the top of the view,
  // else as far along. A page that loads more as it goes gets there once it's that long.
  let want = null, wantT = 0;
  function put() {
    clearTimeout(wantT);
    const w = want;
    if (!w || !w.el.isConnected || now() > w.until || leads()) { want = null; return; }
    const { el, m } = w, mw = el.scrollWidth - el.clientWidth, mh = el.scrollHeight - el.clientHeight, alike = Math.abs(mh - m.h) < 4 && Math.abs(mw - m.w) < 4;
    let y = alike || !(m.h > 0) ? m.y : m.y * mh / m.h, x = alike || !(m.w > 0) ? m.x : m.x * mw / m.w;
    if (!alike && m.a) {
      const e = find(m.a.d);
      if (e) y = el.scrollTop + e.getBoundingClientRect().top - (el === root() ? 0 : el.getBoundingClientRect().top) - m.a.y;
    }
    if (m.y <= 0) y = 0;
    el.scrollTo({ left: x, top: y, behavior: 'instant' });
    if (y > mh + 1) wantT = setTimeout(put, 250); else want = null;
  }

  const spotless = p => String(p).replace(/-?\d+\.\d+/g, '#');   // (a map keeps where it is in its address, and the two end up a hair apart)
  const astray = new Set();   // pages it has asked to go to, once each: a website can keep a page of its own for each person
  chrome.runtime.onMessage.addListener((m, from) => {
    if (from.id !== chrome.runtime.id || !m || m.b21 !== 'sites') return;
    if (m.op === 'arm') { if (m.what === 'stale') { if (SITE) stale = true; } else if (/^(again|mine|typed)$/.test(m.what)) { if (m.what === 'typed') typedEver = true; note(m.what); } return; }
    if (m.op === 'follow') { on = !!m.on; note('on', on); if (typeof m.sound === 'string') { sound = m.sound; for (const [el, s] of shared) if (el.isConnected) hush(el, s); } if (!on) for (const [el, s] of shared) { if (s.hushed) { s.hushed = false; el.muted = false; } } return; }
    if (m.op !== 'act' || !on || !m.m || !Object.prototype.hasOwnProperty.call(does, m.m.k)) return;
    if (/^(want|give|rich)$/.test(m.m.k)) { if (m.m.o === location.host) does[m.m.k](m.m); return; }
    if (!/^(hi|media|slide|scroll)$/.test(m.m.k) && (busy() || line.length)) { if (typedLong) line.length = 0; else { if (!line.length) setTimeout(next, 200); if (line.length < 100) line.push(m); } return; }
    act(m);
  });
  function act(m) {
    // Another website is here, or another page of this one: nothing is done to it, and the window goes to that page (lost).
    if (m.m.o !== location.host || (SITE && m.m.u !== undefined && spotless(m.m.u) !== spotless(location.pathname) && !astray.has(m.m.u))) {
      if (SITE && !typedEver && !/^(hi|media|scroll|move|up)$/.test(m.m.k)) { astray.add(m.m.u); tell({ k: 'lost' }); }   // (never from a page someone typed in here)
      return;
    }
    if (m.m.k !== 'hi' && !(m.m.k === 'media' && (m.m.sounds || m.m.beat))) theirs = now();
    try { does[m.m.k](m.m); } catch (e) { /* the page had its own idea */ }
  }
  const hello = () => tell({ k: 'hi' });
  if (doc.readyState === 'complete') hello(); else addEventListener('load', hello, { once: true });
})();
