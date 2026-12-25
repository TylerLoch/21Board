// 21Board Helper, websites: window.open in a website window. The background page runs this function in the website's own
// world, so it can use nothing from outside itself. signin: hosts that may open a real window, or [] on a locked board
// and in a kiosk. Every other pop-up opens in this window, and the website gets a stand-in for it.
// This only makes pop-ups feel right. A website can get around it, so background.js checks every window that opens.
self.B21SitePage = function (signin) {
  'use strict';
  const real = window.open, under = (h, d) => h === d || h.endsWith('.' + d);
  const goes = u => { try { const x = new URL(String(u), document.baseURI); return /^https?:$/.test(x.protocol) ? x : null; } catch (e) { return null; } };
  const here = u => { const x = goes(u); if (x) location.assign(x.href); };
  const named = n => Array.from(document.querySelectorAll('iframe[name], frame[name]')).some(f => f.name === n);
  const isSignin = x => signin.some(d => under(x.hostname, d) && !under(location.hostname, d));
  const standIn = () => {
    const loc = { assign: here, replace: here, toString: () => 'about:blank' };
    Object.defineProperty(loc, 'href', { get: () => 'about:blank', set: here });
    const w = { closed: false, opener: null, close() { w.closed = true; }, focus() {}, blur() {}, postMessage() {} };
    return Object.defineProperty(w, 'location', { get: () => loc, set: here });
  };
  window.open = function (url, target, features) {
    const t = target == null || target === '' ? '_blank' : String(target), blank = url == null || url === '' || String(url) === 'about:blank', to = blank ? null : goes(url);
    if (/^_(self|new)$/i.test(t) || named(t)) return real.apply(this, arguments);
    if (signin.length && (blank || (to && isSignin(to)))) {
      const tapped = !navigator.userActivation || navigator.userActivation.isActive;   // (opening one uses the tap up)
      const w = real.call(window, blank ? '' : to.href, t, features || 'popup,width=520,height=680');
      if (w || !tapped || /noopener|noreferrer/i.test(features || '')) return w;   // (else this page opened before the Helper came, and may open none)
    }
    if (to) location.assign(to.href);
    return standIn();
  };
  // A website's service worker answers with the website's own headers, past every rule. So a website that refuses would
  // open once, and never again. Kept off, each page comes from the website. early.js does this before the page comes, and
  // frame.js takes off one that's there.
  const sw = window.ServiceWorkerContainer && ServiceWorkerContainer.prototype;
  if (sw) sw.register = function register() { return Promise.reject(new DOMException('Service workers are off here.', 'SecurityError')); };
};
