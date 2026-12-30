// 21Board Helper, websites: Live sync, in the website's own world. follow.js does here what a person did on the teacher's
// other device. Both may be signed in to one account, so what a tap sends must go once: a point, a post, or a save. So a
// copy never sends. After a copied tap, key, or word (b21-again), what the page would send is held until a person touches
// this device (b21-mine). The other device sent the same thing, so its answer comes over (b21-want there, b21-give back),
// and the page here goes on with that. Both then show what the website said. With no answer, the page waits, and
// follow.js loads it again once nobody's busy.
// - Told apart by what it asks: a GET, a search, a GraphQL query, a video's own requests, and one that asks to hear of
//   changes go on. So does what the page was sending anyway with nobody touching it, such as asking for news.
// - Where someone typed (b21-typed), a hold lasts only a moment, since a save there is this device's own.
// - Never asked for: an answer from an address that signs someone in, or that opens a line of this device's own.
// - A page that holds on to a finger or a mouse (setPointerCapture) finds none behind a copied one. That's no error.
// The background page runs this function in the page, so it can use nothing from outside itself.
self.B21SiteAgain = function () {
  'use strict';
  const MARK = Symbol.for('b21-again');
  if (document[MARK]) return;
  Object.defineProperty(document, MARK, { value: true });
  const TALK = 2500, WAIT = 6000, KEEP = 20000, MOST = 300000, now = () => performance.now();
  let copy = -1e9, hand = -1e9, typed = false, on = true, count = 0;
  const follows = () => on && copy > hand, copied = () => follows() && (!typed || now() - copy < TALK);
  const say = (name, v) => document.dispatchEvent(new CustomEvent(name, { detail: JSON.stringify(v === undefined ? 0 : v) }));
  const hear = (name, f) => document.addEventListener(name, e => { e.stopImmediatePropagation(); let v = null; try { v = JSON.parse(e.detail); } catch (x) { /* none */ } f(v); }, true);
  hear('b21-again', () => { copy = now(); });
  hear('b21-mine', () => { hand = now(); });
  hear('b21-typed', () => { typed = true; });
  hear('b21-on', v => { on = !!v; });

  // ---- What a request asks. null: it sends nothing.
  const READS = /^(_?search|query|queries|find|lookup|autocomplete|suggest(ions?)?|typeahead|filter|preview|translate)$/i;
  const LOG = /(^|[/_.-])(logs?|logging|log_?event|gen_?204|collect|events?|analytics|telemetry|metrics?|stats?|track(ing|er)?|beacon|pixel|ping|rum|reports?|reporting|csp|heartbeat)([/_.-]|$)/i;
  const SIGN = /(^|[/_.-])(token|oauth2?|auth\w*|log-?in|log-?on|sign-?in|sessions?|password|sso|saml|channel)([/_.-]|$)/i;
  const HEARS = /\/listen\/channel$|signalr|\/negotiate$|socket\.io|sockjs|engine\.io|long-?poll|\/subscri(be|ptions?)$|\/broadcasting\/auth$|\/pusher\/auth$/i;
  const loose = s => s.slice(0, 1000).replace(/[0-9a-f]{8,}|\d+/gi, '#').slice(0, 400);
  const words = b => (typeof b === 'string' ? b : b instanceof URLSearchParams ? String(b) : b instanceof FormData ? Array.from(b.entries(), ([k, v]) => k + '=' + (typeof v === 'string' ? v : '')).join('&') : '');
  function asks(method, url, body) {
    if (!on || !method || /^(get|head|options)$/i.test(method)) return null;
    let u; try { u = new URL(url, document.baseURI); } catch (e) { return null; }
    const last = u.pathname.replace(/\/+$/, '').split('/').pop(), at = u.origin + u.pathname, b = words(body);
    if (READS.test(last) || HEARS.test(u.pathname) || /(^|\.)googlevideo\.com$/.test(u.hostname)) return null;
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname) && /^\/youtubei\/v1\/(player|next|browse|search|guide|get_|att\/|log)/.test(u.pathname)) return null;
    if (/graphql/i.test(at) && /"query"\s*:\s*"\s*(query\b|\{|fragment\b)/.test(b) && !/\bmutation\b/.test(b)) return null;
    return { m: method.toUpperCase(), p: at + loose(u.search), b: loose(b) };
  }
  const usual = new Map();   // what the page sends with nobody touching it: what it asks -> how often
  function held(q) {
    const k = q.m + q.p + q.b.slice(0, 160);
    if (copied() && !(usual.get(k) >= 2)) return true;
    if (now() - Math.max(copy, hand) > 3000) usual.set(k, (usual.get(k) || 0) + 1);
    return false;
  }

  // ---- Held here: the answer the other device got ends it. late: how many have waited too long for one.
  const waits = new Map(); let late = 0;
  function hold(q, done) {
    const i = ++count + '.' + Math.random().toString(36).slice(2, 9), path = q.p.replace(/^\w+:\/\/[^/]*/, '');
    const w = { late: false, end(v) { if (!waits.delete(i)) return; clearTimeout(w.t); if (w.late) say('b21-held', --late); if (v) done(v); } };
    waits.set(i, w);
    w.t = setTimeout(() => { if (LOG.test(path) || LOG.test(new URL(q.p).hostname)) w.end({ s: 204 }); else { w.late = true; say('b21-held', ++late); } }, WAIT);
    if (!SIGN.test(path)) say('b21-want', { i, m: q.m, p: q.p, b: q.b });
    return w;
  }
  hear('b21-got', v => { const w = v && waits.get(v.i); if (w && Number.isInteger(v.s)) w.end(v); });

  // ---- Sent here, by a person: the answers, kept a moment for the other device to ask for.
  const outs = [], wants = [];
  const sent = q => { const o = { m: q.m, p: q.p, b: q.b, at: now(), v: null }; outs.push(o); while (outs.length > 30 || now() - outs[0].at > KEEP) outs.shift(); return o; };
  const lose = o => { const i = outs.indexOf(o); if (i >= 0) outs.splice(i, 1); };
  function give() {
    for (const w of wants.slice()) {
      const like = outs.filter(o => o.m === w.m && o.p === w.p && now() - o.at < KEEP), o = like.find(x => x.b === w.b) || like.find(x => x.b.slice(0, 24) === w.b.slice(0, 24));
      if (o && !o.v) continue;
      if (o || now() - w.at > KEEP) wants.splice(wants.indexOf(w), 1);
      if (o) { lose(o); say('b21-give', Object.assign({ i: w.i }, o.v)); }
    }
  }
  const came = (o, v) => { o.v = v; give(); };
  hear('b21-ask', w => { if (!w || typeof w.i !== 'string') return; wants.push({ i: w.i, m: String(w.m), p: String(w.p), b: String(w.b), at: now() }); if (wants.length > 40) wants.shift(); give(); });
  const pack = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
  const open1 = d => Uint8Array.from(atob(d || ''), c => c.charCodeAt(0));
  const read = (o, res) => {
    if (res.type === 'opaque' || res.type === 'opaqueredirect') return came(o, { s: 204 });
    const body = res.clone().body, all = []; let size = 0;
    if (!body) return came(o, { s: res.status });
    const from = body.getReader(), next = ({ done, value }) => {
      if (done) { const b = new Uint8Array(size); let at = 0; for (const a of all) { b.set(a, at); at += a.length; } return came(o, { s: res.status, t: res.headers.get('content-type') || '', d: pack(b) }); }
      all.push(value); size += value.length;
      if (size <= MOST && now() - o.at < KEEP) return from.read().then(next);
      lose(o); return from.cancel();   // (too big, or one that never ends)
    };
    return from.read().then(next).catch(() => lose(o));
  };

  // ---- fetch
  const real = window.fetch;
  const answer = (v, url) => {
    const s = v.s >= 200 && v.s < 600 ? v.s : 200, r = new Response([204, 205, 304].includes(s) ? null : open1(v.d), { status: s, headers: v.t ? { 'content-type': v.t } : {} });
    Object.defineProperty(r, 'url', { value: url });
    return r;
  };
  if (real) window.fetch = function fetch(what, how) {
    const r = what instanceof Request ? what : null, url = r ? r.url : String(what), q = asks((how && how.method) || (r && r.method), url, how && how.body), stop = (how && how.signal) || (r && r.signal);
    if (q && held(q)) return new Promise((ok, no) => {
      if (stop && stop.aborted) { no(stop.reason); return; }
      const w = hold(q, v => { if (v.s) ok(answer(v, new URL(url, document.baseURI).href)); else no(new TypeError('Failed to fetch')); });
      if (stop) stop.addEventListener('abort', () => { w.end(null); no(stop.reason); }, { once: true });
    });
    const p = real.apply(this, arguments);
    if (q) { const o = sent(q); p.then(res => read(o, res), () => came(o, { s: 0 })); }
    return p;
  };

  // ---- XMLHttpRequest
  const X = XMLHttpRequest.prototype, open = X.open, send = X.send, abort = X.abort, asked = new WeakMap(), MADE = ['readyState', 'status', 'statusText', 'responseURL', 'response', 'responseText', 'getResponseHeader', 'getAllResponseHeaders'];
  function finish(x, url, v) {
    const put = (k, val) => Object.defineProperty(x, k, { configurable: true, value: val }), bytes = open1(v.d), t = x.responseType, text = () => new TextDecoder().decode(bytes), json = () => { try { return JSON.parse(text()); } catch (e) { return null; } };
    put('readyState', 4); put('status', v.s); put('statusText', ''); put('responseURL', v.s ? url : '');
    put('response', !v.s ? (t && t !== 'text' ? null : '') : t === 'json' ? json() : t === 'arraybuffer' ? bytes.buffer : t === 'blob' ? new Blob([bytes], { type: v.t || '' }) : t === 'document' ? null : text());
    if (!t || t === 'text') put('responseText', x.response);
    put('getResponseHeader', n => (/^content-type$/i.test(n) && v.t ? v.t : null)); put('getAllResponseHeaders', () => (v.t ? 'content-type: ' + v.t + '\r\n' : ''));
    x.dispatchEvent(new Event('readystatechange'));
    for (const e of [v.s ? 'load' : 'error', 'loadend']) x.dispatchEvent(new ProgressEvent(e, { loaded: bytes.length, total: bytes.length }));
  }
  X.open = function (method, url, wait) {
    const had = asked.get(this);
    if (had && had.w) had.w.end(null);
    for (const k of MADE) if (Object.prototype.hasOwnProperty.call(this, k)) delete this[k];
    asked.set(this, { method, url: String(url), now: wait === false && arguments.length > 2, w: null });
    return open.apply(this, arguments);
  };
  X.send = function (body) {
    const a = asked.get(this), q = a && asks(a.method, a.url, body), x = this;
    if (q && held(q)) { if (!a.now) { const url = new URL(a.url, document.baseURI).href; a.w = hold(q, v => finish(x, url, v)); } return undefined; }
    if (q) {
      const o = sent(q);
      x.addEventListener('loadend', () => {
        const t = x.responseType, d = !x.status ? null : !t || t === 'text' ? new TextEncoder().encode(x.responseText).buffer : t === 'json' ? new TextEncoder().encode(JSON.stringify(x.response)).buffer : t === 'arraybuffer' ? x.response : undefined;
        if (d === undefined || (d && d.byteLength > MOST)) lose(o); else came(o, d ? { s: x.status, t: x.getResponseHeader('content-type') || '', d: pack(d) } : { s: x.status || 0 });
      }, { once: true });
    }
    return send.apply(this, arguments);
  };
  X.abort = function () { const a = asked.get(this); if (a && a.w) a.w.end(null); return abort.apply(this, arguments); };

  // ---- Forms, beacons, and sockets. A form a copy sends goes nowhere: the other device's window follows where it leads.
  const F = HTMLFormElement.prototype, submit = F.submit, beacon = navigator.sendBeacon, post = m => /^post$/i.test(m || '');
  F.submit = function () {
    if (post(this.getAttribute('method'))) { if (copied()) return undefined; say('b21-post'); }
    return submit.apply(this, arguments);
  };
  addEventListener('submit', e => { if (copied() && !e.defaultPrevented && post((e.submitter && e.submitter.getAttribute('formmethod')) || e.target.getAttribute('method'))) e.preventDefault(); });
  if (beacon) Navigator.prototype.sendBeacon = function () { return copied() ? true : beacon.apply(this, arguments); };
  // A socket's messages can't be told apart, so for a moment after a copy none go but its heartbeat, and the ones that ask to
  // hear something.
  const S = window.WebSocket && WebSocket.prototype, talk = S && S.send;
  const ASK = '[\\w:./-]*(subscribe|listen|watch|join|auth|init|connect|handshake|identify)', ASKS = new RegExp('"(type|event|action|op|cmd|command|method|kind|name)"\\s*:\\s*"' + ASK + '|^\\d*\\[("[^"]*",\\s*|null,\\s*){0,4}"' + ASK + '|^(connect|subscribe)\\r?\\n', 'i');
  const free = m => typeof m === 'string' && (m.length < 3 || (m.length < 200 && /\b(ping|pong|heartbeat|keep-?alive)\b/i.test(m)) || ASKS.test(m.slice(0, 300)));
  if (S) S.send = function (m) { return follows() && now() - copy < TALK && !free(m) ? undefined : talk.apply(this, arguments); };
  for (const k of ['setPointerCapture', 'releasePointerCapture']) {
    const was = Element.prototype[k];
    Element.prototype[k] = function () { try { return was.apply(this, arguments); } catch (e) { if (follows()) return undefined; throw e; } };
  }
};
