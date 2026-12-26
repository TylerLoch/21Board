// 21Board Helper, websites: Live sync, in the website's own world. follow.js does here what a person did on the teacher's
// other device. Both may be signed in to the same account, so this keeps what's sent to once: a point, a post, or a form
// goes out from the device where the person tapped, never again from the copy. The background page runs this function in
// the page, so it can use nothing from outside itself.
// - There: a tap that sends something says so (b21-sent), and it isn't done again on the other device.
// - Here: for a moment after a copied tap (b21-again), anything the page would send stops, as if it was called off. A tap by
//   a person here (b21-mine) ends that moment.
// What only asks or counts still goes: a GET, a GraphQL query, and the page's own log.
// - A page that holds on to a finger or a mouse (setPointerCapture) finds none behind a copied one. That's no error.
self.B21SiteAgain = function () {
  'use strict';
  let until = 0;
  const copied = () => performance.now() < until, say = name => document.dispatchEvent(new Event(name)), stop = (name, f) => document.addEventListener(name, e => { f(); e.stopImmediatePropagation(); }, true);
  stop('b21-again', () => { until = performance.now() + 1500; });
  stop('b21-mine', () => { until = 0; });
  const LOG = /(^|[/_.-])(logs?|logging|log_event|collect|track|tracking|metrics?|beacon|telemetry|analytics|gen_204|jserror|csp-report|rum|impressions?)([/_.-]|$)/i;
  const family = h => h.split('.').slice(-2).join('.'), post = m => /^post$/i.test(m || '');
  const sends = (method, url, body) => {
    if (!/^(post|put|patch|delete)$/i.test(method || '')) return false;
    let u; try { u = new URL(url, document.baseURI); } catch (e) { return false; }
    if (LOG.test(u.pathname) || (family(u.hostname) !== family(location.hostname) && !/(^|[.-])(api|graphql|appsync|firestore|firebaseio|supabase)([.-]|$)/i.test(u.hostname))) return false;
    return !(/graphql/i.test(u.pathname + u.hostname) && typeof body === 'string' && !/\bmutation\b/.test(body));
  };
  // true: it stops here.
  const halt = (method, url, body) => { if (!sends(method, url, body)) return false; if (copied()) return true; say('b21-sent'); return false; };

  const F = HTMLFormElement.prototype, E = Element.prototype, X = XMLHttpRequest.prototype, submit = F.submit, open = X.open, send = X.send, real = window.fetch, asked = new WeakMap();
  F.submit = function () {
    if (post(this.getAttribute('method'))) { if (copied()) return undefined; say('b21-post'); }
    return submit.apply(this, arguments);
  };
  addEventListener('submit', e => { if (copied() && !e.defaultPrevented && post((e.submitter && e.submitter.getAttribute('formmethod')) || e.target.getAttribute('method'))) e.preventDefault(); });
  if (real) window.fetch = function fetch(what, how) {
    const r = what instanceof Request ? what : null;
    if (halt((how && how.method) || (r && r.method), r ? r.url : String(what), how && how.body)) return Promise.reject(new DOMException('The user aborted a request.', 'AbortError'));
    return real.apply(this, arguments);
  };
  X.open = function (method, url) { asked.set(this, [method, String(url)]); return open.apply(this, arguments); };
  X.send = function (body) {
    const a = asked.get(this);
    if (a && halt(a[0], a[1], body)) { setTimeout(() => { for (const t of ['abort', 'loadend']) this.dispatchEvent(new ProgressEvent(t)); }, 0); return undefined; }
    return send.apply(this, arguments);
  };
  for (const k of ['setPointerCapture', 'releasePointerCapture']) {
    const was = E[k];
    E[k] = function () { try { return was.apply(this, arguments); } catch (e) { if (copied()) return undefined; throw e; } };
  }
};
