// 21Board Helper, websites: in the Mini Browser's own page, and the Player's. It passes messages between that page and the Helper's
// background page, and keeps what the background page needs to go on after it slept.
//   page → here   { b21helper: 1, to: 'helper', op, … }     here → page   { b21helper: 1, to: 'page', op, … }
// A website in the window can post to this page too. So both sides take only what this same window sent itself.
(() => {
  'use strict';
  if (window === top || parent !== top || !self.B21.boards.some(b => b.origin === location.origin)) return;
  if (self.b21widget && self.b21widget()) return;   // (here already, from this same Helper)
  const alive = () => !!(chrome.runtime && chrome.runtime.id);   // (false once the Helper updates or goes away)
  self.b21widget = alive;
  const kept = { locked: true, kiosk: true, wins: [], seen: [], follow: null };
  let here = null;   // what the background page said last: { op: 'here', never } or { op: 'off' }
  const say = m => window.postMessage(Object.assign({}, m, { b21helper: 1, to: 'page' }), location.origin);
  const tell = m => alive() ? chrome.runtime.sendMessage(Object.assign({}, m, { b21: 'sites' })).catch(() => null) : Promise.resolve(null);
  // Tells the page the Helper is on its way, so it waits a moment for it before it opens a website. The name says which
  // Helper: after an update, the old one's script finds the new one's here, and leaves without a word.
  const root = document.documentElement, me = String(Math.random());
  root.setAttribute('data-b21-helper', me);

  const num = n => typeof n === 'number' && Number.isFinite(n);
  const from = {   // what the page may say, with its types
    hello: () => { if (here) say(here); },
    state: m => { kept.locked = m.locked !== false; kept.kiosk = m.kiosk !== false; tell({ op: 'state', locked: kept.locked, kiosk: kept.kiosk }); },
    scroll: m => { if ([m.x, m.y, m.dx, m.dy, m.id].every(num)) tell({ op: 'scroll', x: m.x, y: m.y, dx: m.dx, dy: m.dy, id: m.id }); },
    reload: () => { tell({ op: 'reload' }); },
    follow: m => { kept.follow = m.on ? { sound: String(m.sound) } : null; tell({ op: 'follow', on: !!m.on, sound: String(m.sound) }); },
    act: m => { if (Array.isArray(m.f) && m.m && typeof m.m === 'object') tell({ op: 'act', f: m.f, m: m.m }); },
    small: m => { if (typeof m.url === 'string' && m.url.length <= 4000) tell({ op: 'small', url: m.url }); }
  };
  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== window || e.origin !== location.origin || !m || typeof m !== 'object' || m.b21helper !== 1 || m.to !== 'helper') return;
    if (alive() && Object.prototype.hasOwnProperty.call(from, m.op)) from[m.op](m);
  });
  const greet = r => { if (r && (r.op === 'here' || r.op === 'off')) { here = r; say(r); } };
  chrome.runtime.onMessage.addListener((m, sender, answer) => {
    if (sender.id !== chrome.runtime.id || !m || m.b21 !== 'sites') return;
    if (m.op === 'who') return void answer(kept);
    if (m.op === 'wins') { kept.wins = m.wins; return; }
    if (m.op === 'here' || m.op === 'off') return greet(m);
    if (m.op === 'at') { const h = new URL(m.url).hostname.replace(/^www\./, ''); if (h && !kept.seen.includes(h)) kept.seen = kept.seen.concat(h).slice(-100); }
    say(m);
  });
  const start = () => tell(Object.assign({ op: 'hello' }, kept)).then(greet);
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true }); else start();
  addEventListener('pagehide', () => tell({ op: 'bye' }));
  // Another page came in 21Board's tab, then Back. Chrome kept this page whole, but its frames are new to the Helper.
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  // Gone, or updated: the page goes on without it. While a sign-in window is open, the background page stays awake.
  let n = 0;
  const beat = setInterval(() => {
    if (!alive()) {
      clearInterval(beat);
      if (root.getAttribute('data-b21-helper') === me) { root.removeAttribute('data-b21-helper'); say({ op: 'off' }); }
      return;
    }
    if (++n % 20 === 0 && kept.wins.length) tell({ op: 'alive' });
  }, 1000);
})();
