// 21Board Helper: window.open in a website window. Main world, every frame. Off until links.js says this frame is a
// website window (the b21-links event). Then window.open aimed outside the frame loads here and returns a stand-in
// window, so "w = open(); w.location = url" lands here too. _self, _new, and names of frames inside the site behave as
// before. A page can send b21-links itself; that only keeps its own links in its own frame.
(() => {
  if (window === top) return;
  window.addEventListener('b21-links', () => {
    if (window.name !== '_new') return;
    const realOpen = window.open;
    const go = u => { try { const x = new URL(String(u), location.href); if (/^https?:$/.test(x.protocol)) location.assign(x.href); } catch (e) { /* not an address */ } };
    const named = n => Array.from(document.querySelectorAll('iframe[name], frame[name]')).some(f => f.name === n);
    const standIn = () => {
      const loc = { assign: go, replace: go, toString: () => 'about:blank' };
      Object.defineProperty(loc, 'href', { get: () => 'about:blank', set: go });
      const w = { closed: false, close() {}, focus() {}, blur() {}, postMessage() {}, opener: null };
      Object.defineProperty(w, 'location', { get: () => loc, set: go });
      return w;
    };
    window.open = function (url, target) {
      const t = target == null || target === '' ? '_blank' : String(target), l = t.toLowerCase();
      if (l === '_self' || l === '_new' || named(t)) return realOpen.apply(this, arguments);
      const w = standIn();
      if (url && String(url) !== 'about:blank') go(url);
      return w;
    };
  }, { once: true });
})();
