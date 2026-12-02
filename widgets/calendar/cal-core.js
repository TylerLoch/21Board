// The Calendar's date engine: dates, marks, CCSD21's school years, school days, counts, the month colors, and the shapes
// of what the window saves. Plain date and color math, with no page and no words in it: self.B21Cal in the page,
// module.exports in Node (tests/calendar-engine.js). Dates are local Date objects at midnight. Saved dates are 'YYYY-MM-DD' strings.
// Everything read from saved data is checked (docs/WIDGET-SDK.md, rule 9): what fails is dropped or takes its default.
(function () {
  'use strict';
  const KINDS = ['trip', 'test', 'birthday', 'noschool', 'event'];      // the mark sheet's chips, in order
  const SHOW = ['noschool', 'test', 'trip', 'event', 'birthday'];       // a day's marks, in this order
  const VIEWS = ['day', 'week', 'month', 'year', 'written'];
  const MAX_MARKS = 500, MAX_EVENTS = 1000, MAX_LINKS = 5, MAX_RUN = 31;
  const ID = /^[A-Za-z0-9]{1,40}$/;
  // A config without background is from a Calendar already on a board: Off. One with nothing saved, such as a new one,
  // saves 'colors' as it opens.
  const DEFAULTS = { v: 2, view: 'month', weekdays: false, ccsd: true, countTo: null, countAll: false, dayOfSchool: false, dim: true, firstDay: null, lastDay: null, background: 'off', colors: null };
  // The month colors, January's first, each saved by its id and drawn from its base (shades).
  const COLORS = [
    { id: 'ice', base: '#4a9fe0' }, { id: 'valentine', base: '#e0457b' }, { id: 'clover', base: '#34a853' },
    { id: 'rain', base: '#5b6ee1' }, { id: 'lilac', base: '#a35bd6' }, { id: 'sunshine', base: '#f2c230' },
    { id: 'ocean', base: '#1fb2c4' }, { id: 'lime', base: '#8cc63f' }, { id: 'apple', base: '#d9412e' },
    { id: 'pumpkin', base: '#f07c1e' }, { id: 'cranberry', base: '#a3304f' }, { id: 'pine', base: '#2e8b57' }
  ];
  const BACKGROUNDS = ['off', 'colors'];

  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  // A real date ('2026-02-30' isn't), as a local Date at midnight, or null.
  function parse(s) {
    const m = typeof s === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
  }
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const same = (a, b) => !!a && !!b && dayDiff(a, b) === 0;
  const isWeekend = d => d.getDay() === 0 || d.getDay() === 6;
  const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const cut = (s, n) => Array.from(s).slice(0, n).join('');

  // FNV-1a, 32 bits: the same on every device, for a link's id and the id a bad mark id gets.
  function fnv1a(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  const linkId = url => 'l' + fnv1a(String(url)).toString(16).padStart(8, '0');
  const newMarkId = () => 'm' + Array.from({ length: 7 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

  // ---- What the window saves -------------------------------------------------------------------------------------
  // Marks: { id, d, to?, kind, label? }. No label means the kind's own word, in the window's language. A bad or
  // duplicate id gets one made from the mark itself and its place, so every read and every device give the same.
  function readMarks(list) {
    if (!Array.isArray(list)) return [];
    const out = [], ids = new Set();
    for (let i = 0; i < list.length && out.length < MAX_MARKS; i++) {
      const m = list[i];
      if (!obj(m) || KINDS.indexOf(m.kind) < 0 || !parse(m.d)) continue;
      const label = typeof m.label === 'string' ? cut(m.label.trim(), 40).trim() : '';
      let id = typeof m.id === 'string' && ID.test(m.id) && !ids.has(m.id) ? m.id : '';
      if (!id) { id = 'm' + fnv1a(m.d + '|' + m.kind + '|' + label + '|' + i).toString(36); while (ids.has(id)) id += 'x'; }
      ids.add(id);
      const mark = { id, d: m.d };
      const b = m.kind !== 'birthday' && parse(m.to), n = b ? dayDiff(parse(m.d), b) : 0;
      if (n >= 1 && n <= MAX_RUN - 1) mark.to = m.to;
      mark.kind = m.kind;
      if (label) mark.label = label;
      out.push(mark);
    }
    return out;
  }
  // An imported date: { d, to?, t?, label }.
  function readEvent(e) {
    if (!obj(e) || !parse(e.d)) return null;
    const out = { d: e.d }, b = parse(e.to), n = b ? dayDiff(parse(e.d), b) : 0;
    if (n >= 1 && n <= MAX_RUN - 1) out.to = e.to;
    if (typeof e.t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.t)) out.t = e.t;
    out.label = typeof e.label === 'string' ? cut(e.label, 60) : '';
    return out;
  }
  // A link's address: https only, with a host, up to 2,000 characters.
  function goodUrl(u) {
    if (typeof u !== 'string' || u.length > 2000) return false;
    try { const x = new URL(u); return x.protocol === 'https:' && !!x.hostname; } catch (e) { return false; }
  }
  // Imports: one file or pasted text (id 'file'), and up to 5 links (id from the address). 1,000 dates in all, in order.
  function readImports(list) {
    if (!Array.isArray(list)) return [];
    const out = [], urls = new Set();
    let file = false, links = 0, room = MAX_EVENTS;
    for (const im of list) {
      if (!obj(im)) continue;
      let o;
      if (im.id === 'file' && (im.src === 'file' || im.src === 'paste')) {
        if (file) continue;
        file = true; o = { id: 'file', src: im.src };
      } else if (im.src === 'link' && goodUrl(im.url)) {
        if (links >= MAX_LINKS || urls.has(im.url)) continue;
        links++; urls.add(im.url); o = { id: linkId(im.url), src: 'link', url: im.url };
      } else continue;
      o.name = typeof im.name === 'string' ? cut(im.name, 60) : '';
      o.events = [];
      if (Array.isArray(im.events)) for (const e of im.events) { if (room <= 0) break; const x = readEvent(e); if (x) { o.events.push(x); room--; } }
      out.push(o);
    }
    return out;
  }
  const readContent = c => ({ v: 1, marks: readMarks(obj(c) ? c.marks : null), imports: readImports(obj(c) ? c.imports : null) });

  // Count down to: Off (null), or one shape exactly.
  const STR = /^[A-Za-z0-9]{1,40}$/;
  function readCountTo(t) {
    if (!obj(t)) return null;
    const keys = Object.keys(t).sort().join();
    if (keys === 'ccsd,d' && STR.test(t.ccsd) && parse(t.d)) return { ccsd: t.ccsd, d: t.d };
    if (keys === 'd,mark' && STR.test(t.mark) && parse(t.d)) return { mark: t.mark, d: t.d };
    if (keys === 'last' && t.last === true) return { last: true };
    if (keys === 'day' && parse(t.day)) return { day: t.day };
    return null;
  }
  // Settings. One with no v is from before this release (weekStart): the defaults.
  function readConfig(c) {
    const out = Object.assign({}, DEFAULTS);
    if (!obj(c) || c.v === undefined) return out;
    if (VIEWS.indexOf(c.view) >= 0) out.view = c.view;
    for (const k of ['weekdays', 'ccsd', 'countAll', 'dayOfSchool', 'dim']) if (typeof c[k] === 'boolean') out[k] = c[k];
    out.countTo = readCountTo(c.countTo);
    if (parse(c.firstDay)) out.firstDay = c.firstDay;
    if (parse(c.lastDay)) out.lastDay = c.lastDay;
    if (BACKGROUNDS.indexOf(c.background) >= 0) out.background = c.background;
    out.colors = readColors(c.colors);
    return out;
  }
  // Each month's color id, January's first: twelve, or null when every month has its own. A bad one is its month's own.
  function readColors(list) {
    if (!Array.isArray(list) || list.length !== 12) return null;
    const out = COLORS.map((c, i) => (COLORS.some(x => x.id === list[i]) ? list[i] : c.id));
    return out.every((id, i) => id === COLORS[i].id) ? null : out;
  }
  // How many dates an import may hold when it's written: 1,000 less what the others hold.
  const share = (content, importId) => Math.max(0, MAX_EVENTS - content.imports.filter(i => i.id !== importId).reduce((n, i) => n + i.events.length, 0));

  // ---- School years -------------------------------------------------------------------------------------------------
  // July 1 to June 30.
  function schoolYear(d) {
    const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
    return { from: new Date(y, 6, 1), to: new Date(y + 1, 5, 30) };
  }
  const blockFor = (blocks, d) => { const y = schoolYear(d).from.getFullYear(); return (blocks || []).find(b => b && typeof b.year === 'string' && +b.year.slice(0, 4) === y) || null; };
  // The first and last day of the school year that holds d: the teacher's (only in the year it falls in), else CCSD21's
  // (blocks is [] while CCSD21 dates is off), else none.
  function firstLast(config, blocks, d) {
    const sy = schoolYear(d), within = s => { const x = parse(s); return x && x >= sy.from && x <= sy.to ? x : null; }, b = blockFor(blocks, d);
    return { first: within(config.firstDay) || (b && within(b.firstDay)) || null, last: within(config.lastDay) || (b && within(b.lastDay)) || null };
  }
  // Each day off of a block: [{ name, from, to }], a single day as from = to.
  const offEntries = block => ((block && block.off) || []).map(e => ({ name: e.name, from: parse(e.day || e.from), to: parse(e.day || e.to) })).filter(e => e.from && e.to && e.to >= e.from);

  // ---- One window's days ------------------------------------------------------------------------------------------
  // The teacher's marks, CCSD21's days (blocks: [] while the row is off), and imported dates, kept apart. A day is a
  // school day when it's a weekday, not a CCSD21 day off, not under a No school mark, and inside the first and last day
  // of its school year when they're known. Imported dates never change that.
  function index(o) {
    const marks = o.marks || [], blocks = o.blocks || [], imports = o.imports || [], config = o.config || DEFAULTS;
    const put = (map, k, v) => { const l = map.get(k); if (l) l.push(v); else map.set(k, [v]); };
    const byDay = new Map(), byMD = new Map(), markOff = new Set(), cc = new Map(), im = new Map();
    for (const m of marks) {
      if (m.kind === 'birthday') { put(byMD, m.d.slice(5), m); continue; }
      const a = parse(m.d), n = m.to ? dayDiff(a, parse(m.to)) : 0;
      for (let i = 0; i <= n; i++) { const k = ymd(addDays(a, i)); put(byDay, k, m); if (m.kind === 'noschool') markOff.add(k); }
    }
    for (const b of blocks) for (const e of offEntries(b)) for (let d = e.from; d <= e.to; d = addDays(d, 1)) put(cc, ymd(d), e);
    for (const imp of imports) for (const e of imp.events) {
      const a = parse(e.d), n = e.to ? dayDiff(a, parse(e.to)) : 0;
      for (let i = 0; i <= n; i++) put(im, ymd(addDays(a, i)), { e, imp });
    }
    const years = new Map();
    const fl = d => { const k = schoolYear(d).from.getFullYear(); if (!years.has(k)) years.set(k, firstLast(config, blocks, d)); return years.get(k); };
    const marksOn = d => {
      const k = ymd(d), md = k.slice(5);
      let l = (byDay.get(k) || []).concat(byMD.get(md) || []);
      if (md === '02-28' && !isLeap(d.getFullYear())) l = l.concat(byMD.get('02-29') || []);
      return l.slice().sort((a, b) => SHOW.indexOf(a.kind) - SHOW.indexOf(b.kind));
    };
    const ccOn = d => cc.get(ymd(d)) || [];
    const off = d => ccOn(d).length > 0 || markOff.has(ymd(d));
    const isSchool = d => {
      if (isWeekend(d) || off(d)) return false;
      const f = fl(d);
      return !(f.first && d < f.first) && !(f.last && d > f.last);
    };
    const edge = d => { const f = fl(d); return f.first && same(f.first, d) ? 'firstDay' : f.last && same(f.last, d) ? 'lastDay' : null; };
    return { marks: marksOn, ccsd: ccOn, imported: d => im.get(ymd(d)) || [], off, isSchool, firstLast: fl, edge };
  }

  // ---- Counting ---------------------------------------------------------------------------------------------------
  // School days after a, through b.
  function schoolDaysBetween(a, b, ix) {
    let n = 0;
    for (let d = addDays(a, 1), i = 0; d <= b && i < 1500; d = addDays(d, 1), i++) if (ix.isSchool(d)) n++;
    return n;
  }
  // The one counting rule: today doesn't count, and the day itself does. Counting school days, when no school day comes
  // first, it counts every day. A day that has passed: null.
  function daysUntil(today, day, schoolOnly, ix) {
    const diff = dayDiff(today, day);
    if (diff < 0) return null;
    if (diff === 0 || !schoolOnly) return { n: diff, school: false };
    const n = schoolDaysBetween(today, day, ix);
    return n > 0 ? { n, school: true } : { n: diff, school: false };
  }
  // How a countdown reads: today, tomorrow, or n school days or days. null once the day has passed.
  function when(today, day, schoolOnly, ix) {
    const diff = dayDiff(today, day);
    if (diff < 0) return null;
    if (diff === 0) return { key: 'today', n: 0 };
    if (diff === 1) return { key: 'tomorrow', n: 1 };
    const r = daysUntil(today, day, schoolOnly, ix);
    return { key: r.school ? 'school' : 'days', n: r.n };
  }
  // How far away a tapped day is, counted as the countdown counts. A day before today counts its school days from it to
  // yesterday.
  function distance(today, d, schoolOnly, ix) {
    const diff = dayDiff(today, d);
    if (diff === 0) return { key: 'today', n: 0 };
    if (diff === 1) return { key: 'tomorrow', n: 1 };
    if (diff === -1) return { key: 'yesterday', n: 1 };
    if (diff > 0) { const r = daysUntil(today, d, schoolOnly, ix); return { key: r.school ? 'inSchool' : 'inDays', n: r.n }; }
    let n = 0;
    if (schoolOnly) for (let x = d, i = 0; x < today && i < 1500; x = addDays(x, 1), i++) if (ix.isSchool(x)) n++;
    return n > 0 ? { key: 'agoSchool', n } : { key: 'agoDays', n: -diff };
  }
  // Today's number in the school year: 1 on the first day; 0 on a day without school or outside the first and last day.
  function dayOfSchool(d, ix) {
    const f = ix.firstLast(d);
    if (!f.first || d < f.first || (f.last && d > f.last) || !ix.isSchool(d)) return 0;
    return schoolDaysBetween(addDays(f.first, -1), d, ix);
  }
  // The day a mark falls on from `from` on: its first day while it's ahead, or a birthday's next date (February 29 on
  // February 28 in other years). null once passed.
  function occurrence(m, from) {
    if (m.kind === 'birthday') {
      const mo = +m.d.slice(5, 7), da = +m.d.slice(8, 10);
      for (let y = from.getFullYear(); y <= from.getFullYear() + 1; y++) {
        const d = mo === 2 && da === 29 && !isLeap(y) ? new Date(y, 1, 28) : new Date(y, mo - 1, da);
        if (d >= from) return d;
      }
      return null;
    }
    const a = parse(m.d);
    return a >= from ? a : null;
  }
  const findOff = (blocks, name, d) => { for (const b of blocks || []) for (const e of offEntries(b)) if (e.name === name && ymd(e.from) === d) return e; return null; };
  // Count down to › its coming days: CCSD21's days off and breaks (a run at its first day) and the teacher's marks (a run
  // at its first day, a birthday at its next date), soonest first.
  function targets(today, marks, blocks, n) {
    const out = [];
    for (const b of blocks || []) for (const e of offEntries(b)) if (e.from >= today) out.push({ id: 'to:c:' + e.name + ':' + ymd(e.from), ccsd: e.name, d: e.from });
    for (const m of marks) { const d = occurrence(m, today); if (d) out.push({ id: 'to:m:' + m.id, mark: m, d }); }
    return out.sort((x, y) => x.d - y.d).slice(0, n || 6);
  }
  // What a saved countdown counts to today, or null (Off): its day has passed, its mark is gone, its CCSD21 date isn't
  // shown, or no last day is known.
  function resolveCount(t, today, marks, blocks, ix) {
    if (!t) return null;
    let r = null;
    if (t.ccsd) { if (findOff(blocks, t.ccsd, t.d)) r = { kind: 'ccsd', name: t.ccsd, d: parse(t.d) }; }
    else if (t.mark) { const m = marks.find(x => x.id === t.mark); if (m) r = { kind: 'mark', mark: m, d: parse(t.d) }; }
    else if (t.last) { const l = ix.firstLast(today).last; if (l) r = { kind: 'last', d: l }; }
    else if (t.day) r = { kind: 'day', d: parse(t.day) };
    return r && r.d && dayDiff(today, r.d) >= 0 ? r : null;
  }

  // ---- Month colors ------------------------------------------------------------------------------------------------
  // WCAG 2 contrast, and a color mixed with another ('#rrggbb', t of a).
  const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * t + y[i] * (1 - t))); };
  const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // A color's shades on the window's background bg ('#rrggbb'): wash behind Month view, soft for its Year tile, ink for
  // its title, weekdays, and month name (4.6:1 on all three), muted for a tile's weekends and letters (4.6:1 on soft), and
  // band for its swatch.
  function shades(base, bg, dark) {
    const toward = dark ? '#ffffff' : '#000000';
    const wash = mix(base, bg, dark ? 0.36 : 0.42), soft = mix(base, bg, dark ? 0.24 : 0.17);
    const worst = c => Math.min(contrast(c, wash), contrast(c, soft), contrast(c, bg));
    let ink = base, muted = base, band = base;
    for (let k = 0.04; k <= 1 && worst(ink) < 4.6; k += 0.04) ink = mix(toward, base, k);
    for (let k = 0.04; k <= 1 && contrast(muted, soft) < 4.6; k += 0.04) muted = mix(toward, base, k);
    const W = '#ffffff', K = '#111827', on = contrast(W, base) >= contrast(K, base) ? W : K;
    for (let k = 0.05; k <= 1 && contrast(on, band) < 4.6; k += 0.05) band = mix(on === W ? '#000000' : '#ffffff', base, k);
    return { wash, soft, ink, muted, band };
  }

  // ---- Seasons and grids ------------------------------------------------------------------------------------------
  function season(d) {
    const v = (d.getMonth() + 1) * 100 + d.getDate();
    return v >= 1221 || v < 320 ? 'winter' : v < 621 ? 'spring' : v < 922 ? 'summer' : 'fall';
  }
  // The weeks a month shows, Sunday first (7 a week), or Monday to Friday (5). A week of only next month's days is left out.
  function monthCells(y, m, weekdays) {
    let start;
    if (weekdays) {
      let first = new Date(y, m, 1);
      while (isWeekend(first)) first = addDays(first, 1);
      start = addDays(first, -((first.getDay() + 6) % 7));
    } else start = new Date(y, m, 1 - new Date(y, m, 1).getDay());
    const cols = weekdays ? 5 : 7, end = new Date(y, m + 1, 0), out = [];
    for (let w = 0; w < 6; w++) {
      const week = Array.from({ length: cols }, (_, i) => addDays(start, w * 7 + i));
      if (w > 0 && week[0] > end) break;
      out.push(...week);
    }
    return out;
  }
  function weekCells(d, weekdays) {
    const start = addDays(d, -(weekdays ? (d.getDay() + 6) % 7 : d.getDay()));
    return Array.from({ length: weekdays ? 5 : 7 }, (_, i) => addDays(start, i));
  }

  const Cal = { KINDS, SHOW, VIEWS, DEFAULTS, COLORS, BACKGROUNDS, readColors, mix, contrast, shades, MAX_MARKS, MAX_EVENTS, MAX_LINKS, MAX_RUN, ymd, parse, addDays, dayDiff, same, isWeekend, isLeap,
    fnv1a, linkId, newMarkId, goodUrl, readMarks, readEvent, readImports, readContent, readCountTo, readConfig, share, schoolYear, blockFor,
    firstLast, offEntries, index, schoolDaysBetween, daysUntil, when, distance, dayOfSchool, occurrence, targets, resolveCount, season,
    monthCells, weekCells };
  if (typeof module === 'object' && module.exports) module.exports = Cal;
  else self.B21Cal = Cal;
})();
