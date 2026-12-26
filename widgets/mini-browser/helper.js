// The Mini Browser with the 21Board Helper, a Chrome extension IT can install (helper/README.md). Then websites that
// refuse a window open too, and this window knows where its website is. Without it, nothing here does anything.
//
// The Helper's own script in this page passes the messages: { b21helper: 1, to: 'page' or 'helper', op, … }, with
// window.postMessage. A website in the window can post here too, so only what this window sent itself counts.
// Every address the Helper names still goes through the two rules (engine.js, address) before it opens or shows.
//
// W is what index.html lends: its trail of pages and where it is in it (trail, at), the frame, and what draws the window.
// With the Helper, a page in the trail has more: id; real, the address it's at now; src, the address made for windows;
// signin, for a sign-in page; no, once it wouldn't open; and left, once it went on to another address after a tap.
(function () {
  'use strict';
  const POPUPS = ' allow-popups allow-popups-to-escape-sandbox', READY = 2000, HALF = 500, SLOW = 20000, LONG = 80;   // LONG: what the board keeps of a title
  const MOST = 6, SPAN = 10000;   // second tries with no tap: so many in so long, then no more
  self.B21MiniHelper = function (W) {
    const { E, Sites, OWN } = W, $ = id => document.getElementById(id), root = document.documentElement;
    let here = false, heard = false, never = [], first = null;   // heard: the Helper has answered. first: the website to open once it has
    let native = [], n = -1, ids = 0;             // this frame's part of the browser's history, as page ids (0: not a page), and where it is
    let wait = null, waitT = 0, tries = [], title = '', popped = false;
    const say = m => window.postMessage(Object.assign({ b21helper: 1, to: 'helper' }, m), location.origin);
    const now = () => W.trail[W.at], known = () => here && !!now() && !!now().real;
    const good = url => E.address(url, OWN).url || '';
    const host = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
    const asked = () => !!wait && wait.kind === 'open';   // (an address opened here shows at once, as in any browser)
    const nameOf = url => W.markName(url) || Sites.nameOf(url) || host(url);

    // ---- What the frame may do. Pop-ups only while the Helper is here to keep them in, and never on a locked board or
    // in a kiosk. A change counts from the next page the frame loads.
    const sandbox = () => W.SANDBOX + (here && !W.locked && !W.kiosk ? POPUPS : '');
    function state() {
      if (W.frame) W.frame.setAttribute('sandbox', sandbox());
      // The Helper left while a page that may open pop-ups was up. On a locked board, the page loads again without them.
      // On any other it stays as it is, and its links can open tabs until it loads again.
      if (popped && !here && W.locked && W.screen === 'site') { popped = false; W.refresh(); }
      if (here) say({ op: 'state', locked: W.locked, kiosk: W.kiosk });
    }

    // ---- What this window asked for, until the website gets there. kind: 'open' (typed, a bookmark, or saved), 'again' (a
    // page that refused the website), 'link' (from a pop-up), 'stay' (Refresh), or 'step' (to: a page in the trail, and
    // go: its place in the browser's history). src: the address asked for. late: what to do when nothing comes.
    function expect(w, ms = SLOW) { clearTimeout(waitT); wait = w; if (w) waitT = setTimeout(() => { if (wait !== w) return; wait = null; if (w.late) w.late(); }, ms); }
    // inPlace: with no new page in the browser's history.
    function load(url, inPlace) { if (inPlace) W.frame.contentWindow.location.replace(url); else W.frame.src = url; }
    function push(e) { e.id = ++ids; W.trail = W.trail.slice(0, W.at + 1).concat(e); W.at++; }
    function record(id, step) { if (step || n < 0) { native = native.slice(0, n + 1); n++; } native[n] = id; }
    // Saved: the website as it was opened here, never where its links went.
    function keep() { for (let i = W.at; i >= 0; i--) if (W.trail[i].url) { if (W.trail[i].url !== W.url) W.keep(W.trail[i].url); break; } }
    function land(e, m, url) { e.real = e.src && url === good(e.src) ? e.url : url; e.signin = m.signin === true; delete e.no; }

    // The website is at m.url. m.step: the browser counts it as a new page. m.tapped: someone had tapped the page before.
    function at(m) {
      const w = wait, a = E.address(m.url, OWN), from = W.at;
      if (/^about:/.test(m.url)) return;   // (the frame's own first moment, or a website that blanked itself. It's still the one open.)
      expect(null);
      if (!a.url) return W.putOut(a.why);
      popped = /allow-popups/.test(W.frame.getAttribute('sandbox'));
      if (!m.same) title = '';
      const kind = w ? w.kind : '', e = { url: '' };
      if (kind === 'step') {
        if (w.go && w.to.real && a.url !== w.to.real && a.url !== good(w.to.src)) return byAddress(w.to);   // (not the page it should be)
        W.at = W.trail.indexOf(w.to);
        if (w.go) n = w.go.i; else { if (w.cut) W.trail = W.trail.slice(0, W.at + 1); record(w.to.id, m.step); }
      } else if (kind === 'open') {
        if (W.at < 0 || now().left || now().url !== w.url) push(e);
        now().url = w.url; now().src = w.src; record(now().id, m.step);
      } else if (kind === 'stay') record(now().id, m.step);
      else if (W.at < 0) { push(e); e.url = W.url; e.src = W.srcOf(W.url); record(e.id, true); }
      else if (m.late) { if (now().url) now().src = W.srcOf(now().url); }
      else if (kind === 'link' || (kind === 'again' ? w.tapped : m.step && m.tapped)) { push(e); record(e.id, m.step); }
      else if (kind === 'again' || m.step) record(now().id, m.step);   // (it sent itself on before any tap, so Back passes over it)
      else {   // (it went back or forward by itself, or changed its own address)
        const moved = now().real !== a.url, j = moved ? [W.at - 1, W.at + 1].find(i => W.trail[i] && W.trail[i].real === a.url) : undefined, i = j === undefined ? -1 : native.indexOf(W.trail[j].id);
        if (j !== undefined) W.at = j;
        else if (moved && m.tapped) { now().left = true; delete now().src; }
        if (i >= 0) n = i;
      }
      land(now(), m, a.url);
      keep();
      W.show();
      W.went(now().real, { kind, dir: kind === 'step' ? Math.sign(W.at - from) : 0, same: m.same === true, sent: m.sent === true });
    }

    // The page didn't open. m.refused: it refuses a window.
    function failed(m) {
      const w = wait, url = good(m.url), again = w && !(w.kind === 'stay' && w.reload);   // (again: this window had asked for it)
      if (w && w.go) return byAddress(w.to);
      if (!m.refused) return at(Object.assign({}, m, { step: true, tapped: true, same: false }));   // (no such site, or no answer: Chrome says so)
      if (!w) record(0, true);
      if (!url) return W.at < 0 ? expect(null) : back(now());   // (a link of another kind, such as mailto:)
      // The website went to a page that refuses. This window asks for that address itself, once.
      const t = performance.now();
      tries = m.tapped ? [] : tries.filter(x => t - x < SPAN).concat(t);
      if (again || tries.length > MOST) return wont(url, m, w);
      expect(w ? { kind: 'stay', src: url } : { kind: 'again', src: url, tapped: m.tapped }); load(url, true);
    }
    function wont(url, m, w) {
      const kind = w ? w.kind : '';
      expect(null); title = '';
      if (kind === 'step') { W.at = W.trail.indexOf(w.to); record(w.to.id, true); }
      else if (kind !== 'stay' && !(kind === 'open' && W.at >= 0 && now().url === w.url)) {
        push(kind === 'open' ? { url: w.url, src: w.src } : { url: '' });
        record(now().id, kind === 'open' || kind === 'link');
      }
      land(now(), m, url); now().no = true;
      W.wont(nameOf(url));
    }

    // ---- Back and Forward. The browser's own first, since it keeps the scroll and what was typed. It does nothing when
    // another window moved last. Then the address opens again.
    function back(to) {
      const j = W.trail.indexOf(to), i = j > W.at ? native.indexOf(to.id, n + 1) : native.lastIndexOf(to.id, n - 1);
      if (i < 0 || (j <= W.at && n < 1)) return byAddress(to);
      expect({ kind: 'step', to, go: { i }, late: () => byAddress(to) }, HALF);
      history.go(i - n);
    }
    function byAddress(to, cut) {
      const url = good(to.src || to.real);
      if (!url || !W.frame) return expect(null);
      expect({ kind: 'step', to, cut, src: url }); load(url);
    }

    // ---- Signing in. A sign-in page can turn a window away. Then the website itself opens in a small window. It starts
    // from the website, since a website ties a sign-in to the window it began in.
    function site() {
      if (!known() || !now().no || !now().signin) return null;
      const e = W.trail.slice(0, W.at).reverse().find(e => e.real && !e.no && (!e.signin || e.url));   // (Clever can be the website itself, opened here)
      const url = e && (W.url && host(W.url) === host(e.real) ? W.url : e.real);
      return url ? { e, url, name: nameOf(url) } : null;
    }

    // An address the website asked for, or the other live device's website went to.
    function go(to) { const url = good(to); if (!url || !W.frame) return false; expect({ kind: 'link', src: url }); load(url); return true; }

    // ---- What the Helper says
    const hear = {
      here(m) {
        const was = here;
        heard = true;
        never = Array.isArray(m.never) ? m.never.filter(h => typeof h === 'string') : [];
        here = true;
        if (!was) { for (const e of W.trail) { e.id = ++ids; if (e.url && !e.real) { e.real = e.url; e.src = W.srcOf(e.url); } } native = W.trail.map(e => e.id); n = W.at; }
        state();
        if (first) first(); else if (!was) W.arrived();
      },
      off() { heard = true; if (here) { here = false; reset(); state(); W.left(); } if (first) first(); },
      at, failed,
      going() { if (wait && wait.go) expect(Object.assign(wait, { late: null })); },
      // A download, or no answer. The page before it is still there.
      stopped(m) {
        if (!wait || good(m.url) !== good(wait.src || wait.to.src || wait.to.real)) return;
        expect(null);
        if (now()) { keep(); if (now().no) W.wont(nameOf(now().real)); else W.show(); }
      },
      title(m) { if (typeof m.title === 'string') { title = m.title.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim(); if (title.length > LONG) title = title.slice(0, LONG).replace(/[\s|:,–—-]+\S*$/, '').slice(0, LONG - 1) + '…'; W.redraw(); } },
      turned() { if (known() && now().signin) { title = ''; now().no = true; W.wont(nameOf(now().real)); } },
      open(m) { go(m.url); },
      closed() { const s = site(); if (s) { if (s.e.url !== s.url) delete s.e.src; s.e.real = s.url; byAddress(s.e, true); } }
    };
    window.addEventListener('message', e => {
      const m = e.data;
      if (e.source !== window || e.origin !== location.origin || !m || typeof m !== 'object' || m.b21helper !== 1 || m.to !== 'page') return;
      if (!Object.prototype.hasOwnProperty.call(hear, m.op) || ('url' in m && typeof m.url !== 'string')) return;
      if (m.op === 'here' || m.op === 'off' || (here && W.frame)) hear[m.op](m);
    });
    function reset() { expect(null); native = []; n = -1; title = ''; }

    // ---- A drag or the wheel in Zoom. What the view couldn't take, the website scrolls. from: { v }, the view the drag
    // began with. It keeps how far past the edge the drag is. to: the view now. [px, py]: the point, in the window.
    let sum = null, drags = 0;
    function past(from, to, dx, dy, [px, py]) {
      if (!here) return;
      const x = from.v.x - dx / from.v.s - to.x, y = from.v.y - dy / from.v.s - to.y, o = from.past || (from.past = { x: 0, y: 0, id: ++drags });
      if (!sum) { sum = { op: 'scroll', dx: 0, dy: 0 }; requestAnimationFrame(() => { const s = sum; sum = null; if (Math.abs(s.dx) + Math.abs(s.dy) > 0.01) say(s); }); }
      sum.dx += x - o.x; sum.dy += y - o.y;
      Object.assign(sum, { id: o.id, x: to.x + px / to.s, y: to.y + py / to.s });
      o.x = x; o.y = y;
    }

    $('wsign').onclick = () => { const s = site(); if (s) say({ op: 'small', url: s.url }); };
    say({ op: 'hello' });
    return {
      get here() { return here; },
      sandbox, state, past, reset,
      // The Helper is on its way: fn waits for it, a moment at most. false with none, or once it's here.
      later(fn) {
        if (heard || !root.hasAttribute('data-b21-helper')) return false;
        const t = setTimeout(() => { heard = true; if (first) first(); }, READY);
        first = () => { first = null; clearTimeout(t); fn(); };
        return true;
      },
      opening(url, src) { if (here) expect({ kind: 'open', url, src }); },
      // Where the website is now, and what it was opened as here. '' when that isn't known, or it went on from there.
      now: () => (!known() ? '' : asked() ? wait.url : now().real),
      opened: () => (known() && !now().left ? now().url : ''),
      title: () => (known() && !now().no && !asked() ? title : ''),
      // For Live sync: go to an address, the address a load is on its way to, and the page before or after this one.
      go, bound: () => (wait ? good(wait.src || (wait.to && (wait.to.src || wait.to.real)) || wait.url) : ''),
      near: dir => (known() && W.trail[W.at + dir] ? W.trail[W.at + dir].real || '' : ''),
      // sites.js's list counts only for websites the Helper never helps.
      refuses: src => (!here || never.some(h => host(src) === h || host(src).endsWith('.' + h)) ? Sites.refuses(src) : ''),
      can: dir => known() && !!W.trail[W.at + dir],
      step(dir) { if (known() && W.trail[W.at + dir] && !(wait && wait.go)) back(W.trail[W.at + dir]); },
      // Refresh, for the page where the website is now. false: the window does it.
      again() {
        if (!known() || !W.frame || navigator.onLine === false) return false;
        const url = good(now().src || now().real), hash = url.includes('#') && !now().no;   // (an address with a # doesn't load again. The page does.)
        expect({ kind: 'stay', src: url, reload: hash });
        if (hash) say({ op: 'reload' }); else load(url, true);
        return true;
      },
      // The message in place of a website that wouldn't open.
      wont() {
        const s = !W.locked && !W.kiosk && site();
        $('wsign').hidden = !s; $('wont').classList.toggle('sign', !!s);
        if (known() && now().no) $('wtry').hidden = true;
        if (s) { $('wbody').textContent = W.t('sign.body', { name: s.name }); $('wtab').hidden = true; }
      }
    };
  };
})();
