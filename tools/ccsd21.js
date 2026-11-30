#!/usr/bin/env node
/*
 * Checks the Calendar's CCSD21 dates, widgets/calendar/ccsd21.js, and prints each school year.
 *
 *   node tools/ccsd21.js     each problem in a sentence with its line, then each year (exit 1 on any problem)
 *
 * The rules: each year is YYYY-YY, in order; its first and last day are weekdays in the right months; its days off are
 * real dates in its school year (July 1 to June 30), in order, never overlapping, never on a weekend, and each name has a
 * ccsd.<name> row in widgets/calendar/words.js in all four languages; half days and e-learning days are school days.
 * Until the Calendar and Weather share one file, a year Weather's widgets/weather/calendar.js also has must agree with
 * it: the same first and last day and half days, and every weekday off listed there too. It only reads that file.
 * Required as a module (tests/calendar-engine.js): check(fileText, wordsText, weatherText) gives { problems, years } and
 * writes nothing. No weatherText: no Weather check. No dependencies.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const FILE = 'widgets/calendar/ccsd21.js';
const LANGS = ['en', 'es', 'ru', 'uk'];
const pad = n => String(n).padStart(2, '0');
function parseDay(s) {
  const m = typeof s === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const weekend = d => d.getUTCDay() === 0 || d.getUTCDay() === 6;
const iso = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
const say = (d, o) => d.toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }, o));
const sayLong = d => say(d, { weekday: 'long', year: undefined });

function load(text, name) {
  const box = { self: {} };
  vm.createContext(box);
  vm.runInContext(text, box, { filename: name });
  return box.self;
}

function check(fileText, wordsText, weatherText) {
  const problems = [], years = [];
  const lines = String(fileText).split('\n');
  const lineOf = (needle, after = 0) => { for (let i = after; i < lines.length; i++) if (lines[i].includes(needle)) return i + 1; return after + 1; };
  const at = (n, text) => problems.push(`${FILE} line ${n}: ${text}`);
  let blocks;
  try { blocks = load(fileText, FILE).B21CCSD21; } catch (e) { return { problems: [`${FILE} doesn’t run: ${e.message}`], years }; }
  if (!Array.isArray(blocks)) return { problems: [`${FILE} must set self.B21CCSD21 to a list of school years.`], years };
  let words = {};
  try { words = (require('./words.js').parse('widgets/calendar/words.js', wordsText) || {}).window || {}; } catch (e) { problems.push(`widgets/calendar/words.js can’t be read: ${e.message}`); }
  let weather = null;
  if (weatherText) { try { weather = load(weatherText, 'widgets/weather/calendar.js').B21WeatherCalendar || null; } catch (e) { problems.push(`widgets/weather/calendar.js doesn’t run: ${e.message}`); } }

  let prevEnd = null, prevYear = null;
  for (const b of blocks) {
    const start = b && typeof b.year === 'string' ? lineOf(`'${b.year}'`) - 1 : 0, before = problems.length;
    const L = needle => lineOf(needle, start);
    const m = b && typeof b.year === 'string' && /^(\d{4})-(\d{2})$/.exec(b.year);
    if (!m || (+m[1] + 1) % 100 !== +m[2]) { at(start + 1, `“${b && b.year}” isn’t a school year. Write it as 2026-27.`); continue; }
    const y1 = +m[1], from = new Date(Date.UTC(y1, 6, 1)), to = new Date(Date.UTC(y1 + 1, 5, 30));
    if (prevYear && from <= prevEnd) at(start + 1, `${b.year} comes after ${prevYear}. Keep the years in order, oldest first.`);
    prevYear = b.year; prevEnd = to;
    // Days off.
    const off = [];
    for (const e of Array.isArray(b.off) ? b.off : []) {
      const n = L(e && (e.day || e.from) || '\u0000');
      if (!e || typeof e !== 'object') { at(n, 'A day off must be { day, name } or { from, to, name }.'); continue; }
      const a = parseDay(e.day || e.from), z = parseDay(e.day || e.to);
      if (!a || !z) { at(n, `${[e.day, e.from, e.to].filter(v => v !== undefined && !parseDay(v)).join(' and ') || 'Its date'} isn’t a real date.`); continue; }
      if (e.day !== undefined && (e.from !== undefined || e.to !== undefined)) { at(n, 'A day off has a day, or a from and a to. Not both.'); continue; }
      if (a < from || z > to) { at(n, `${say(a < from ? a : z)} is outside ${b.year}, July 1 to June 30.`); continue; }
      if (z < a) { at(n, `${e.name || 'A break'} ends before it starts.`); continue; }
      if ((z - a) / 864e5 + 1 > 31) { at(n, `${e.name || 'A break'} is longer than 31 days.`); continue; }
      if (e.day !== undefined && weekend(a)) { at(n, `${sayLong(a)} is already no school.`); continue; }
      if (typeof e.name !== 'string' || !/^[a-z][a-zA-Z0-9]*$/.test(e.name)) { at(n, `“${e.name}” isn’t a name. Use letters and numbers, such as laborDay.`); continue; }
      if (e.name === 'firstDay' || e.name === 'lastDay') { at(n, `${e.name} is the name of the first or last day. Pick another.`); continue; }
      const row = words['ccsd.' + e.name];
      if (!row || LANGS.some(l => typeof row[l] !== 'string' || !row[l].trim())) { at(n, `words.js needs a ccsd.${e.name} row in English, Spanish, Russian, and Ukrainian.`); continue; }
      const last = off[off.length - 1];
      if (last && a <= last.z) at(n, a < last.a ? `${e.name} comes before ${last.name}. Keep the days off in date order.` : `${e.name} overlaps ${last.name}.`);
      off.push({ a, z, name: e.name });
    }
    const isOff = d => off.find(o => d >= o.a && d <= o.z);
    // The first and last day.
    const first = parseDay(b.firstDay), last = parseDay(b.lastDay);
    if (!first) at(L('firstDay'), `The first day, ${b.firstDay}, isn’t a real date.`);
    else if (first.getUTCFullYear() !== y1 || first.getUTCMonth() < 6) at(L('firstDay'), `The first day, ${say(first)}, isn’t in July to December ${y1}.`);
    else if (weekend(first)) at(L('firstDay'), `The first day, ${sayLong(first)}, is on a weekend.`);
    else if (isOff(first)) at(L('firstDay'), `The first day, ${say(first)}, is a day off (${isOff(first).name}).`);
    if (!last) at(L('lastDay'), `The last day, ${b.lastDay}, isn’t a real date.`);
    else if (last.getUTCFullYear() !== y1 + 1 || last.getUTCMonth() > 6) at(L('lastDay'), `The last day, ${say(last)}, isn’t in January to July ${y1 + 1}.`);
    else if (weekend(last)) at(L('lastDay'), `The last day, ${sayLong(last)}, is on a weekend.`);
    else if (isOff(last)) at(L('lastDay'), `The last day, ${say(last)}, is a day off (${isOff(last).name}).`);
    if (first && last && last <= first) at(L('lastDay'), 'The last day comes before the first.');
    // Half days and e-learning days: school days, in order.
    for (const k of ['halfDays', 'eLearning']) {
      if (b[k] === undefined) continue;
      if (!Array.isArray(b[k])) { at(L(k), `${k} must be a list of dates.`); continue; }
      let prev = null;
      for (const s of b[k]) {
        const d = parseDay(s), n = L(String(s));
        if (!d) at(n, `${s} in ${k} isn’t a real date.`);
        else if (weekend(d) || isOff(d) || (first && d < first) || (last && d > last)) at(n, `${say(d)} in ${k} isn’t a school day.`);
        else if (prev && d <= prev) at(n, `${k} go in date order.`);
        if (d) prev = d;
      }
    }
    // Weather's copy of the same year.
    if (weather && weather.year === b.year.replace('-', '–')) {
      const no = new Set(Array.isArray(weather.noSchool) ? weather.noSchool : []);
      const wx = (what, theirs) => problems.push(`Weather’s calendar.js says the ${what} is ${parseDay(theirs) ? say(parseDay(theirs)) : theirs}. Make the two agree.`);
      if (weather.firstDay !== b.firstDay) wx('first day', weather.firstDay);
      if (weather.lastDay !== b.lastDay) wx('last day', weather.lastDay);
      for (const o of off) for (let d = o.a; d <= o.z; d = addDays(d, 1)) if (!weekend(d) && !no.has(iso(d))) problems.push(`Weather’s calendar.js doesn’t list ${say(d)} as no school. Make the two agree.`);
      if (JSON.stringify(weather.halfDays || []) !== JSON.stringify(b.halfDays || [])) problems.push('Weather’s calendar.js has other half days. Make the two agree.');
    }
    // The year, as it stands.
    let days = 0;
    if (first && last) for (let d = first; d <= last; d = addDays(d, 1)) if (!weekend(d) && !isOff(d)) days++;
    const n = problems.length - before;
    years.push(`${b.year}: ${first ? say(first) : '?'} to ${last ? say(last) : '?'}. ${days} school days. ${off.length} days off and breaks. ${n ? n + (n === 1 ? ' problem.' : ' problems.') : 'OK.'}`);
  }
  return { problems, years };
}

module.exports = { check };

if (require.main === module) {
  const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const r = check(read(FILE), read('widgets/calendar/words.js'), fs.existsSync(path.join(ROOT, 'widgets/weather/calendar.js')) ? read('widgets/weather/calendar.js') : null);
  for (const p of r.problems) console.log(p);
  for (const y of r.years) console.log(y);
  process.exit(r.problems.length ? 1 : 0);
}
