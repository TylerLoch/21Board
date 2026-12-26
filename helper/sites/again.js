// 21Board Helper, websites: Live sync, in the website's own world. follow.js does here what a person did on the teacher's
// other device. This keeps two things right while it does. The background page runs this function in the page, so it can
// use nothing from outside itself.
// - A form the page posts by itself is posted once, by the device where the person tapped, never by the copy.
// - A page that holds on to a finger or a mouse (setPointerCapture) finds none behind a copied one. That's no error.
self.B21SiteAgain = function () {
  'use strict';
  let until = 0;
  const copied = () => performance.now() < until, F = HTMLFormElement.prototype, E = Element.prototype, submit = F.submit;
  document.addEventListener('b21-again', e => { until = performance.now() + 1500; e.stopImmediatePropagation(); }, true);
  F.submit = function () {
    if (/^post$/i.test(this.getAttribute('method') || '')) { if (copied()) return undefined; document.dispatchEvent(new Event('b21-post')); }
    return submit.apply(this, arguments);
  };
  addEventListener('submit', e => { if (copied() && !e.defaultPrevented && /^post$/i.test((e.submitter && e.submitter.getAttribute('formmethod')) || e.target.getAttribute('method') || '')) e.preventDefault(); });
  for (const k of ['setPointerCapture', 'releasePointerCapture']) {
    const real = E[k];
    E[k] = function () { try { return real.apply(this, arguments); } catch (e) { if (copied()) return undefined; throw e; } };
  }
};
