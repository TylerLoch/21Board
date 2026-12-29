// Tests for the Calendar's date engine (widgets/calendar/cal-core.js), its .ics reader (ics.js), its links (links.js),
// and the CCSD21 dates (widgets/ccsd21.js, checked by tools/ccsd21.js, with tools/release.js's warning before they run
// out). Run: node tests/calendar-engine.js
// (plain asserts, no dependencies; prints passed / failed counts). It runs in America/Chicago, as the district does: it
// starts itself again with TZ set when it isn't. Nothing reaches the Internet: every read gets a stand-in fetch.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), child = require('child_process');
if (process.env.TZ !== 'America/Chicago') {
  const r = child.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { TZ: 'America/Chicago' }), stdio: 'inherit' });
  process.exit(r.status == null ? 1 : r.status);
}

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'widgets', 'calendar');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let passed = 0, failed = 0;
const failures = [];
async function test(name, fn) {
  try { await fn(); passed++; } catch (e) { failed++; failures.push(name + '\n      ' + String(e && e.message || e).split('\n').join('\n      ')); }
}
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const yes = (cond, what) => { if (!cond) throw new Error(what); };

// ---- The files, as the page loads them: cal-core.js, ics.js, and links.js as modules; ccsd21.js in a box with self.
let Cal, Ics, Links, Tool, Release, BLOCKS, loadError = '';
try {
  Cal = require(path.join(DIR, 'cal-core.js'));
  Ics = require(path.join(DIR, 'ics.js'));
  Links = require(path.join(DIR, 'links.js'));
  Tool = require(path.join(ROOT, 'tools', 'ccsd21.js'));
  Release = require(path.join(ROOT, 'tools', 'release.js'));
  const box = { self: {} }; vm.createContext(box); vm.runInContext(read('widgets/ccsd21.js'), box);
  BLOCKS = box.self.B21CCSD21;
} catch (e) { loadError = e.message; }
const need = () => { if (!Cal || !Ics || !Links || !Tool || !Release || !BLOCKS) throw new Error('not loaded: ' + loadError); };
const D = s => Cal.parse(s);
const ymd = d => d && Cal.ymd(d);
// The engine's index of one window: the teacher's marks, CCSD21's blocks (the row on unless ccsd: false), and config.
const ixOf = (conf = {}, marks = []) => {
  const config = Cal.readConfig(Object.assign({ v: 2 }, conf));
  return Cal.index({ marks: Cal.readMarks(marks), blocks: config.ccsd ? BLOCKS : [], imports: [], config });
};
const schoolDays = (ix, a, b) => { let n = 0; for (let d = D(a); d <= D(b); d = Cal.addDays(d, 1)) if (ix.isSchool(d)) n++; return n; };
const dayNumbered = (ix, n) => { for (let d = D('2026-08-01'); d <= D('2027-07-31'); d = Cal.addDays(d, 1)) if (Cal.dayOfSchool(d, ix) === n) return ymd(d); return null; };

