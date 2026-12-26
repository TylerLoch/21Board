// 21Board Helper, websites: Live sync, in the website's own world. follow.js does here what a person did on the teacher's
// other device. Both may be signed in to one account, so what a tap sends must go once: a point, a post, or a save. So a
// copy never sends. After a copied tap, key, or word (b21-again), whatever the page sends is held, for HOLD, until a person
// touches this device (b21-mine). Held means it never ends: the page waits, with no error for the class to see. The page is
// told apart by what it asks: a GET, a search, a GraphQL query, and a video's own requests go on, and so does what it was
// sending anyway with nobody touching it, such as asking for news. The background page runs this function in the page, so it
// can use nothing from outside itself.
// - A page that holds on to a finger or a mouse (setPointerCapture) finds none behind a copied one. That's no error.
self.B21SiteAgain = function () {
  'use strict';
  const MARK = Symbol.for('b21-again');
  if (document[MARK]) return;
  Object.defineProperty(document, MARK, { value: true });
  const HOLD = 15000, TALK = 2500, now = () => performance.now();
  let copy = -1e9, hand = -1e9;
  const copied = ms => copy > hand && now() - copy < ms, idle = () => now() - copy > HOLD && now() - hand > 3000;
  const say = name => document.dispatchEvent(new Event(name)), hear = (name, f) => document.addEventListener(name, e => { f(); e.stopImmediatePropagation(); }, true);
  hear('b21-again', () => { copy = now(); });
  hear('b21-mine', () => { hand = now(); });

  const READS = /^(_?search|query|queries|find|lookup|autocomplete|suggest(ions?)?|typeahead|filter|preview|translate)$/i;
  const usual = new Map();   // what the page sends with nobody touching it: its address -> how often
  // Where a request that sends something goes, or '' for one that only asks.
  const sends = (method, url, body) => {
    if (!method || /^(get|head|options)$/i.test(method)) return '';
    let u; try { u = new URL(url, document.baseURI); } catch (e) { return ''; }
    const last = u.pathname.replace(/\/+$/, '').split('/').pop(), all = u.origin + u.pathname;
    if (READS.test(last) || /(^|\.)googlevideo\.com$/.test(u.hostname)) return '';
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname) && /^\/youtubei\/v1\/(player|next|browse|search|guide|get_|att\/|log)/.test(u.pathname)) return '';
    if (/graphql/i.test(all) && typeof body === 'string' && /"query"\s*:\s*"\s*(query\b|\{|fragment\b)/.test(body) && !/\bmutation\b/.test(body)) return '';
    return all;
  };
  // true: it's held.
  const held = (method, url, body) => {
    const k = sends(method, url, body);
    if (!k) return false;
    if (copied(HOLD) && !(usual.get(k) >= 2)) { say('b21-held'); return true; }
    if (idle()) usual.set(k, (usual.get(k) || 0) + 1);
    return false;
  };

  const F = HTMLFormElement.prototype, E = Element.prototype, X = XMLHttpRequest.prototype, submit = F.submit, open = X.open, send = X.send, real = window.fetch, beacon = navigator.sendBeacon, asked = new WeakMap(), post = m => /^post$/i.test(m || '');
  F.submit = function () {
    if (post(this.getAttribute('method'))) { if (copied(HOLD)) { say('b21-held'); return undefined; } say('b21-post'); }
    return submit.apply(this, arguments);
  };
  addEventListener('submit', e => { if (copied(HOLD) && !e.defaultPrevented && post((e.submitter && e.submitter.getAttribute('formmethod')) || e.target.getAttribute('method'))) e.preventDefault(); });
  if (real) window.fetch = function fetch(what, how) {
    const r = what instanceof Request ? what : null;
    return held((how && how.method) || (r && r.method), r ? r.url : String(what), how && how.body) ? new Promise(() => {}) : real.apply(this, arguments);
  };
  X.open = function (method, url) { asked.set(this, [method, String(url)]); return open.apply(this, arguments); };
  X.send = function (body) { const a = asked.get(this); return a && held(a[0], a[1], body) ? undefined : send.apply(this, arguments); };
  if (beacon) Navigator.prototype.sendBeacon = function () { return copied(HOLD) ? true : beacon.apply(this, arguments); };
  // A socket's messages can't be told apart, so for a moment after a copy none go but its heartbeat.
  const S = window.WebSocket && WebSocket.prototype, talk = S && S.send, beat = m => typeof m === 'string' && (m.length < 3 || (m.length < 200 && /\b(ping|pong|heartbeat|keep-?alive)\b/i.test(m)));
  if (S) S.send = function (m) { return copied(TALK) && !beat(m) ? undefined : talk.apply(this, arguments); };
  for (const k of ['setPointerCapture', 'releasePointerCapture']) {
    const was = E[k];
    E[k] = function () { try { return was.apply(this, arguments); } catch (e) { if (copied(HOLD)) return undefined; throw e; } };
  }
};
