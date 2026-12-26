// 21Board Helper, websites: in a website window, after each page load. It keeps new-tab links in the window, tells the
// Helper the page's title, and scrolls the page for a drag in Zoom. It reads nothing else.
(() => {
  'use strict';
  if (self.b21site && self.b21site()) return;   // (here already, from this same Helper)
  const alive = () => !!(chrome.runtime && chrome.runtime.id);   // (false once the Helper updates or goes away)
  self.b21site = alive;
  const tell = m => { if (alive()) chrome.runtime.sendMessage(Object.assign({ b21: 'sites' }, m)).catch(() => {}); };

  // ---- Links and forms that would open a new tab. Not downloads.
  const named = n => Array.from(document.querySelectorAll('iframe[name], frame[name]')).some(f => f.name === n);
  const away = t => { const n = String(t || '').trim(), l = n.toLowerCase(); return !!l && l !== '_self' && l !== '_new' && (l === '_blank' || l === '_top' || l === '_parent' || !named(n)); };
  const base = () => { const b = document.querySelector('base[target]'); return b ? b.getAttribute('target') : ''; };
  const targetOf = (el, attr) => el.hasAttribute(attr) ? el.getAttribute(attr) : base();
  const stay = (el, attr) => {   // for this one click
    const had = el.getAttribute(attr);
    el.setAttribute(attr, '_self');
    setTimeout(() => { if (had === null) el.removeAttribute(attr); else el.setAttribute(attr, had); }, 0);
  };
  function click(e) {
    const el = alive() && e.composedPath().find(n => n instanceof Element && n.matches('a[href], area[href]'));
    if (el && /^(mailto|tel|sms):/i.test(el.href)) return e.preventDefault();   // (a window can't open these, and would lose the page)
    if (!el || el.hasAttribute('download') || !/^https?:/i.test(el.href)) return;
    if (e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); location.assign(el.href); return; }
    if (e.button === 0 && away(targetOf(el, 'target'))) stay(el, 'target');
  }
  addEventListener('click', click, true);
  addEventListener('auxclick', e => { if (e.button === 1) click(e); }, true);
  addEventListener('submit', e => {
    const f = e.target, s = e.submitter;
    if (!alive() || !(f instanceof HTMLFormElement)) return;
    if (s && s.hasAttribute('formtarget')) { if (away(s.getAttribute('formtarget'))) stay(s, 'formtarget'); } else if (away(targetOf(f, 'target'))) stay(f, 'target');
  }, true);

  // ---- The first tap, so Back passes over a page that sent itself on
  const tap = e => { if (!e.isTrusted) return; for (const t of ['pointerdown', 'keydown']) removeEventListener(t, tap, true); tell({ op: 'tap' }); };
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, tap, true);

  // ---- The title, and the answer's status, for a sign-in page that turns a window away
  let said = null, wait = 0;
  const nav = performance.getEntriesByType('navigation')[0];
  const title = () => { wait = 0; const t = document.title.slice(0, 200); if (t !== said) { said = t; tell({ op: 'page', title: t, status: (nav && nav.responseStatus) || 0 }); } };
  const soon = () => { if (!wait) wait = setTimeout(title, 200); };
  const watch = () => { title(); if (document.head) new MutationObserver(soon).observe(document.head, { childList: true, subtree: true, characterData: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch, { once: true }); else watch();

  // ---- Service workers (page.js says why)
  const sweep = () => { try { if (alive()) navigator.serviceWorker.getRegistrations().then(all => all.forEach(r => r.unregister()), () => {}); } catch (e) { /* a page with no origin of its own has none */ } };
  sweep(); addEventListener('load', sweep); for (const s of [0.3, 1, 3, 15]) setTimeout(sweep, s * 1000);

  // ---- A drag in Zoom, past the edge of what's loaded. id: one drag. It scrolls one part, picked as the drag starts.
  let drag = 0, part = null;
  const scrolls = (el, dx, dy) => {
    const s = getComputedStyle(el), y = Math.abs(dy) >= Math.abs(dx);
    if (!/auto|scroll|overlay/.test(y ? s.overflowY : s.overflowX)) return false;
    const at = y ? el.scrollTop : el.scrollLeft, most = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    return (y ? dy : dx) < 0 ? at > 0 : at < most - 1;
  };
  chrome.runtime.onMessage.addListener((m, from) => {
    if (from.id !== chrome.runtime.id || !m || m.b21 !== 'sites') return;
    if (m.op === 'reload') location.reload();
    if (m.op !== 'scroll') return;
    if (self.b21hand) self.b21hand();   // (follow.js: a person's drag)
    const page = document.scrollingElement || document.documentElement;
    if (m.id !== drag) {
      drag = m.id;
      part = document.elementFromPoint(m.x, m.y);
      while (part && part !== page && !scrolls(part, m.dx, m.dy)) part = part.parentElement || (part.getRootNode() instanceof ShadowRoot ? part.getRootNode().host : null);
    }
    (part && part.isConnected ? part : page).scrollBy({ left: m.dx, top: m.dy, behavior: 'instant' });
  });
})();
