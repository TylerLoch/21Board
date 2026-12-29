// The Calendar's .ics reader: a file, pasted text, or a link's body, to { name, events, total, cut, bad }. Pure: no page,
// no network. self.B21Ics in the page, module.exports in Node (tests/calendar-engine.js).
// It keeps each event's days, title, and start time, and nothing else: notes, places, and guests are never read, and an
// event marked private keeps no title.
// Repeating events are filled in through the window of dates kept (July 1 of this school year to June 30 a year after
// it ends). Every time shows in the device's time zone; an all-day event stays on its date.
(function () {
  'use strict';
  const MAX_BYTES = 5 * 1024 * 1024, MAX_READ = 20000, MAX_STEPS = 20000, MAX_ALL = 2e6, MAX_OUT = 60000, MAX_RUN = 31;
  const KEEP = { DTSTART: 1, DTEND: 1, DURATION: 1, SUMMARY: 1, RRULE: 1, RDATE: 1, EXDATE: 1, 'RECURRENCE-ID': 1, UID: 1, STATUS: 1, CLASS: 1 };
  const WINDOWS = {
    'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver',
    'Pacific Standard Time': 'America/Los_Angeles', 'Alaskan Standard Time': 'America/Anchorage', 'Hawaiian Standard Time': 'Pacific/Honolulu',
    'US Mountain Standard Time': 'America/Phoenix', 'UTC': 'UTC', 'GMT Standard Time': 'Europe/London'
  };
  const pad = n => String(n).padStart(2, '0');
  const cut = (s, n) => Array.from(s).slice(0, n).join('');

  // ---- Days as numbers (days since 1970-01-01), so date math never meets a time change.
  const num = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
  const ofNum = n => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
  const dstr = n => { const x = ofNum(n); return x.y + '-' + pad(x.m) + '-' + pad(x.d); };
  const strNum = s => num(+s.slice(0, 4), +s.slice(5, 7), +s.slice(8, 10));
  const wday = n => ((n % 7) + 11) % 7;   // 0 Sunday (1970-01-01 was a Thursday)
  const monthDays = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

  // ---- Time zones: a wall time in a zone to an instant, with one formatter per zone. A zone Intl doesn't know: null.
  const fmts = new Map();
  function fmtFor(zone) {
    if (fmts.has(zone)) return fmts.get(zone);
    let f = null;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { f = null; }
    fmts.set(zone, f);
    return f;
  }
  function zoneOf(tzid) {
    if (!tzid) return null;
    const z = WINDOWS[tzid] || tzid;
    if (z === 'UTC') return 'UTC';
    return fmtFor(z) ? z : null;
  }
  function wallIn(zone, ms) {
    const p = {};
    for (const x of fmtFor(zone).formatToParts(new Date(ms))) p[x.type] = x.value;
    return Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute);
  }
  // A wall time (y, m, d, h, mi, s) in zone: 'UTC', an IANA zone, or null (floating: the device's own time).
  function instant(zone, y, m, d, h, mi, s) {
    if (zone === 'UTC') return Date.UTC(y, m - 1, d, h, mi, s);
    if (!zone) return new Date(y, m - 1, d, h, mi, s).getTime();
    const want = Date.UTC(y, m - 1, d, h, mi, 0);
    let guess = want;
    for (let i = 0; i < 3; i++) { const diff = wallIn(zone, guess) - want; if (!diff) break; guess -= diff; }
    return guess + s * 1000;
  }
  const local = ms => { const t = new Date(ms); return { d: t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()), t: pad(t.getHours()) + ':' + pad(t.getMinutes()) }; };

  // The last day of a timed event that starts at a and ends at b (instants), when it lasts 24 hours or more, else ''. By the
  // device's clock, so a time change never counts as an hour. One that ends at midnight ends the day before.
  function lastDay(a, b) {
    if (!(b > a)) return '';
    const A = local(a), B = local(b), from = strNum(A.d);
    let n = strNum(B.d) - from;
    if (n < 1 || (n === 1 && B.t < A.t)) return '';
    if (B.t === '00:00') n--;
    return n < 1 ? '' : dstr(from + Math.min(n, MAX_RUN - 1));
  }

  // ---- Lines: unfolded (on bytes, before decoding, so a fold inside a letter reads whole), then split.
  function linesOf(input) {
    let text;
    if (typeof input === 'string') {
      text = input.replace(/^﻿/, '').replace(/\r\n[ \t]|\n[ \t]|\r[ \t]/g, '');
    } else {
      const b = input, out = new Uint8Array(b.length);
      let i = b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF ? 3 : 0, n = 0;
      while (i < b.length) {
        const c = b[i];
        if (c === 13 && b[i + 1] === 10 && (b[i + 2] === 32 || b[i + 2] === 9)) { i += 3; continue; }
        if ((c === 10 || c === 13) && (b[i + 1] === 32 || b[i + 1] === 9)) { i += 2; continue; }
        out[n++] = c; i++;
      }
      text = new TextDecoder('utf-8').decode(out.subarray(0, n));
    }
    return text.split(/\r\n|\n|\r/);
  }
  // NAME;PARAM=value;…:value, split at the first ':' outside double quotes.
  function lineOf(line) {
    let q = false, at = -1;
    for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') q = !q; else if (c === ':' && !q) { at = i; break; } }
    if (at < 0) return null;
    const head = line.slice(0, at), value = line.slice(at + 1), parts = [];
    let cur = ''; q = false;
    for (const c of head) { if (c === '"') { q = !q; cur += c; } else if (c === ';' && !q) { parts.push(cur); cur = ''; } else cur += c; }
    parts.push(cur);
    const params = {};
    for (const p of parts.slice(1)) { const e = p.indexOf('='); if (e > 0) params[p.slice(0, e).toUpperCase()] = p.slice(e + 1).replace(/"/g, ''); }
    return { name: parts[0].toUpperCase(), params, value };
  }
  // SUMMARY and X-WR-CALNAME: escapes, one space for each run of spaces, no control characters, 60 characters.
  function textOf(v) {
    return cut(String(v == null ? '' : v).replace(/\\([\\,;nN])/g, (m, c) => (c === 'n' || c === 'N' ? ' ' : c)).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim(), 60);
  }

  // ---- A DTSTART-like value: { day (a day number), timed, zone, h, mi, s } in its own clock, or null.
  function timeOf(value, params) {
    const v = String(value || '').trim();
    let m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
    if (m || params.VALUE === 'DATE') {
      m = m || /^(\d{4})(\d{2})(\d{2})/.exec(v);
      if (!m) return null;
      const y = +m[1], mo = +m[2], d = +m[3];
      if (mo < 1 || mo > 12 || d < 1 || d > monthDays(y, mo)) return null;
      return { day: num(y, mo, d), timed: false };
    }
    m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(v);
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], s = +(m[6] || 0);
    if (mo < 1 || mo > 12 || d < 1 || d > monthDays(y, mo) || h > 23 || mi > 59) return null;
    return { day: num(y, mo, d), timed: true, zone: m[7] ? 'UTC' : zoneOf(params.TZID), h, mi, s };
  }
  // The instant of a timed occurrence on day n, at the start's wall time in its zone.
  const at = (start, n) => { const x = ofNum(n); return instant(start.zone, x.y, x.m, x.d, start.h, start.mi, start.s); };
  // Several values on one line, or several lines: each read with its own parameters.
  const valuesOf = props => [].concat(...(props || []).map(p => p.value.split(',').map(v => timeOf(v, p.params)).filter(Boolean)));

  // ---- RRULE: the days of the rule, from the start, in the start's clock.
  const BYDAY = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/;
  const WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  function ruleOf(text) {
    const r = {};
    for (const part of String(text).split(';')) { const e = part.indexOf('='); if (e > 0) r[part.slice(0, e).toUpperCase()] = part.slice(e + 1).trim(); }
    const ok = new Set(['FREQ', 'INTERVAL', 'COUNT', 'UNTIL', 'BYDAY', 'BYMONTHDAY', 'BYMONTH', 'BYSETPOS', 'WKST']);
    if (!/^(DAILY|WEEKLY|MONTHLY|YEARLY)$/.test(r.FREQ || '') || Object.keys(r).some(k => !ok.has(k))) return null;
    const rule = { freq: r.FREQ, interval: Math.max(1, Math.min(1000, parseInt(r.INTERVAL || '1', 10) || 1)) };
    if (r.COUNT !== undefined) { const c = parseInt(r.COUNT, 10); if (!(c > 0)) return null; rule.count = c; }
    if (r.UNTIL !== undefined) { rule.until = timeOf(r.UNTIL, {}); if (!rule.until) return null; }
    // (Each value once, so a list is never longer than its real ones.)
    const list = v => Array.from(new Set(v.split(',').map(s => s.trim().toUpperCase())));
    const nums = (v, good) => { const l = Array.from(new Set(list(v).map(Number))); return l.every(n => Number.isInteger(n) && good(n)) ? l : null; };
    const wk = String(r.WKST || '').toUpperCase();
    rule.wkst = wk in WD ? WD[wk] : 1;   // (Monday when it doesn't say)
    if (r.BYDAY !== undefined) {
      const most = rule.freq === 'YEARLY' && r.BYMONTH === undefined ? 53 : 5;   // (the 20th Monday of the year)
      rule.byday = list(r.BYDAY).map(s => BYDAY.exec(s)).map(m => m && { n: m[1] ? +m[1] : 0, wd: WD[m[2]] });
      if (rule.byday.some(x => !x || Math.abs(x.n) > most) || (rule.byday.some(x => x.n) && !/MONTHLY|YEARLY/.test(rule.freq))) return null;
    }
    if (r.BYMONTHDAY !== undefined) { rule.bymonthday = nums(r.BYMONTHDAY, n => n === -1 || (n >= 1 && n <= 31)); if (!rule.bymonthday) return null; }
    if (r.BYMONTH !== undefined) { rule.bymonth = nums(r.BYMONTH, n => n >= 1 && n <= 12); if (!rule.bymonth) return null; }
    if (r.BYSETPOS !== undefined) { rule.bysetpos = nums(r.BYSETPOS, n => n !== 0 && Math.abs(n) <= 366); if (!rule.bysetpos) return null; }
    if (rule.freq === 'YEARLY' && rule.byday && rule.bymonthday && !rule.bymonth) return null;
    return rule;
  }
  // The days that BYDAY picks, with or without an ordinal, among len days from first: a month's, or a year's.
  function byDays(byday, first, len) {
    const days = [];
    for (const b of byday) {
      const all = [];
      for (let n = first + (b.wd - wday(first) + 7) % 7; n < first + len; n += 7) all.push(n);
      if (!b.n) days.push(...all); else { const x = b.n > 0 ? all[b.n - 1] : all[all.length + b.n]; if (x !== undefined) days.push(x); }
    }
    return days;
  }
  // The days of one month that the rule picks (BYMONTHDAY, BYDAY), or the start's day.
  function inMonth(rule, y, m, startDay) {
    const len = monthDays(y, m), first = num(y, m, 1);
    let days;
    if (rule.bymonthday) days = rule.bymonthday.map(d => (d === -1 ? len : d)).filter(d => d <= len).map(d => first + d - 1);
    else if (rule.byday) days = byDays(rule.byday, first, len);
    else days = startDay <= len ? [first + startDay - 1] : [];
    if (rule.bymonthday && rule.byday) days = days.filter(n => rule.byday.some(b => wday(n) === b.wd));
    return days;
  }
  // Every occurrence of a repeating start, as day numbers in its clock: from the start (COUNT counts from there, before
  // the window too), or with no COUNT from the first period near the window; at most 20,000 periods; until the window ends.
  // room: the periods left for the whole feed. With none left, only the start. (Counted, never timed: two devices must read
  // a feed the same.)
  function expand(start, rule, fromN, toN, room) {
    const s = start.day, x = ofNum(s), out = [s];
    let count = 1;
    if (rule.count === 1) return out;
    const until = rule.until;
    const beyond = n => {
      if (!until) return false;
      if (!start.timed || !until.timed || Math.abs(n - until.day) > 2) return n > until.day;   // (only its own days need the time)
      return at(start, n) > (until.zone === 'UTC' ? at(until, until.day) : instant(start.zone, ofNum(until.day).y, ofNum(until.day).m, ofNum(until.day).d, until.h, until.mi, until.s));
    };
    const iv = rule.interval, months = (y, m) => y * 12 + m - 1;
    let k = 0;
    if (!rule.count) {
      if (rule.freq === 'DAILY') k = Math.max(0, Math.floor((fromN - 1 - s) / iv));
      else if (rule.freq === 'WEEKLY') k = Math.max(0, Math.floor((fromN - 7 - s) / (7 * iv)));
      else if (rule.freq === 'MONTHLY') { const f = ofNum(fromN); k = Math.max(0, Math.floor((months(f.y, f.m) - 1 - months(x.y, x.m)) / iv)); }
      else { const f = ofNum(fromN); k = Math.max(0, Math.floor((f.y - 1 - x.y) / iv)); }
    }
    const inWeek = wd => (wd - rule.wkst + 7) % 7, weekStart = s - inWeek(wday(s));   // the first day of the start's week
    for (let step = 0; step < MAX_STEPS; step++, k++) {
      if (--room.left < 0) return [s];
      let days, first;   // first: the period's first day
      if (rule.freq === 'DAILY') { first = s + k * iv; days = [first]; }
      else if (rule.freq === 'WEEKLY') {
        first = weekStart + k * 7 * iv;
        days = rule.byday ? rule.byday.map(b => first + inWeek(b.wd)) : [first + inWeek(wday(s))];
      } else if (rule.freq === 'MONTHLY') {
        const mi = months(x.y, x.m) + k * iv, y = Math.floor(mi / 12), m = mi % 12 + 1;
        first = num(y, m, 1);
        days = inMonth(rule, y, m, x.d);
      } else {
        const y = x.y + k * iv;
        first = num(y, 1, 1);
        days = rule.byday && !rule.bymonth ? byDays(rule.byday, first, num(y + 1, 1, 1) - first) : [].concat(...(rule.bymonth || [x.m]).map(m => inMonth(rule, y, m, x.d)));
      }
      if ((room.left -= Math.max(0, days.length - 1)) < 0) return [s];   // (a period of many days counts each one)
      if (!(first <= toN + 2)) break;   // (past the window, also for a rule whose days never come)
      if (rule.bymonth) days = days.filter(n => rule.bymonth.includes(ofNum(n).m));
      days = Array.from(new Set(days)).sort((a, b) => a - b);
      if (rule.bysetpos) days = days.filter((n, i, all) => rule.bysetpos.includes(i + 1) || rule.bysetpos.includes(i - all.length));
      let past = false;
      for (const n of days) {
        if (n <= s) continue;
        const o = ofNum(n);
        if (rule.freq === 'DAILY' && rule.byday && !rule.byday.some(b => b.wd === wday(n))) continue;
        if (rule.freq === 'DAILY' && rule.bymonthday && !rule.bymonthday.some(d => d === o.d || (d === -1 && o.d === monthDays(o.y, o.m)))) continue;
        if (beyond(n) || n > toN + 2) { past = true; break; }
        out.push(n); count++;
        if (rule.count && count >= rule.count) { past = true; break; }
      }
      if (past || out.length > MAX_OUT) break;
    }
    return out;
  }

  // ---- The last steps, for this reader and the Calendar API's (links.js): inside the window, in order, each exact
  // duplicate once, and cut to cap: from the first of today's month on, earliest first, then earlier ones, latest first.
  function finish(events, o) {
    const from = o.from, to = o.to, cap = o.cap == null ? 1000 : Math.max(0, o.cap), month = String(o.today || '').slice(0, 7) + '-01';
    const key = e => e.d + '|' + (e.to || '') + '|' + (e.t || '') + '|' + e.label;
    const list = events.filter(e => e && e.d >= from && e.d <= to).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.t || '') < (b.t || '') ? -1 : (a.t || '') > (b.t || '') ? 1 : a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
    const seen = new Set(), all = [];
    for (const e of list) { const k = key(e); if (!seen.has(k)) { seen.add(k); all.push(e); } }
    if (all.length <= cap) return { events: all, total: all.length, cut: false };
    const later = all.filter(e => e.d >= month), earlier = all.filter(e => e.d < month);
    let keep = later.slice(0, cap);
    if (keep.length < cap) keep = earlier.slice(earlier.length - (cap - keep.length)).concat(keep);
    return { events: keep, total: all.length, cut: true };
  }
  // The window of dates kept: July 1 of the school year that holds today to June 30 a year after it ends.
  function windowOf(today) {
    const y = +today.slice(0, 4), sy = +today.slice(5, 7) >= 7 ? y : y - 1;
    return { from: sy + '-07-01', to: (sy + 2) + '-06-30' };
  }

  // ---- The reader.
  function parse(input, o) {
    o = o || {};
    const size = typeof input === 'string' ? input.length : input && input.length || 0;
    if (size > MAX_BYTES) return { name: '', events: [], total: 0, cut: false, bad: false, tooBig: true };
    const lines = linesOf(typeof input === 'string' ? input : input || new Uint8Array(0));
    const stack = [], vevents = [];
    let name = '', cal = false, cur = null;
    for (const raw of lines) {
      const l = lineOf(raw);
      if (!l) continue;
      if (l.name === 'BEGIN') {
        const what = l.value.trim().toUpperCase();
        stack.push(what);
        if (what === 'VCALENDAR' && stack.length === 1) cal = true;
        if (what === 'VEVENT' && stack.length === 2 && stack[0] === 'VCALENDAR') { cur = vevents.length < MAX_READ ? {} : null; }
        continue;
      }
      if (l.name === 'END') {
        const what = stack.pop();
        if (what === 'VEVENT' && stack.length === 1 && cur) { vevents.push(cur); cur = null; }
        continue;
      }
      if (stack.length === 1 && stack[0] === 'VCALENDAR' && l.name === 'X-WR-CALNAME') name = textOf(l.value);
      else if (stack.length === 2 && stack[1] === 'VEVENT' && cur && KEEP[l.name]) (cur[l.name] = cur[l.name] || []).push(l);
    }
    if (!cal) return { name: '', events: [], total: 0, cut: false, bad: true };
    const win = o.from && o.to ? o : Object.assign(windowOf(o.today || '2026-11-30'), o);
    const fromN = strNum(win.from), toN = strNum(win.to);
    const one = (ev, k) => ev[k] && ev[k][0];
    const status = ev => String((one(ev, 'STATUS') || {}).value || '').trim().toUpperCase();
    const uid = ev => String((one(ev, 'UID') || {}).value || '').trim();
    const startOf = ev => { const p = one(ev, 'DTSTART'); return p ? timeOf(p.value, p.params) : null; };
    // The days an all-day event covers: DTEND (exclusive) or a DURATION of days or weeks, 31 at most.
    const spanOf = (ev, start) => {
      if (start.timed) return 1;
      const e = one(ev, 'DTEND'), du = one(ev, 'DURATION');
      let n = 1;
      if (e) { const t = timeOf(e.value, e.params); if (t) n = t.day - start.day; }
      else if (du) { const m = /^P(?:(\d+)W)?(?:(\d+)D)?$/.exec(du.value.trim()); if (m && (m[1] || m[2])) n = (+m[1] || 0) * 7 + (+m[2] || 0); }
      return Math.max(1, Math.min(MAX_RUN, n));
    };
    // When a timed event ends, for its start on day n: at its end's own time of day. null when it can't last 24 hours.
    const endOf = (ev, start) => {
      if (!start.timed) return null;
      const e = one(ev, 'DTEND'), du = one(ev, 'DURATION');
      if (e) {
        const t = timeOf(e.value, e.params), days = t && t.timed ? t.day - start.day : 0;
        return !t || !t.timed || (days < 1 && t.zone === start.zone) ? null : n => at(t, n + days);
      }
      const m = du && /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(du.value.trim());
      if (!m) return null;
      const days = (+m[1] || 0) * 7 + (+m[2] || 0), ms = (+m[3] || 0) * 36e5 + (+m[4] || 0) * 6e4 + (+m[5] || 0) * 1000;
      return days < 1 && ms < 864e5 ? null : n => at(start, n + days) + ms;
    };
    // A key for an occurrence: its instant (timed) or its day (all-day).
    const keyOf = (start, n) => (start.timed ? 't' + at(start, n) : 'd' + n);
    const recurIds = new Map();   // uid -> keys of the occurrences moved or cancelled
    for (const ev of vevents) {
      const r = one(ev, 'RECURRENCE-ID');
      if (!r || !uid(ev)) continue;
      const t = timeOf(r.value, r.params);
      if (!t) continue;
      if (!recurIds.has(uid(ev))) recurIds.set(uid(ev), new Set());
      recurIds.get(uid(ev)).add(t.timed ? 't' + at(t, t.day) : 'd' + t.day);
    }
    // Marked private, confidential, or anything but public: no title, on every one of its dates.
    const hush = ev => !/^(PUBLIC)?$/.test(String((one(ev, 'CLASS') || {}).value || '').trim().toUpperCase());
    const hushed = new Set(vevents.filter(ev => hush(ev) && uid(ev)).map(uid));
    const masters = new Set(vevents.filter(ev => !one(ev, 'RECURRENCE-ID')).map(uid));
    const out = [], room = { left: MAX_ALL };
    const push = (start, n, span, label, end) => {
      if (start.timed) {
        const a = at(start, n), x = local(a), to = end ? lastDay(a, end(n)) : '';
        out.push(to ? { d: x.d, to, t: x.t, label } : { d: x.d, t: x.t, label });
        return;
      }
      const e = { d: dstr(n) };
      if (span > 1) e.to = dstr(n + span - 1);
      e.label = label;
      out.push(e);
    };
    for (const ev of vevents) {
      const start = startOf(ev);
      if (!start) continue;
      const label = hush(ev) || hushed.has(uid(ev)) ? '' : textOf((one(ev, 'SUMMARY') || {}).value), span = spanOf(ev, start), end = endOf(ev, start), rid = one(ev, 'RECURRENCE-ID');
      if (status(ev) === 'CANCELLED') continue;
      if (rid) { push(start, start.day, span, label, end); continue; }   // a moved occurrence, or one whose event isn't here
      const rule = one(ev, 'RRULE') ? ruleOf(one(ev, 'RRULE').value) : null;
      const days = (rule ? expand(start, rule, fromN, toN, room) : [start.day]).map(n => [start, n]);
      for (const t of valuesOf(ev.RDATE)) days.push([t.timed && start.timed ? t : start, t.day]);   // (one with a time keeps its own)
      const ex = new Set(), exDays = new Set();
      for (const t of valuesOf(ev.EXDATE)) { if (t.timed && start.timed) ex.add('t' + at(t, t.day)); else exDays.add(t.day); }
      const moved = (masters.has(uid(ev)) && recurIds.get(uid(ev))) || new Set();
      const seen = new Set();
      for (const [st, n] of days) {
        if (n < fromN - 2 || n > toN + 2) continue;   // (first: a time zone's work is slow)
        const k = keyOf(st, n);
        if (seen.has(k) || ex.has(k) || exDays.has(n) || moved.has(k)) continue;
        seen.add(k);
        push(st, n, span, label, end && (st === start ? end : m => at(st, m) + end(start.day) - at(start, start.day)));   // (a date of its own lasts as long)
      }
      if (out.length > MAX_OUT) break;
    }
    const f = finish(out, win);
    return { name, events: f.events, total: f.total, cut: f.cut, bad: false };
  }

  const Ics = { MAX_BYTES, parse, finish, windowOf, textOf, lastDay };
  if (typeof module === 'object' && module.exports) module.exports = Ics;
  else self.B21Ics = Ics;
})();
