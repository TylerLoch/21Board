// The Calendar's links: the only file that reaches the network, and the only one that reads keys.json.
// A public Google Calendar link is read through Google's Calendar API with the key in keys.json, beside index.html on
// the board's site. Any other link is read with plain fetch(), and works where its site allows it. Reads take fetch as
// an argument (the page passes window.fetch; tests/calendar-engine.js passes stand-ins). self.B21CalLinks in the page,
// module.exports in Node.
// keys.json is data, read on demand, never kept: it is in no list of files a release saves, so its being there, missing,
// or broken can't touch an update. Missing or broken, it counts as no key, and Google links ask for the .ics file.
(function () {
  'use strict';
  const Ics = typeof module === 'object' && module.exports ? require('./ics.js') : self.B21Ics;
  const EVERY_MS = 6 * 3600e3;                 // a saved link is read again this often while the window shows
  const MAX_BYTES = 5 * 1024 * 1024, WAIT_MS = 20000, MAX_ITEMS = 20000;
  const KEY = /^AIza[0-9A-Za-z_-]{35}$/;
  const BARE = /^[^\s@\/?]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  // Never on a timer from 8 PM to 6 AM.
  const quiet = d => d.getHours() >= 20 || d.getHours() < 6;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const dayAfter = s => { const d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + 1); return ymd(d); };
  const publicUrl = id => 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics';
  const googleHost = h => h === 'calendar.google.com' || h === 'www.google.com';

  // A share link's cid: base64url of the calendar's id.
  function fromCid(s) {
    if (!s) return null;
    if (s.indexOf('@') >= 0) return s;
    try {
      let b = s.replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      const bin = atob(b), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const id = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return id.indexOf('@') > 0 && !/\s/.test(id) ? id : null;
    } catch (e) { return null; }
  }
  // The calendar id in a Google link: its public .ics address, its embed link, or its share link. Else null.
  function googleId(url) {
    let u;
    try { u = new URL(url); } catch (e) { return null; }
    if (u.protocol !== 'https:' || !googleHost(u.hostname)) return null;
    let m = /^\/calendar\/ical\/([^/]+)\/public\/[^/]+\.ics$/.exec(u.pathname);
    if (m) { try { const id = decodeURIComponent(m[1]); return id.indexOf('@') > 0 ? id : null; } catch (e) { return null; } }
    if (/^\/calendar(\/u\/\d+)?\/embed\/?$/.test(u.pathname)) { const src = u.searchParams.get('src'); return src && src.indexOf('@') > 0 ? src : null; }
    if (/^\/calendar(\/u\/\d+)?(\/r)?\/?$/.test(u.pathname)) return fromCid(u.searchParams.get('cid'));
    return null;
  }
  // What the teacher pasted, as { url, googleId } or { error }: webcal:// and http:// read as https://; a Google calendar
  // by its public address, whichever form came; a secret Google address refused ('private'), never read or saved. A bare
  // calendar id only from the sheet's field (bare).
  function normalize(text, o) {
    let s = String(text == null ? '' : text).trim();
    if (o && o.bare && BARE.test(s)) return { url: publicUrl(s), googleId: s };
    s = s.replace(/^webcals?:\/\//i, 'https://').replace(/^http:\/\//i, 'https://');
    if (!s || s.length > 2000) return { error: 'badLink' };
    let u;
    try { u = new URL(s); } catch (e) { return { error: 'badLink' }; }
    if (u.protocol !== 'https:' || !u.hostname) return { error: 'badLink' };
    if (googleHost(u.hostname) && /^\/calendar\/ical\/[^/]+\/private-[^/]*\//.test(u.pathname)) return { error: 'private' };
    const id = googleId(u.href);
    if (id) return { url: publicUrl(id), googleId: id };
    return { url: u.href };
  }

  // keys.json beside index.html: { "googleCalendar": "AIza…" }. Missing, offline, broken, the wrong shape, or a file://
  // page: no key, with one note on the console.
  let noted = false;
  const none = () => { if (!noted) { noted = true; console.info('No Google Calendar key. Google links ask for the .ics file.'); } return null; };
  async function key(fetchFn, href) {
    let url;
    try { url = new URL('../../keys.json', href); } catch (e) { return none(); }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return none();
    try {
      const r = await fetchFn(url.href, { cache: 'no-store', credentials: 'same-origin' });
      if (!r || !r.ok) return none();
      const j = JSON.parse(await r.text());
      if (j && typeof j.googleCalendar === 'string' && KEY.test(j.googleCalendar)) return j.googleCalendar;
    } catch (e) { /* offline, or not JSON */ }
    return none();
  }

  // The Calendar API's answer to events: { name, events } (the text rules of ics.js). Cancelled ones are left out; an
  // all-day span over 31 days keeps 31; a timed one shows at its time in this device's zone, and on each of its days when it
  // lasts 24 hours or more. A private one keeps no title.
  function apiToEvents(json) {
    const name = Ics.textOf(json && json.summary), events = [];
    for (const it of (json && Array.isArray(json.items) ? json.items : [])) {
      if (!it || it.status === 'cancelled' || !it.start) continue;
      const label = it.visibility === 'private' || it.visibility === 'confidential' ? '' : Ics.textOf(it.summary);
      if (typeof it.start.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(it.start.date)) {
        const a = new Date(+it.start.date.slice(0, 4), +it.start.date.slice(5, 7) - 1, +it.start.date.slice(8, 10));
        const e = { d: ymd(a) }, end = it.end && typeof it.end.date === 'string' ? it.end.date : null;
        const n = end ? Math.round((Date.UTC(+end.slice(0, 4), +end.slice(5, 7) - 1, +end.slice(8, 10)) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5) : 1;
        if (n >= 2) e.to = ymd(new Date(a.getFullYear(), a.getMonth(), a.getDate() + Math.min(n, 31) - 1));
        e.label = label;
        events.push(e);
      } else if (typeof it.start.dateTime === 'string') {
        const t = new Date(it.start.dateTime);
        if (isNaN(t)) continue;
        const e = { d: ymd(t) }, to = it.end && typeof it.end.dateTime === 'string' ? Ics.lastDay(t.getTime(), new Date(it.end.dateTime).getTime()) : '';
        if (to) e.to = to;
        e.t = pad(t.getHours()) + ':' + pad(t.getMinutes());
        e.label = label;
        events.push(e);
      }
    }
    return { name, events };
  }

  async function readGoogle(id, o, signal) {
    const k = typeof o.key === 'function' ? await o.key() : o.key;
    if (!k) return { error: 'blocked' };
    const items = [];
    let name = '', token = '';
    for (let page = 0; page < 20 && items.length < MAX_ITEMS; page++) {
      const api = 'https://www.googleapis.com/calendar/v3/calendars/' + encodeURIComponent(id) + '/events?key=' + encodeURIComponent(k) +
        '&singleEvents=true&orderBy=startTime&timeMin=' + o.from + 'T00:00:00Z&timeMax=' + dayAfter(o.to) + 'T00:00:00Z&maxResults=2500' +
        '&fields=summary,nextPageToken,items(status,summary,visibility,start,end)' + (token ? '&pageToken=' + encodeURIComponent(token) : '');
      // (strict-origin-when-cross-origin sends the board's address, which the key's website limit checks)
      const r = await o.fetch(api, { credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin', cache: 'no-store', signal });
      if (r.status === 404) return { error: 'notPublic' };
      if (r.status === 400 || r.status === 401 || r.status === 403) return { error: 'blocked' };
      if (!r.ok) return { error: 'later' };
      let j;
      try { j = await r.json(); } catch (e) { return { error: 'later' }; }
      if (!page) name = j && j.summary;
      if (j && Array.isArray(j.items)) items.push(...j.items.slice(0, MAX_ITEMS - items.length));
      token = j && typeof j.nextPageToken === 'string' ? j.nextPageToken : '';
      if (!token) break;
    }
    const got = apiToEvents({ summary: name, items }), f = Ics.finish(got.events, o);
    return { name: got.name, events: f.events, total: f.total, cut: f.cut };
  }

  // The body as bytes, up to 5 MB (null past it).
  async function bodyOf(r) {
    if (r.body && typeof r.body.getReader === 'function') {
      const reader = r.body.getReader(), parts = [];
      let n = 0;
      for (;;) {
        const x = await reader.read();
        if (x.done) break;
        n += x.value.length;
        if (n > MAX_BYTES) { try { await reader.cancel(); } catch (e) { /* gone */ } return null; }
        parts.push(x.value);
      }
      const out = new Uint8Array(n);
      let i = 0;
      for (const p of parts) { out.set(p, i); i += p.length; }
      return out;
    }
    const b = new Uint8Array(await r.arrayBuffer());
    return b.length > MAX_BYTES ? null : b;
  }
  async function readOther(url, o, signal) {
    let r;
    try { r = await o.fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'follow', signal }); }
    catch (e) { return { error: signal && signal.aborted ? 'later' : 'blocked' }; }   // (the site doesn't allow it, or the network)
    if (!r.ok) return { error: 'badLink' };
    if (+r.headers.get('content-length') > MAX_BYTES) return { error: 'tooBig' };
    if (/text\/html/i.test(r.headers.get('content-type') || '')) return { error: 'webpage' };
    const bytes = await bodyOf(r);
    if (!bytes) return { error: 'tooBig' };
    if (new TextDecoder('utf-8').decode(bytes.subarray(0, 512)).replace(/^﻿/, '').trimStart().charAt(0) === '<') return { error: 'webpage' };
    const p = Ics.parse(bytes, o);
    if (p.tooBig) return { error: 'tooBig' };
    if (p.bad) return { error: 'notCal' };
    return { name: p.name, events: p.events, total: p.total, cut: p.cut };
  }
  // A link's dates: { name, events, total, cut } or { error }. o: { fetch, key (a string, null, or a function that
  // reads keys.json), from, to, cap, today, onLine }. A 20-second wait covers the whole read.
  async function read(link, o) {
    const online = o.onLine !== undefined ? o.onLine : !(typeof navigator !== 'undefined' && navigator.onLine === false);
    if (!online) return { error: 'offline' };
    const n = normalize(link.url);
    if (n.error) return { error: n.error };   // (a saved link can come from a file: a secret Google address is refused here too)
    const id = link.googleId || googleId(link.url);
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, signal = ctl ? ctl.signal : undefined;
    let timer;
    const late = new Promise(res => { timer = setTimeout(() => { if (ctl) ctl.abort(); res({ error: 'later' }); }, o.wait || WAIT_MS); });
    try {
      return await Promise.race([id ? readGoogle(id, o, signal) : readOther(link.url, o, signal), late]);
    } catch (e) { return { error: id ? 'later' : 'blocked' }; } finally { clearTimeout(timer); }
  }

  const Links = { EVERY_MS, quiet, normalize, googleId, publicUrl, key, read, apiToEvents };
  if (typeof module === 'object' && module.exports) module.exports = Links;
  else self.B21CalLinks = Links;
})();
