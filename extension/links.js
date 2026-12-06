// 21Board Helper: new-tab links, kept in 21Board's website windows. Isolated world, every frame.
// A website window is a frame named "_new" whose parent is a 21Board page directly under 21Board's top page. The worker
// decides from Chrome's frame tree; the check here only saves asking from every other frame. Then a link, a form, or a
// Ctrl, Shift, or middle click that would open a new tab opens in this window instead. Downloads and links that aren't
// web addresses are left alone. links-main.js does the same for window.open.
(() => {
  if (window === top || window.name !== '_new') return testHook();
  const B = self.B21 || {}, ao = Array.from(location.ancestorOrigins || []);
  if (!(ao.length >= 2 && ao[0] === B.origin && ao[ao.length - 1] === B.origin)) return testHook();
  chrome.runtime.sendMessage({ b21: 'links?' }).then(r => {
    if (!r || !r.on) return testHook();
    const named = n => Array.from(document.querySelectorAll('iframe[name], frame[name]')).some(f => f.name === n);
    const base = () => { const b = document.querySelector('base[target]'); return b ? b.getAttribute('target') : ''; };
    // Whether a target would leave this frame: a new tab, the page above, or a name no frame here has.
    const away = t => {
      const l = String(t || '').trim().toLowerCase();
      if (!l || l === '_self' || l === '_new') return false;
      if (l === '_blank' || l === '_top' || l === '_parent') return true;
      return !named(String(t).trim());
    };
    const linkOf = e => e.composedPath().find(n => n instanceof Element && n.matches('a[href], area[href]')) || null;
    const once = (el, attr) => {
      const had = el.hasAttribute(attr), was = el.getAttribute(attr);
      el.setAttribute(attr, '_self');
      setTimeout(() => { if (had) el.setAttribute(attr, was); else el.removeAttribute(attr); }, 0);
    };
    function onClick(e) {
      const el = linkOf(e);
      if (!el || el.hasAttribute('download') || !/^https?:/i.test(el.href)) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) { e.preventDefault(); e.stopImmediatePropagation(); location.assign(el.href); return; }
      if (e.button !== 0) return;
      if (away(el.hasAttribute('target') ? el.getAttribute('target') : base())) once(el, 'target');
    }
    addEventListener('click', onClick, true);
    addEventListener('auxclick', e => { if (e.button === 1) onClick(e); }, true);
    addEventListener('submit', e => {
      const f = e.target, s = e.submitter;
      if (!(f instanceof HTMLFormElement)) return;
      if (s && s.hasAttribute('formtarget')) { if (away(s.getAttribute('formtarget'))) once(s, 'formtarget'); }
      else if (away(f.hasAttribute('target') ? f.getAttribute('target') : base())) once(f, 'target');
    }, true);
    window.dispatchEvent(new CustomEvent('b21-links'));
    testHook();
  }, () => {});

  // A test build only (origin.js test: true): a page can ask this script to send a board op, so the tests can show the
  // worker never answers one from here.
  function testHook() {
    if (!(self.B21 && self.B21.test)) return;
    window.addEventListener('b21-test-op', e => {
      const op = String(e.detail || '');
      const note = v => document.documentElement.setAttribute('data-b21-test-op', v);
      note('sent');
      chrome.runtime.sendMessage({ b21: op }).then(r => note(r === undefined ? 'none' : JSON.stringify(r)), x => note('error'));
      setTimeout(() => { if (document.documentElement.getAttribute('data-b21-test-op') === 'sent') note('none'); }, 3000);
    });
  }
})();