(async () => {
  // ---- CCSD21 data: tools/ccsd21.js passes the shipped file, and finds each problem in a bad copy once ---------------
  await test('tools/ccsd21.js passes the shipped CCSD21 dates and words.js', () => {
    need();
    const r = Tool.check(read('widgets/ccsd21.js'), read('widgets/calendar/words.js'));
    eq(r.problems, [], 'problems');
    eq(r.years.find(y => y.startsWith('2026-27:')), '2026-27: Aug 19, 2026 to May 28, 2027. 174 school days. 14 days off and breaks. OK.', '2026-27');
    yes(r.years.length === BLOCKS.length && r.years.every(y => / OK\.$/.test(y)), 'one OK line for each year: ' + r.years.join(' | '));
  });
  await test('tools/ccsd21.js finds each problem in a bad copy once', () => {
    need();
    const file = read('widgets/ccsd21.js'), words = read('widgets/calendar/words.js');
    const swap = (a, b) => { yes(file.includes(a), 'the copy has ' + a); return file.replace(a, b); };
    const block2025 = "  },\n  {\n    year: '2025-26',\n    source: 'test',\n    firstDay: '2025-08-20',\n    lastDay: '2026-05-29',\n    off: []\n  }\n];";
    const cases = [
      ['a date that doesn’t exist', swap("'2026-09-21'", "'2026-09-31'")],
      ['a day off outside July 1 to June 30', swap("'2027-06-18'", "'2027-07-02'")],
      ['overlapping runs', swap("to: '2026-11-27'", "to: '2026-12-22'")],
      ['a day off on a weekend', swap("{ day: '2026-10-28'", "{ day: '2026-10-31'")],
      ['a first day on a Saturday', swap("firstDay: '2026-08-19'", "firstDay: '2026-08-22'")],
      ['a last day inside a day off', swap("lastDay: '2027-05-28'", "lastDay: '2027-05-31'")],
      ['a name with no words row', swap("name: 'laborDay'", "name: 'workersDay'")],
      ['a block out of order', file.replace(/\n  }\n\];/, '\n' + block2025)],
      ['a staff day on a weekend', swap("staffDays: ['2026-08-17'", "staffDays: ['2026-08-15'")],
      ['a staff day on the first day', swap("'2026-08-18'],", "'2026-08-19'],")]
    ];
    const off = [];
    for (const [what, text] of cases) {
      const r = Tool.check(text, words);
      if (r.problems.length !== 1) off.push(`${what}: ${r.problems.length} problems (${r.problems.join(' | ')})`);
    }
    eq(off, [], 'each bad copy');
    const onFirst = swap("'2026-08-18'],", "'2026-08-19'],"), staffLine = onFirst.split('\n').findIndex(l => l.includes('staffDays:')) + 1;
    const said = Tool.check(onFirst, words).problems[0] || '';
    yes(said.includes(`line ${staffLine}:`), `a staff day’s problem names the staffDays line, ${staffLine}: ${said}`);
  });
  await test('tools/release.js warns once the last block’s last day is under 90 days away', () => {
    need();
    const file = "self.B21CCSD21 = [{ year: '2026-27', lastDay: '2027-05-28' }, { year: '2027-28', lastDay: '2028-05-25' }];";
    const warn = d => Release.calendarWarning(file, new Date(d + 'T12:00:00'));
    eq([warn('2027-04-01'), warn('2028-02-25')], [null, null], 'none while the last block’s last day is 90 days or more away');
    yes(/May 25, 2028/.test(warn('2028-02-26') || '') && /\b89 days\b/.test(warn('2028-02-26')), 'a warning at 89 days: ' + warn('2028-02-26'));
    yes(/May 25, 2028/.test(warn('2028-06-01') || ''), 'and after it: ' + warn('2028-06-01'));
  });
  await test('Each year’s first and last day, and nothing on Institute days before the first day', () => {
    need();
    const ix = ixOf(), off = [];
    for (const b of BLOCKS) {
      const fl = ix.firstLast(D(b.firstDay));
      if (ymd(fl.first) !== b.firstDay || ymd(fl.last) !== b.lastDay) off.push(`${b.year}: ${ymd(fl.first)} to ${ymd(fl.last)}`);
      for (const s of b.staffDays || []) if (ix.ccsd(D(s)).length) off.push(`${s} shows a day`);
    }
    eq(off, [], 'each year');
    yes(BLOCKS.some(b => (b.staffDays || []).length), 'a year has Institute days before the first day');
  });

  // ---- 2026-27, from the district's Academic Calendar ---------------------------------------------------------------
  await test('2026-27: 174 school days, day 64 on November 30, day 100 on February 4, and the kindergarten and last-day cases', () => {
    need();
    const ix = ixOf();
    eq([ymd(ix.firstLast(D('2026-11-30')).first), ymd(ix.firstLast(D('2026-11-30')).last)], ['2026-08-19', '2027-05-28'], 'first and last day');
    eq(schoolDays(ix, '2026-07-01', '2027-06-30'), 174, 'school days');
    eq(Cal.dayOfSchool(D('2026-11-30'), ix), 64, 'November 30');
    eq(dayNumbered(ix, 100), '2027-02-04', 'day 100');
    eq(Cal.dayOfSchool(D('2026-11-30'), ixOf({ firstDay: '2026-08-20' })), 63, 'a first day of August 20');
    eq(Cal.dayOfSchool(D('2026-11-30'), ixOf({ firstDay: '2026-08-21' })), 62, 'K-B, August 21');
    eq(Cal.dayOfSchool(D('2026-11-30'), ixOf({ firstDay: '2026-08-20' }, [{ id: 'k', d: '2026-08-21', kind: 'noschool' }])), 62, 'K-A, August 20 with August 21 off');
    eq(dayNumbered(ixOf({}, [{ id: 'j', d: '2027-01-26', kind: 'noschool' }]), 100), '2027-02-05', 'a No school mark on January 26');
    const june = ixOf({ lastDay: '2027-06-07' });
    eq([schoolDays(june, '2026-07-01', '2027-06-30'), june.isSchool(D('2027-05-31'))], [179, false], 'the last day on June 7');
    eq([ix.isSchool(D('2027-04-06')), ix.ccsd(D('2027-04-06')).length], [true, 0], 'April 6 (e-learning) is a school day with nothing shown');
    eq([ix.isSchool(D('2026-11-03')), ix.isSchool(D('2026-11-03'))], [false, false], 'Election Day is off');
    const off = ixOf({ ccsd: false });
    eq([off.isSchool(D('2026-11-03')), off.ccsd(D('2026-11-03')).length, ymd(off.firstLast(D('2026-11-30')).first)], [true, 0, null], 'CCSD21 dates off');
  });

  // ---- Counting ----------------------------------------------------------------------------------------------------
  await test('Counting: Winter break, December 10, Fall break from a Friday, the day before, a passed day, and a birthday', () => {
    need();
    const ix = ixOf(), mon = D('2026-11-30');
    eq(Cal.daysUntil(mon, D('2026-12-21'), true, ix), { n: 14, school: true }, 'Winter break, school days');
    eq(Cal.daysUntil(mon, D('2026-12-21'), false, ix), { n: 21, school: false }, 'Winter break, every day');
    eq(Cal.daysUntil(mon, D('2026-12-10'), true, ix), { n: 8, school: true }, 'December 10');
    eq(Cal.daysUntil(D('2026-11-20'), D('2026-11-23'), true, ix), { n: 3, school: false }, 'Fall break from Friday, November 20');
    eq([Cal.when(D('2026-12-20'), D('2026-12-21'), true, ix).key, Cal.when(D('2026-12-20'), D('2026-12-21'), false, ix).key,
      Cal.when(D('2026-12-09'), D('2026-12-10'), true, ix).key, Cal.when(D('2026-12-21'), D('2026-12-21'), true, ix).key], ['tomorrow', 'tomorrow', 'tomorrow', 'today'], 'the day before, and the day');
    eq([Cal.daysUntil(mon, D('2026-11-27'), true, ix), Cal.when(mon, D('2026-11-27'), true, ix)], [null, null], 'a passed day');
    const marks = Cal.readMarks([{ id: 'maya', d: '2015-12-15', kind: 'birthday', label: 'Maya' }]);
    const to = { mark: 'maya', d: '2026-12-15' };
    eq([ymd((Cal.resolveCount(to, D('2026-12-15'), marks, BLOCKS, ix) || {}).d), Cal.resolveCount(to, D('2026-12-16'), marks, BLOCKS, ix)], ['2026-12-15', null], 'a birthday counted to on December 15 is Off on the 16th');
    eq(ymd((Cal.resolveCount({ ccsd: 'winterBreak', d: '2026-12-21' }, mon, marks, BLOCKS, ix) || {}).d), '2026-12-21', 'Winter break counted to');
    eq(Cal.resolveCount({ ccsd: 'winterBreak', d: '2026-12-21' }, mon, marks, [], ix), null, 'a CCSD21 day with CCSD21 dates off is Off');
    eq(ymd((Cal.resolveCount({ last: true }, mon, marks, BLOCKS, ix) || {}).d), '2027-05-28', 'the last day of school');
  });

  // ---- Marks -------------------------------------------------------------------------------------------------------
  await test('Marks: no label when unnamed, bad ones dropped, the same new id on every read, runs, 500 at most, and February 29', () => {
    need();
    eq(Cal.readMarks([{ id: 'a1', d: '2026-12-10', kind: 'test' }]), [{ id: 'a1', d: '2026-12-10', kind: 'test' }], 'an unnamed mark keeps no label');
    eq(Cal.readMarks([{ id: 'b', d: '2026-02-30', kind: 'test' }, { id: 'c', d: '2026-12-10', kind: 'party' }, null, 'x']), [], 'a bad date or kind drops the mark');
    const odd = [{ id: 'same', d: '2026-12-01', kind: 'event' }, { id: 'same', d: '2026-12-02', kind: 'event' }, { id: '<b>', d: '2026-12-03', kind: 'trip', label: 'Zoo' }, { d: '2026-12-04', kind: 'test' }];
    const one = Cal.readMarks(JSON.parse(JSON.stringify(odd))).map(m => m.id), two = Cal.readMarks(JSON.parse(JSON.stringify(odd))).map(m => m.id);
    yes(JSON.stringify(one) === JSON.stringify(two) && new Set(one).size === 4 && one.every(id => /^[A-Za-z0-9]{1,40}$/.test(id)) && one[0] === 'same', `bad and duplicate ids get the same new id on every read (${one} / ${two})`);
    eq(Cal.readMarks([{ id: 'r', d: '2026-12-14', to: '2027-01-23', kind: 'test' }, { id: 's', d: '2026-12-14', to: '2026-12-18', kind: 'test' }]).map(m => m.to || null), [null, '2026-12-18'], 'a to 40 days out is dropped');
    eq(Cal.readMarks(Array.from({ length: 501 }, (_, i) => ({ id: 'm' + i, d: '2026-12-01', kind: 'event' }))).length, 500, '501 marks');
    const ix = ixOf({}, [{ id: 'leap', d: '2016-02-29', kind: 'birthday', label: 'Leo' }]);
    eq([ix.marks(D('2027-02-28')).map(m => m.id), ix.marks(D('2028-02-29')).map(m => m.id), ix.marks(D('2028-02-28')).length], [['leap'], ['leap'], 0], 'a February 29 birthday shows on February 28 in 2027');
  });

  // ---- Months and seasons -------------------------------------------------------------------------------------------
  await test('Months: rows, Weekdays only, and the seasons', () => {
    need();
    eq([Cal.monthCells(2026, 10, false).length / 7, Cal.monthCells(2026, 1, false).length / 7, Cal.monthCells(2027, 4, false).length / 7], [5, 4, 6], 'November 2026, February 2026, May 2027');
    eq([ymd(Cal.monthCells(2026, 10, false)[0]), ymd(Cal.monthCells(2026, 10, true)[0]), Cal.monthCells(2026, 10, true).length % 5], ['2026-11-01', '2026-11-02', 0], 'Sunday first, or Monday the 2nd with Weekdays only');
    eq(['2027-03-19', '2027-03-20', '2027-06-20', '2027-06-21', '2026-09-21', '2026-09-22', '2026-12-20', '2026-12-21'].map(s => Cal.season(D(s))),
      ['winter', 'spring', 'spring', 'summer', 'summer', 'fall', 'fall', 'winter'], 'seasons');
  });

  // ---- .ics files ---------------------------------------------------------------------------------------------------
  const cal = (...evs) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:Staff', ...evs.flat(), 'END:VCALENDAR'].join('\r\n');
  const ev = (...lines) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'];
  const P = (input, o) => Ics.parse(input, Object.assign({ from: '2026-07-01', to: '2028-06-30', cap: 1000, today: '2026-11-30' }, o));
  const dates = r => r.events.map(e => e.d + (e.t ? ' ' + e.t : '') + (e.to ? '→' + e.to : ''));
  const bytes = s => new Uint8Array(Buffer.from(s, 'utf8'));
  await test('.ics: folded lines, a fold inside a Cyrillic letter, escapes, a BOM, CR-only lines, and a quoted TZID', () => {
    need();
    eq(P(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:Science fa\r\n ir and art\r\n\t show'))).events.map(e => e.label), ['Science fair and art show'], 'folded with a space and a tab');
    const b = Buffer.from(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:Родительское собрание')), 'utf8'), at = b.indexOf(Buffer.from('д', 'utf8')) + 1;
    eq(P(new Uint8Array(Buffer.concat([b.subarray(0, at), Buffer.from('\r\n '), b.subarray(at)]))).events.map(e => e.label), ['Родительское собрание'], 'a fold between the two bytes of д');
    eq(P(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:Art\\, music\\; and more\\nfun'))).events.map(e => e.label), ['Art, music; and more fun'], 'escapes');
    const cr = '\uFEFF' + cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:CR only')).replace(/\r\n/g, '\r');
    eq([P(bytes(cr)).events.map(e => e.label), P(bytes(cr)).name], [['CR only'], 'Staff'], 'a BOM and CR-only lines');
    eq(dates(P(cal(ev('DTSTART;TZID="America/Chicago":20261202T093000', 'SUMMARY:Quoted')))), ['2026-12-02 09:30'], 'TZID in quotes');
  });
  await test('.ics: all-day events, DTEND and DURATION, a 40-day span, and a timed event over three days', () => {
    need();
    eq(dates(P(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:A'), ev('DTSTART:20261207', 'SUMMARY:B')))), ['2026-12-04', '2026-12-07'], 'VALUE=DATE and a bare 8-digit value');
    eq(dates(P(cal(ev('DTSTART;VALUE=DATE:20261221', 'DTEND;VALUE=DATE:20261226', 'SUMMARY:Break')))), ['2026-12-21→2026-12-25'], 'a 5-day DTEND, exclusive');
    eq(dates(P(cal(ev('DTSTART;VALUE=DATE:20270104', 'DURATION:P1W', 'SUMMARY:Week')))), ['2027-01-04→2027-01-10'], 'DURATION:P1W');
    eq(dates(P(cal(ev('DTSTART;VALUE=DATE:20261201', 'DTEND;VALUE=DATE:20270110', 'SUMMARY:Long')))), ['2026-12-01→2026-12-31'], 'an all-day event of 40 days keeps 31');
    eq(dates(P(cal(ev('DTSTART;TZID=America/Chicago:20261207T090000', 'DTEND;TZID=America/Chicago:20261209T170000', 'SUMMARY:Retreat')))), ['2026-12-07 09:00→2026-12-09'], 'a timed event over three days');
  });
  await test('.ics: a timed event of 24 hours or more shows on every day, and an evening one on its first', () => {
    need();
    const Z = 'TZID=America/Chicago', T = (a, b, ...more) => dates(P(cal(ev(`DTSTART;${Z}:${a}`, b.startsWith('P') ? 'DURATION:' + b : `DTEND;${Z}:${b}`, ...more, 'SUMMARY:Camp'))));
    eq(T('20261207T180000', '20261208T120000'), ['2026-12-07 18:00'], '6 PM to noon the next day');
    eq(T('20261207T090000', '20261208T085900'), ['2026-12-07 09:00'], 'a minute under 24 hours');
    eq(T('20261207T090000', '20261208T090000'), ['2026-12-07 09:00→2026-12-08'], '24 hours');
    eq([T('20261207T090000', '20261209T000000'), T('20261207T000000', '20261208T000000')], [['2026-12-07 09:00→2026-12-08'], ['2026-12-07 00:00']], 'one that ends at midnight ends the day before');
    eq([T('20261207T090000', 'P2DT6H'), T('20261207T090000', 'PT23H'), T('20261207T090000', 'PT30H')], [['2026-12-07 09:00→2026-12-09'], ['2026-12-07 09:00'], ['2026-12-07 09:00→2026-12-08']], 'a DURATION');
    eq([T('20270313T120000', '20270314T120000'), T('20261031T120000', '20261101T113000')], [['2027-03-13 12:00→2027-03-14'], ['2026-10-31 12:00']], 'over a time change, by the clock');
    eq(T('20261201T090000', '20270110T090000'), ['2026-12-01 09:00→2026-12-31'], 'one of 40 days keeps 31');
    eq(T('20261020T190000', '20261022T100000', 'RRULE:FREQ=WEEKLY;COUNT=3'), ['2026-10-20 19:00→2026-10-22', '2026-10-27 19:00→2026-10-29', '2026-11-03 19:00→2026-11-05'], 'each one of a repeating trip, before and after November 1');
    eq(T('20261207T090000', '20261209T170000', `RDATE;${Z}:20261214T130000`), ['2026-12-07 09:00→2026-12-09', '2026-12-14 13:00→2026-12-16'], 'one more date of its own');
    eq(dates(P(cal(ev('DTSTART:20261207T150000Z', 'DTEND:20261209T210000Z', 'SUMMARY:Camp')))), ['2026-12-07 09:00→2026-12-09'], 'in UTC');
  });
  await test('.ics: a private event keeps its date and time, and no title', () => {
    need();
    const r = P(cal(ev('DTSTART;TZID=America/Chicago:20261204T140000', 'CLASS:PRIVATE', 'SUMMARY:IEP meeting'), ev('CLASS:confidential', 'DTSTART;VALUE=DATE:20261205', 'SUMMARY:Doctor'),
      ev('DTSTART;VALUE=DATE:20261206', 'CLASS:PUBLIC', 'SUMMARY:Book fair'), ev('DTSTART;VALUE=DATE:20261212', 'CLASS:X-SECRET', 'SUMMARY:IEP again'),
      ev('UID:x', 'DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=DAILY;COUNT=3', 'CLASS:PRIVATE', 'SUMMARY:Counseling'), ev('UID:x', 'RECURRENCE-ID;VALUE=DATE:20261208', 'DTSTART;VALUE=DATE:20261211', 'SUMMARY:Counseling moved')));
    eq(r.events.map(e => e.d + '|' + (e.t || '') + '|' + e.label), ['2026-12-04|14:00|', '2026-12-05||', '2026-12-06||Book fair', '2026-12-07||', '2026-12-09||', '2026-12-11||', '2026-12-12||'], 'private, confidential, a class of its own, and one of a private set moved');
    yes(!/IEP|Doctor|Counseling/.test(JSON.stringify(r)), 'their titles are never in the result');
  });
  await test('.ics: time zones across November 1, and a weekly 7 PM meeting', () => {
    need();
    eq(dates(P(cal(ev('DTSTART;TZID=America/Chicago:20261030T190000', 'SUMMARY:a'), ev('DTSTART:20261031T120000Z', 'SUMMARY:b'), ev('DTSTART:20261102T010000Z', 'SUMMARY:c'),
      ev('DTSTART;TZID=Central Standard Time:20261101T190000', 'SUMMARY:d'), ev('DTSTART:20261102T080000', 'SUMMARY:e')))),
    ['2026-10-30 19:00', '2026-10-31 07:00', '2026-11-01 19:00', '2026-11-01 19:00', '2026-11-02 08:00'], 'Chicago, UTC, a Windows zone, and floating');
    eq(dates(P(cal(ev('DTSTART;TZID=America/Chicago:20261022T190000', 'RRULE:FREQ=WEEKLY;UNTIL=20261113T055959Z', 'SUMMARY:Board')))),
      ['2026-10-22 19:00', '2026-10-29 19:00', '2026-11-05 19:00', '2026-11-12 19:00'], 'weekly at 7 PM in Chicago, before and after the change');
  });
  await test('.ics: RRULE, EXDATE, RDATE, and RECURRENCE-ID', () => {
    need();
    const R = (start, rule, ...more) => dates(P(cal(ev(start, rule, ...more, 'SUMMARY:R'))));
    eq(R('DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4'), ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16'], 'WEEKLY with BYDAY and COUNT');
    eq(R('DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=WEEKLY;UNTIL=20261221'), ['2026-12-07', '2026-12-14', '2026-12-21'], 'UNTIL as a date');
    eq(R('DTSTART;TZID=America/Chicago:20261207T150000', 'RRULE:FREQ=WEEKLY;UNTIL=20261214T210000Z'), ['2026-12-07 15:00', '2026-12-14 15:00'], 'UNTIL as a UTC date-time');
    eq(R('DTSTART;VALUE=DATE:20261203', 'RRULE:FREQ=WEEKLY;INTERVAL=3;COUNT=3'), ['2026-12-03', '2026-12-24', '2027-01-14'], 'INTERVAL 3');
    eq(R('DTSTART;VALUE=DATE:20260917', 'RRULE:FREQ=MONTHLY;BYDAY=3TH;COUNT=4'), ['2026-09-17', '2026-10-15', '2026-11-19', '2026-12-17'], 'MONTHLY on the third Thursday');
    eq(R('DTSTART;VALUE=DATE:20261031', 'RRULE:FREQ=MONTHLY;COUNT=3'), ['2026-10-31', '2026-12-31', '2027-01-31'], 'MONTHLY on the 31st skips short months');
    eq(R('DTSTART;VALUE=DATE:20151215', 'RRULE:FREQ=YEARLY'), ['2026-12-15', '2027-12-15'], 'YEARLY');
    eq(R('DTSTART;VALUE=DATE:20261228', 'RRULE:FREQ=DAILY;COUNT=3'), ['2026-12-28', '2026-12-29', '2026-12-30'], 'DAILY');
    yes(R('DTSTART;VALUE=DATE:20130107', 'RRULE:FREQ=DAILY').includes('2027-05-28'), 'a DAILY rule from 2013 with no end reaches May 28, 2027');
    eq(R('DTSTART;VALUE=DATE:20261204', 'RRULE:FREQ=YEARLY;BYWEEKNO=49'), ['2026-12-04'], 'an unknown part keeps only the first date');
    eq(R('DTSTART;VALUE=DATE:20260625', 'RRULE:FREQ=DAILY;COUNT=10'), ['2026-07-01', '2026-07-02', '2026-07-03', '2026-07-04'], 'COUNT counts from DTSTART, before the window');
    eq(R('DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=DAILY;COUNT=5', 'EXDATE;VALUE=DATE:20261208').length, 4, 'COUNT=5 with one EXDATE');
    eq(R('DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=DAILY;COUNT=10', 'EXDATE;VALUE=DATE:20261208,20261210', 'EXDATE;VALUE=DATE:20261214'),
      ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-15', '2026-12-16'], 'EXDATE as a list and on two lines');
    eq(R('DTSTART;VALUE=DATE:20261207', 'RDATE;VALUE=DATE:20261209,20261211'), ['2026-12-07', '2026-12-09', '2026-12-11'], 'RDATE');
    const club = ev('UID:club', 'DTSTART;TZID=America/Chicago:20261203T140000', 'RRULE:FREQ=WEEKLY;COUNT=3', 'SUMMARY:Club');
    const moved = ev('UID:club', 'RECURRENCE-ID;TZID=America/Chicago:20261210T140000', 'DTSTART;TZID=America/Chicago:20261211T140000', 'SUMMARY:Club moved');
    const gone = ev('UID:club', 'RECURRENCE-ID;TZID=America/Chicago:20261217T140000', 'DTSTART;TZID=America/Chicago:20261217T140000', 'STATUS:CANCELLED', 'SUMMARY:Club');
    const lone = ev('UID:nobody', 'RECURRENCE-ID:20261218T200000Z', 'DTSTART:20261218T200000Z', 'SUMMARY:Lone');
    eq(P(cal(club, moved, gone, lone)).events.map(e => `${e.d} ${e.t} ${e.label}`), ['2026-12-03 14:00 Club', '2026-12-11 14:00 Club moved', '2026-12-18 14:00 Lone'],
      'a RECURRENCE-ID moves one, another cancels one, and one with no event is kept');
  });
  // The start (all day, or a time in Chicago), the rule, the dates it gives, worked out by hand from RFC 5545, and any
  // lines more. "…, 24 in all" lists only the first ones.
  await test('.ics: repeat rules: BYSETPOS, COUNT, WKST, YEARLY, and RDATE', () => {
    need();
    const wrong = [];
    for (const [what, start, rule, want, ...more] of [
      ['the second Tuesday', '20261208', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=2;COUNT=4', '2026-12-08, 2027-01-12, 2027-02-09, 2027-03-09'],
      ['the same with an ordinal', '20261208', 'FREQ=MONTHLY;BYDAY=2TU;COUNT=4', '2026-12-08, 2027-01-12, 2027-02-09, 2027-03-09'],
      ['the last Friday', '20261225', 'FREQ=MONTHLY;BYDAY=FR;BYSETPOS=-1;COUNT=4', '2026-12-25, 2027-01-29, 2027-02-26, 2027-03-26'],
      ['the last weekday', '20261231', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=4', '2026-12-31, 2027-01-29, 2027-02-26, 2027-03-31'],
      ['the first weekday', '20270101', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=1;COUNT=4', '2027-01-01, 2027-02-01, 2027-03-01, 2027-04-01'],
      ['the first and the last', '20270104', 'FREQ=MONTHLY;BYDAY=MO,WE;BYSETPOS=1,-1;COUNT=4', '2027-01-04, 2027-01-27, 2027-02-01, 2027-02-24'],
      ['the fifth Tuesday, in months that have one', '20261229', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=5;COUNT=3', '2026-12-29, 2027-03-30, 2027-06-29'],
      ['the fourth Thursday of November', '20261126', 'FREQ=YEARLY;BYMONTH=11;BYDAY=TH;BYSETPOS=4', '2026-11-26, 2027-11-25'],
      ['the second Tuesday since 2020', '20200114', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=2', '2026-07-14, 2026-08-11, 2026-09-08, 24 in all'],
      ['the second Tuesday every other month, to April 13', '20261208', 'FREQ=MONTHLY;INTERVAL=2;BYDAY=TU;BYSETPOS=2;UNTIL=20270413', '2026-12-08, 2027-02-09, 2027-04-13'],
      ['the second Tuesday at 7 PM, across November 1', '20261013T190000', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=2;COUNT=3', '2026-10-13 19:00, 2026-11-10 19:00, 2026-12-08 19:00'],
      ['the 15th, or the weekday before', '20270115', 'FREQ=MONTHLY;BYMONTHDAY=13,14,15;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=5', '2027-01-15, 2027-02-15, 2027-03-15, 2027-04-15, 2027-05-14'],
      ['the last of a week’s three', '20261204', 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYSETPOS=-1;COUNT=3', '2026-12-04, 2026-12-11, 2026-12-18'],
      ['BYSETPOS with an EXDATE', '20261208', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=2;COUNT=4', '2026-12-08, 2027-02-09, 2027-03-09', 'EXDATE;VALUE=DATE:20270112'],
      ['a start off its rule still counts', '20261204', 'FREQ=MONTHLY;BYSETPOS=-1;BYDAY=FR;COUNT=3', '2026-12-04, 2026-12-25, 2027-01-29'],
      ['no such place: the first date', '20261208', 'FREQ=MONTHLY;BYDAY=TU;BYSETPOS=0', '2026-12-08'],
      ['COUNT=1, weekly', '20261207', 'FREQ=WEEKLY;COUNT=1', '2026-12-07'],
      ['COUNT=1, daily', '20261207', 'FREQ=DAILY;COUNT=1', '2026-12-07'],
      ['COUNT=1, monthly', '20261208', 'FREQ=MONTHLY;BYDAY=2TU;COUNT=1', '2026-12-08'],
      ['COUNT=2', '20261207', 'FREQ=WEEKLY;COUNT=2', '2026-12-07, 2026-12-14'],
      ['6,000 days from 2012, to June 5, 2028', '20120102', 'FREQ=DAILY;COUNT=6000', '2026-07-01, 2026-07-02, 706 in all'],
      ['5,000 days from 2012, over by 2026', '20120102', 'FREQ=DAILY;COUNT=5000', ''],
      ['every other week from Monday', '20270105', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO', '2027-01-05, 2027-01-10, 2027-01-19, 2027-01-24'],
      ['every other week from Sunday', '20270105', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU', '2027-01-05, 2027-01-17, 2027-01-19, 2027-01-31'],
      ['no WKST: from Monday', '20270105', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU', '2027-01-05, 2027-01-10, 2027-01-19, 2027-01-24'],
      ['every other week from Sunday, since 2025', '20250901', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=SU', '2026-07-05, 2026-07-06, 2026-07-19, 2026-07-20, 104 in all'],
      ['weekdays: WKST changes nothing', '20261207', 'FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,WE;WKST=SU', '2026-12-07, 2026-12-09, 2026-12-21, 2026-12-23'],
      ['every week: WKST changes nothing', '20270105', 'FREQ=WEEKLY;COUNT=4;BYDAY=TU,SU;WKST=SU', '2027-01-05, 2027-01-10, 2027-01-12, 2027-01-17'],
      ['the 20th Monday of the year', '20270517', 'FREQ=YEARLY;BYDAY=20MO', '2027-05-17, 2028-05-15'],
      ['the last Friday of the year', '20261225', 'FREQ=YEARLY;BYDAY=-1FR', '2026-12-25, 2027-12-31'],
      ['every Tuesday of the year', '20261222', 'FREQ=YEARLY;BYDAY=TU;COUNT=4', '2026-12-22, 2026-12-29, 2027-01-05, 2027-01-12'],
      ['the first Tuesday of the year', '20270105', 'FREQ=YEARLY;BYDAY=TU;BYSETPOS=1', '2027-01-05, 2028-01-04'],
      ['months out of order', '20270309', 'FREQ=YEARLY;BYMONTH=12,3;BYDAY=2TU', '2027-03-09, 2027-12-14, 2028-03-14'],
      ['months out of order, twice', '20270309', 'FREQ=YEARLY;BYMONTH=12,3;BYDAY=2TU;COUNT=2', '2027-03-09, 2027-12-14'],
      ['a school year’s months', '20270914', 'FREQ=YEARLY;BYMONTH=9,10,11,12,1,2,3,4,5;BYDAY=2TU', '2027-09-14, 2027-10-12, 2027-11-09, 2027-12-14, 2028-01-11, 2028-02-08, 2028-03-14, 2028-04-11, 2028-05-09'],
      ['a day that never comes', '20261201', 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30', '2026-12-01'],
      ['a month and a day said twice', '20261215', 'FREQ=YEARLY;BYMONTH=12,12;BYMONTHDAY=15,15;COUNT=2', '2026-12-15, 2027-12-15'],
      ['a weekday said twice', '20261207', 'FREQ=WEEKLY;BYDAY=MO,MO,WE;COUNT=4', '2026-12-07, 2026-12-09, 2026-12-14, 2026-12-16'],
      ['February 29', '20240229', 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=29', '2028-02-29'],
      ['an RDATE in UTC keeps its day', '20261209T190000', '', '2026-12-09 19:00, 2026-12-16 19:00', 'RDATE:20261217T010000Z'],
      ['an RDATE keeps its time', '20261209T190000', '', '2026-12-09 19:00, 2026-12-16 09:00', 'RDATE;TZID=America/Chicago:20261216T090000'],
      ['an RDATE’s days', '20261207', '', '2026-12-07, 2026-12-09, 2026-12-11', 'RDATE;VALUE=DATE:20261209,20261211'],
      ['an RDATE the rule has: once', '20261209T190000', 'FREQ=WEEKLY;COUNT=2', '2026-12-09 19:00, 2026-12-16 19:00', 'RDATE:20261217T010000Z']
    ]) {
      const all = dates(P(cal(ev((start.length > 8 ? 'DTSTART;TZID=America/Chicago:' : 'DTSTART;VALUE=DATE:') + start, ...(rule ? ['RRULE:' + rule] : []), ...more, 'SUMMARY:R'))));
      const n = want.split(', ').length - 1, got = /in all$/.test(want) ? [...all.slice(0, n), all.length + ' in all'] : all;
      if (got.join(', ') !== want) wrong.push(`${what} (${rule}): ${got.slice(0, 20).join(', ') || 'none'}, not ${want || 'none'}`);
    }
    yes(!wrong.length, wrong.join('\n'));
  });
  // Counted, never timed, so every device reads a feed the same: the reader's date and time zone work, and the dates kept.
  await test('.ics: a feed with long lists, old daily rules, or too many of them is little work', () => {
    need();
    const work = text => {
      let n = 0; const utc = Date.UTC, proto = Intl.DateTimeFormat.prototype, parts = proto.formatToParts;
      Date.UTC = (...a) => { n++; return utc(...a); }; proto.formatToParts = function (...a) { n++; return parts.apply(this, a); };
      try { const r = P(text); return { r, n }; } finally { Date.UTC = utc; proto.formatToParts = parts; }
    };
    const lists = work(cal(ev('DTSTART;VALUE=DATE:20261201', `RRULE:FREQ=YEARLY;BYMONTH=${Array(300).fill(2)};BYMONTHDAY=${Array(300).fill(30)}`, 'SUMMARY:Lists')));
    const old = work(cal(...Array.from({ length: 50 }, (_, i) => ev('DTSTART;TZID=America/Chicago:20000101T090000', 'RRULE:FREQ=DAILY;COUNT=9000;UNTIL=20991231T000000Z', 'SUMMARY:Old ' + i))));
    yes(dates(lists.r).join() === '2026-12-01' && lists.n < 1000 && !old.r.events.length && old.n < 1000, `300 months and days that never land, and 50 daily events over since 2024 (${lists.n} and ${old.n} steps)`);
    // Rules in one feed share 2,000,000 periods, 19,543 for each of these, or their days, some 47,000 for each of the
    // yearly ones. Past that, a rule keeps its first date.
    const many = P(cal(...Array.from({ length: 110 }, (_, i) => ev('DTSTART;VALUE=DATE:19750101', 'RRULE:FREQ=DAILY;COUNT=90000;BYMONTH=12;BYMONTHDAY=25', 'SUMMARY:Old ' + i)), ev('DTSTART;VALUE=DATE:20261207', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Last')));
    eq([many.events.filter(e => e.label === 'Last').map(e => e.d), many.events.filter(e => e.d === '2027-12-25').length], [['2026-12-07'], 102], '110 daily rules from 1975, then a weekly one');
    const years = P(cal(...Array.from({ length: 50 }, (_, i) => ev('DTSTART;VALUE=DATE:19000101', 'RRULE:FREQ=YEARLY;BYDAY=MO,TU,WE,TH,FR,SA,SU;COUNT=90000', 'SUMMARY:Old ' + i))));
    eq(years.total, 42 * 731, '50 yearly rules with every day of the year, from 1900: 42 are read');
  });
  await test('.ics: cancelled events, VALARM and VTODO, no notes or places, the cut at 1,000, the 5 MB limit, a web page, and the same text twice', () => {
    need();
    eq(P(cal(ev('DTSTART;VALUE=DATE:20261204', 'STATUS:CANCELLED', 'SUMMARY:Off'), ev('DTSTART;VALUE=DATE:20261205', 'SUMMARY:On'))).events.map(e => e.label), ['On'], 'STATUS:CANCELLED');
    const r = P(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:Trip', 'DESCRIPTION:Bring a lunch', 'LOCATION:Brookfield Zoo', 'ATTENDEE;CN=Ms. Lee:mailto:lee@example.org',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'SUMMARY:Alarm words', 'TRIGGER:-PT15M', 'END:VALARM'), ['BEGIN:VTODO', 'DTSTART;VALUE=DATE:20261205', 'SUMMARY:A task', 'END:VTODO']));
    eq(r.events.map(e => e.label), ['Trip'], 'VALARM and VTODO skipped');
    yes(!/lunch|Brookfield|Lee|Alarm|task/.test(JSON.stringify(r)), 'DESCRIPTION, LOCATION, and ATTENDEE are never in the result');
    const many = Array.from({ length: 1500 }, (_, i) => ev('DTSTART;VALUE=DATE:' + Cal.ymd(Cal.addDays(D('2026-07-01'), Math.floor(i * 365 / 1500))).replace(/-/g, ''), 'SUMMARY:E' + i));
    const big = P(cal(...many)), late = many.length - many.filter((_, i) => Cal.ymd(Cal.addDays(D('2026-07-01'), Math.floor(i * 365 / 1500))) < '2026-11-01').length;
    const before = big.events.filter(e => e.d < '2026-11-01');
    yes(big.total === 1500 && big.cut && big.events.length === 1000 && big.events.filter(e => e.d >= '2026-11-01').length === late &&
      before.every(e => e.d >= before[0].d) && before.length === 1000 - late && before[0].d > '2026-07-01', `1,500 events with cap 1,000: November on, then the latest before it (${big.events.length}, ${late} from November, earliest ${before[0] && before[0].d})`);
    eq(P(cal(...many), { cap: 300 }).events.length, 300, 'cap 300');
    eq(P(bytes(cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:' + 'x'.repeat(6 * 1024 * 1024))))).tooBig, true, 'a 6 MB input is refused');
    eq(P('<!doctype html><html><body>Calendar</body></html>').bad, true, 'a web page is not a calendar');
    const text = cal(...many.slice(0, 40));
    yes(JSON.stringify(P(text)) === JSON.stringify(P(text)), 'the same text twice gives the same events');
  });
  await test('.ics: CCSD21’s own feed (tests/fixtures/calendar/ccsd21-feed.ics)', () => {
    need();
    const r = P(new Uint8Array(fs.readFileSync(path.join(__dirname, 'fixtures', 'calendar', 'ccsd21-feed.ics'))));
    const labor = r.events.filter(e => e.label === 'No School - Labor Day'), boe = r.events.filter(e => e.label === 'Board of Education Meeting');
    eq([r.bad, r.name, labor], [false, 'CCSD21', [{ d: '2026-09-07', t: '08:00', label: 'No School - Labor Day' }]], 'its name, and Labor Day once');
    yes(boe.length >= 8 && boe.every(e => e.t === '19:00') && boe.some(e => e.d === '2026-10-15') && boe.some(e => e.d === '2026-11-12'), 'the Board of Education meets at 7 PM before and after November 1: ' + boe.map(e => e.d + ' ' + e.t).join(', '));
    yes(r.events.length > 40 && r.events.every(e => e.d >= '2026-07-01'), `nothing from 2013 to 2025 (${r.events.length} dates)`);
  });

  // ---- Links -------------------------------------------------------------------------------------------------------
  const GID = 'ccsd21.org_hmmvndirsrte943inu9gg2fua4@group.calendar.google.com';
  const GICS = 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(GID) + '/public/basic.ics';
  const FAKE_KEY = 'AIza' + 'x'.repeat(35);   // (built here: no file holds a key)
  // A stand-in fetch: answer(url, init) gives { status, type, body, length }, or throws. calls: each [url, init].
  const fakeFetch = answer => {
    const calls = [];
    const f = async (url, init) => {
      calls.push([String(url), init || {}]);
      const a = await answer(String(url), init || {});
      const body = typeof a.body === 'string' ? a.body : JSON.stringify(a.body === undefined ? '' : a.body);
      const headers = new Map([['content-type', a.type || 'text/calendar'], ...(a.length != null ? [['content-length', String(a.length)]] : [])]);
      f.bodyRead = f.bodyRead || false;
      return { ok: a.status >= 200 && a.status < 300, status: a.status, headers: { get: k => headers.get(String(k).toLowerCase()) || null },
        json: async () => { f.bodyRead = true; return JSON.parse(body); }, text: async () => { f.bodyRead = true; return body; },
        arrayBuffer: async () => { f.bodyRead = true; return new Uint8Array(Buffer.from(body)).buffer; },
        body: { getReader: () => { f.bodyRead = true; let done = false; return { read: async () => done ? { done: true } : (done = true, { done: false, value: new Uint8Array(Buffer.from(body)) }), cancel: async () => {} }; } } };
    };
    f.calls = calls;
    return f;
  };
  const WIN = { from: '2026-07-01', to: '2028-06-30', cap: 1000, today: '2026-11-30', onLine: true };
  await test('Links: normalize, Google’s forms of one calendar, a secret address, and links that aren’t https', () => {
    need();
    eq([Links.normalize('webcal://example.org/cal.ics').url, Links.normalize(' http://example.org/x.ics ').url], ['https://example.org/cal.ics', 'https://example.org/x.ics'], 'webcal:// and http://');
    const b64 = Buffer.from(GID).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const forms = [GICS, 'https://calendar.google.com/calendar/embed?src=' + encodeURIComponent(GID) + '&ctz=America%2FChicago', 'https://calendar.google.com/calendar/u/0?cid=' + b64, 'https://calendar.google.com/calendar/r?cid=' + b64];
    const got = forms.map(f => Links.normalize(f)).concat([Links.normalize(GID, { bare: true })]);
    yes(got.every(g => g.url === GICS && g.googleId === GID), 'every form gives the public address: ' + got.map(g => g.url || g.error).join(' | '));
    yes(new Set(got.map(g => Cal.linkId(g.url))).size === 1 && /^l[0-9a-f]{8}$/.test(Cal.linkId(GICS)), 'and one link id');
    eq(Links.normalize('https://calendar.google.com/calendar/ical/' + encodeURIComponent(GID) + '/private-0123456789abcdef0123456789abcdef/basic.ics'), { error: 'private' }, 'a secret address');
    eq([Links.normalize('javascript:alert(1)'), Links.normalize('ftp://example.org/a.ics'), Links.normalize(GID)], [{ error: 'badLink' }, { error: 'badLink' }, { error: 'badLink' }], 'javascript:, ftp:, and a bare id outside the field');
    eq([Links.EVERY_MS, [new Date(2026, 10, 30, 19, 59), new Date(2026, 10, 30, 20, 0), new Date(2026, 11, 1, 5, 59), new Date(2026, 11, 1, 6, 0)].map(Links.quiet)], [6 * 3600e3, [false, true, true, false]], 'every 6 hours, never from 8 PM to 6 AM');
  });
  await test('Links: keys.json read on demand, and only a key-shaped value counts', async () => {
    need();
    const said = [], info = console.info;
    console.info = (...a) => said.push(a.join(' '));
    try {
      const base = 'https://board.example/widgets/calendar/index.html', none = [];
      for (const answer of [{ status: 404, body: 'Not found', type: 'text/html' }, { status: 200, body: '{broken' }, { status: 200, body: { googleCalendar: 5 } }, { status: 200, body: { googleCalendar: 'abc' } }]) {
        const f = fakeFetch(() => answer);
        none.push(await Links.key(f, base));
        yes(f.calls[0][0] === 'https://board.example/keys.json' && f.calls[0][1].cache === 'no-store', 'read beside index.html, never cached: ' + JSON.stringify(f.calls[0]));
      }
      none.push(await Links.key(fakeFetch(() => { throw new TypeError('Failed to fetch'); }), base), await Links.key(fakeFetch(() => ({ status: 200, body: { googleCalendar: FAKE_KEY } })), 'file:///C:/21Board/widgets/calendar/index.html'));
      eq([none, said.length], [[null, null, null, null, null, null], 1], 'missing, broken, the wrong shape, offline, and a file:// page are no key, with one note');
      eq(await Links.key(fakeFetch(() => ({ status: 200, body: { googleCalendar: FAKE_KEY } })), base), FAKE_KEY, 'the key');
    } finally { console.info = info; }
  });
  await test('Links: a Google link through the Calendar API', async () => {
    need();
    const nokey = fakeFetch(() => ({ status: 200, body: {} }));
    eq([await Links.read({ url: GICS }, Object.assign({ fetch: nokey, key: null }, WIN)), nokey.calls.length], [{ error: 'blocked' }, 0], 'no key: blocked, and nothing fetched');
    const f = fakeFetch(url => url.includes('pageToken=p2')
      ? { status: 200, type: 'application/json', body: { items: [{ status: 'confirmed', summary: 'Board meeting', start: { dateTime: '2026-11-01T19:00:00-06:00' }, end: { dateTime: '2026-11-01T21:00:00-06:00' } }] } }
      : { status: 200, type: 'application/json', body: { summary: 'CCSD21', nextPageToken: 'p2', items: [
        { status: 'confirmed', summary: 'Winter break', start: { date: '2026-12-21' }, end: { date: '2026-12-24' } },
        { status: 'confirmed', summary: 'Before the change', start: { dateTime: '2026-10-31T19:00:00-05:00' }, end: { dateTime: '2026-10-31T20:00:00-05:00' } },
        { status: 'cancelled', summary: 'Gone', start: { date: '2026-12-01' }, end: { date: '2026-12-02' } }] } });
    const r = await Links.read({ url: GICS }, Object.assign({ fetch: f, key: FAKE_KEY }, WIN));
    eq([r.name, r.events], ['CCSD21', [{ d: '2026-10-31', t: '19:00', label: 'Before the change' }, { d: '2026-11-01', t: '19:00', label: 'Board meeting' }, { d: '2026-12-21', to: '2026-12-23', label: 'Winter break' }]], 'two pages joined');
    const u = decodeURIComponent(f.calls[0][0]);
    yes(f.calls.length === 2 && u.startsWith('https://www.googleapis.com/calendar/v3/calendars/' + GID + '/events?') && u.includes('key=' + FAKE_KEY) && u.includes('singleEvents=true') &&
      u.includes('fields=summary,nextPageToken,items(status,summary,visibility,start,end)') && f.calls[1][0].includes('pageToken=p2'), 'the API’s address: ' + u);
    eq([f.calls[0][1].referrerPolicy, f.calls[0][1].credentials], ['strict-origin-when-cross-origin', 'omit'], 'the board’s origin as its referrer, no cookies');
    const err = async status => (await Links.read({ url: GICS }, Object.assign({ fetch: fakeFetch(() => ({ status, body: { error: {} }, type: 'application/json' })), key: FAKE_KEY }, WIN))).error;
    eq([await err(403), await err(404), await err(503)], ['blocked', 'notPublic', 'later'], '403, 404, and 503');
    eq(Links.apiToEvents({ summary: 'X', items: [{ summary: 'Long', start: { date: '2026-12-01' }, end: { date: '2027-01-15' } }] }).events, [{ d: '2026-12-01', to: '2026-12-31', label: 'Long' }], 'a span over 31 days keeps 31');
    eq(Links.apiToEvents({ summary: 'X', items: [
      { summary: 'Camp', start: { dateTime: '2026-12-07T09:00:00-06:00' }, end: { dateTime: '2026-12-09T15:00:00-06:00' } }, { summary: 'Dance', start: { dateTime: '2026-12-11T18:00:00-06:00' }, end: { dateTime: '2026-12-12T00:00:00-06:00' } },
      { summary: 'IEP meeting', visibility: 'private', start: { date: '2026-12-14' }, end: { date: '2026-12-15' } }] }).events,
    [{ d: '2026-12-07', to: '2026-12-09', t: '09:00', label: 'Camp' }, { d: '2026-12-11', t: '18:00', label: 'Dance' }, { d: '2026-12-14', label: '' }], 'a timed trip on every day, an evening on one, and a private event with no title');
  });
  await test('Links: any other link with plain fetch', async () => {
    need();
    const body = cal(ev('DTSTART;VALUE=DATE:20261204', 'SUMMARY:Library day'));
    const f = fakeFetch(() => ({ status: 200, body }));
    const r = await Links.read({ url: 'https://example.org/library.ics' }, Object.assign({ fetch: f }, WIN));
    eq([r.name, r.events, f.calls[0][1].referrerPolicy, f.calls[0][1].credentials], ['Staff', [{ d: '2026-12-04', label: 'Library day' }], 'no-referrer', 'omit'], 'read and parsed, with no referrer');
    const err = async answer => (await Links.read({ url: 'https://example.org/x.ics' }, Object.assign({ fetch: fakeFetch(answer) }, WIN))).error;
    eq([await err(() => { throw new TypeError('Failed to fetch'); }), await err(() => ({ status: 404, body: 'no' })), await err(() => ({ status: 200, type: 'text/html; charset=utf-8', body: '<html></html>' })),
      await err(() => ({ status: 200, body: 'hello' }))], ['blocked', 'badLink', 'webpage', 'notCal'], 'a thrown fetch while online, a 404, a web page, and no calendar');
    const huge = fakeFetch(() => ({ status: 200, body, length: 6 * 1024 * 1024 }));
    eq([(await Links.read({ url: 'https://example.org/x.ics' }, Object.assign({ fetch: huge }, WIN))).error, huge.bodyRead], ['tooBig', false], 'a Content-Length of 6 MB, before the body is read');
    eq((await Links.read({ url: 'https://example.org/x.ics' }, Object.assign({ fetch: f }, WIN, { onLine: false }))).error, 'offline', 'offline');
    const secret = fakeFetch(() => ({ status: 200, body }));
    eq([(await Links.read({ url: 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(GID) + '/private-0123456789abcdef0123456789abcdef/basic.ics' }, Object.assign({ fetch: secret }, WIN))).error, secret.calls.length], ['private', 0], 'a secret Google address in saved content: nothing asked');
  });

  for (const f of failures) console.log('FAIL ' + f);
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
})();
