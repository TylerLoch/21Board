/*
 * 21Board — Node test of every words table and the SDK's words engine, no browser:  node tests/words.js
 *
 * Loads the "// #region Words" region of sdk/board21.js into a vm, as tests/merge.js loads board.js's merge region,
 * and requires tools/words.js. Then checks:
 *   1. the real tables pass: every widget with a words.js, the common words, and the starter's (widgets/_template),
 *      with no problems;
 *   2. each rule of tools/words.js bites once, on one small broken copy each, with its file and line, and the widgets
 *      that list their languages are the ones with a table, but those still to come (NOT_YET); and the board's own
 *      words, board-words.js, against a small board.js, index.html, and sw.js of the tests' own (BOARD_TABLE); and the
 *      ratchet: tools/wordy.js on small cases, and a new word in board.js, one gone, and --left --write;
 *   3. the layout: --format leaves every real table as it is, and lays out a scrambled copy, the board's with its
 *      // ---- headers;
 *   4. the Sheet: --sheet's columns, plural lines and hints, and --apply's changes, conflicts, and English edits; and
 *      the emoji picker's School words, a tab of their own;
 *   5-12. the engine: lookup, plurals, placeholders, numbers and dates, frame names and addresses, the pseudo
 *      language, and the common words; and the fonts: the board's Inter has every letter of tools/inter-chars.json and
 *      every words table, one weight axis with a heavier regular, and the Calculator's italic has every letter of its
 *      word of;
 *   13. the Clock's Time in words, against typed cases. Edit a number row, and edit its case in the same change.
 *   14. the Calculator: its engine's English is words.js's, and its problems read aloud in four languages, against typed
 *      cases.
 *   15. Weather's sentences, against typed cases, and the English dates Intl gives.
 *   16. The Calendar's sentences: "Yesterday was …" for each day of the week in Russian and Ukrainian, whose verb
 *      follows the weekday, against typed cases.
 *   17. Board Sync's times: board.js's when() with each language's row, a device's own time format, and the hour as
 *      the count, so Spanish says a la 1 and Ukrainian об 11, against typed cases.
 *   18. One list of languages: every copy of the SDK's list, and each count that follows it, in the shipped code, the
 *      tools, and the docs, agrees with it. A fifth language in a copy of the SDK names every other place to change.
 * The rule checks, the Sheet, and the engine's plurals run on a widget of the tests' own (FIXTURE below), so a
 * reviewer's edit to a real widget's words never breaks them, but for 13 to 17. It writes no file: every broken copy and
 * round trip stays in memory.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), child = require('child_process');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

let passed = 0, failed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; failures.push(name + '\n      ' + String(e && e.message || e).split('\n').join('\n      ')); }
}
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const yes = (cond, what) => { if (!cond) throw new Error(what); };

// ---- The SDK's Words region, by its markers.
let Words = null, W = null, loadError = '';
try {
  const SRC = read('sdk/board21.js');
  const start = SRC.indexOf('// #region Words'), end = SRC.indexOf('// #endregion Words', start);
  if (start < 0 || end < 0) throw new Error('sdk/board21.js: the "Words" region is missing');
  Words = vm.compileFunction(SRC.slice(start, end) + '\nreturn Words;', [], { filename: 'board21.js#words' })();
} catch (e) { loadError = e.message; }
try { W = require(path.join(ROOT, 'tools', 'words.js')); } catch (e) { loadError = loadError || e.message; }
const need = () => { if (!Words || !W) throw new Error(loadError || 'not loaded'); };

// The engine for one window's language, with what it says to the console.
const engine = (lang, ...tables) => {
  const said = [];
  const w = Words.create({ lang: () => lang, say: (level, text) => said.push([level, text]) });
  tables.forEach(t => w.add(t));
  return Object.assign(w, { said });
};
const sp = s => String(s).replace(/[  ]/g, ' ');

// ---- The fixture: a widget of the tests' own, in memory, as tools/words.js lays it out. Its registry entry, its
// words.js (the common words it uses listed at the end, from the SDK), and its page.
const SDK = 'sdk/board21.js', FIX = 'widgets/fixture/words.js', FIX_PAGE = 'widgets/fixture/index.html';
const FIX_TABLE = `// Fixture: a widget of the tests' own.
Board21.words({
  window: {
    'chip.min': { note: 'Preset buttons 1m, 5m, and 10m. The m means minutes.', max: 6, fill: { n: '15' },
      en: '{n}m',
      es: '{n} min',
      ru: '{n} мин',
      uk: '{n} хв' },
    'chip.label': { note: 'Screen reader name of a preset button.',
      en: { one: '{n} minute', other: '{n} minutes' },
      es: { one: '{n} minuto', other: '{n} minutos' },
      ru: { one: '{n} минута', few: '{n} минуты', many: '{n} минут', other: '{n} минуты' },
      uk: { one: '{n} хвилина', few: '{n} хвилини', many: '{n} хвилин', other: '{n} хвилини' } },

    minus: { note: 'Screen reader name of the −1:00 button.',
      en: 'Subtract one minute',
      es: 'Restar un minuto',
      ru: 'Убавить минуту',
      uk: 'Відняти хвилину' }
  },
  board: {
    'title.done': { note: 'Title bar when the time is up.',
      en: 'Done!',
      es: '¡Listo!',
      ru: 'Готово!',
      uk: 'Готово!' },

    'sound.beep': {
      en: 'Beep',
      es: 'Pitido',
      ru: 'Писк',
      uk: 'Писк' },
    'sound.chime': {
      en: 'Chime',
      es: 'Campanita',
      ru: 'Звон',
      uk: 'Дзвін' },
    warn: { note: 'Menu heading over the warning choices.',
      en: 'Warning',
      es: 'Aviso',
      ru: 'Предупреждение',
      uk: 'Попередження' }
  },
  dynamic: ['sound.']
});
`;
const FIX_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Fixture</title>
<script src="../../sdk/board21.js"></script>
<script src="words.js"></script>
</head>
<body>
  <div id="chips"></div>
  <button id="minus" aria-label="Subtract one minute" data-t-aria-label="minus">−1:00</button>
  <button id="go" aria-label="Start" data-t-aria-label="b21.start"></button>
<script>
  const PRESETS = [1, 5, 10];
  let running = false;
  for (const m of PRESETS) {
    const b = document.createElement('button');
    b.textContent = Board21.t('chip.min', { n: m });
    b.setAttribute('aria-label', Board21.t('chip.label', { n: m }));
    document.getElementById('chips').append(b);
  }
  function render(done) {
    document.getElementById('go').setAttribute('aria-label', Board21.t(running ? 'b21.pause' : 'b21.start'));
    Board21.window.setTitle(done ? Board21.ui('title.done') : '');
  }
  Board21.menu.set([
    ...['beep', 'chime'].map(k => ({ id: 'sound:' + k, label: Board21.ui('sound.' + k) })),
    { heading: true, label: Board21.ui('warn') }
  ]);
</script>
</body>
</html>
`;
// The list of the common words the fixture's page uses, as --format writes it: each key padded to the longest plus two.
const trailer = used => {
  const common = Words.COMMON_WORDS.window, width = Math.max(...used.map(k => k.length)) + 2;
  return '// Common words used here (edit them in sdk/board21.js):\n' + used.map(k => '// ' + k.padEnd(width) + ['en', 'es', 'ru', 'uk'].map(l => common[k][l]).join(' | ') + '\n').join('');
};
let FIXTURE = {};
try {
  FIXTURE = {
    'widgets/registry.js': `self.BOARD21_WIDGETS = [{ id: 'fixture', name: 'Fixture', entry: '${FIX_PAGE}', files: ['${FIX_PAGE}', '${FIX}'], languages: ['en', 'es', 'ru', 'uk'] }];\n`,
    [FIX]: FIX_TABLE + trailer(['b21.start', 'b21.pause']),
    [FIX_PAGE]: FIX_HTML
  };
} catch (e) { loadError = loadError || e.message; }
// (the real starter, widgets/_template/index.html, the apps' words, sdk/app-words.js, the picture cards,
// widgets/cards.js, and the board's words, board-words.js, left out: tools/words.js checks them with the widgets)
const fixture = (changes = {}) => Object.assign({ 'widgets/_template/index.html': null, 'sdk/app-words.js': null, 'widgets/cards.js': null, 'board-words.js': null }, FIXTURE, changes);
const fixTable = () => W.parse(FIX, FIXTURE[FIX]);

// ---- 1. The real tables pass.
test('the real tables: every widget with a words.js, and the common words, with no problems', () => {
  need();
  const box = { self: {} };
  vm.runInNewContext(read('widgets/registry.js'), box);
  const want = box.self.BOARD21_WIDGETS.filter(w => !w.external && fs.existsSync(path.join(ROOT, path.dirname(w.entry), 'words.js'))).map(w => w.id).concat('common', '_template', 'app', 'cards', 'board');
  const r = W.check();
  eq(r.tables.map(t => t.id).sort(), want.sort(), 'tables');
  eq(r.problems, [], 'problems');
  yes(r.rows > 0 && W.summary(r) === `Words: ${want.length} tables, ${r.rows} rows. No problems.`, W.summary(r));
});
test('node tools/words.js exits 0 and ends “No problems.”', () => {
  const p = child.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'words.js')], { encoding: 'utf8', timeout: 30e3 });
  yes(p.status === 0 && /No problems\.\s*$/.test(p.stdout), `exit ${p.status}: ${(p.stdout + p.stderr).trim().split('\n').slice(-3).join(' | ')}`);
});

// ---- 2. Each rule bites once, on a broken copy of the fixture in memory, with its file and line.
test('the fixture alone has no problems', () => {
  need();
  const r = W.check({ files: fixture() });
  eq([r.tables.map(t => t.id), r.problems], [['common', 'fixture'], []], 'tables and problems');
});
const lineOf = (text, s, from = 0) => { const i = text.indexOf(s, from); if (i < 0) throw new Error(`not found: ${s}`); return text.slice(0, i).split('\n').length; };
const swap = (text, a, b) => { if (!text.includes(a)) throw new Error(`not found: ${a}`); return text.replace(a, b); };
const SHAPE = `${FIX}: a words file holds one Board21.words(…) call and comments. Nothing else.`;
// [name, file, change(text), expected problem(text after the change)]
const BITES = [
  ['a stray straight quote', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar l'un minuto',"), t => `${FIX} line ${lineOf(t, "Restar l'un")}: a ' ends the text early. Type ’ instead.`],
  ['a straight quote at a word’s end', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar los' minutos',"), t => `${FIX} line ${lineOf(t, "los'")}: a ' ends the text early. Type ’ instead.`],
  ['a line that can’t be read', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar un minuto',,"), t => `${FIX} line ${lineOf(t, ',,')}: this line can’t be read. Check its quotes, commas, and braces.`],
  ['a quote that never closes', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar un minuto,"), t => `${FIX} line ${lineOf(t, "'Restar un minuto,")}: this line can’t be read. Check its quotes, commas, and braces.`],
  ['two calls', FIX, t => t + 'Board21.words({});\n', () => SHAPE],
  ['code in a words file', FIX, t => 'var x = 1;\n' + t, () => SHAPE],
  ['a section that isn’t one', FIX, t => swap(t, '  window: {', '  windows: {'), t => `${FIX} line ${lineOf(t, 'windows:')}: “windows” isn’t a section. Use window, board, or dynamic.`],
  ['a field a row doesn’t take', FIX, t => swap(t, 'max: 6,', 'mx: 6,'), t => `${FIX} line ${lineOf(t, "'chip.min'")}: chip.min has “mx”. A row takes note, max, fill, to, and its languages.`],
  ['a missing language', FIX, t => swap(t, "      ru: '{n} мин',\n", ''), t => `${FIX} line ${lineOf(t, "'chip.min'")}: chip.min has no Russian.`],
  ['an empty language', FIX, t => swap(t, "es: '{n} min',", "es: '',"), t => `${FIX} line ${lineOf(t, "es: '',")}: chip.min’s Spanish is empty.`],
  ['a board row with no Russian', FIX, t => swap(t, "      ru: 'Готово!',\n", ''), t => `${FIX} line ${lineOf(t, "'title.done'")}: title.done has no Russian.`],
  ['a board row without braces', FIX, t => swap(t, "'sound.chime': {\n      en: 'Chime',\n      es: 'Campanita',\n      ru: 'Звон',\n      uk: 'Дзвін' }", "'sound.chime': 'Chime'"), t => `${FIX} line ${lineOf(t, "'sound.chime'")}: sound.chime needs braces: { en: …, es: …, ru: …, uk: … }.`],
  ['a window row without braces', FIX, t => swap(t, '    minus: {', "    'chip.more': 'More',\n    minus: {"), t => `${FIX} line ${lineOf(t, "'chip.more'")}: chip.more needs braces: { en: …, es: …, ru: …, uk: … }.`],
  ['plural forms missing', FIX, t => swap(t, "ru: { one: '{n} минута', few: '{n} минуты', ", "ru: { one: '{n} минута', "), t => `${FIX} line ${lineOf(t, "ru: { one: '{n} минута'")}: chip.label in Russian needs one, few, many, and other.`],
  ['a plural form too many', FIX, t => swap(t, "en: { one: '{n} minute', other", "en: { one: '{n} minute', few: '{n} minutes', other"), t => `${FIX} line ${lineOf(t, "few: '{n} minutes'")}: chip.label in English has few. English uses one and other.`],
  ['mismatched placeholders', FIX, t => swap(t, "es: '{n} min',", "es: '{x} min',"), t => `${FIX} line ${lineOf(t, "'{x} min'")}: chip.min in Spanish has {x}. English has {n}. Use the same ones.`],
  ['max broken with fill', FIX, t => swap(t, "ru: '{n} мин',", "ru: '{n} мину',"), t => `${FIX} line ${lineOf(t, "'{n} мину'")}: chip.min in Russian is 7 characters with {n} as 15. The most is 6.`],
  ['a bad key', FIX, t => swap(t, "'chip.min': {", "'chip_min': {"), t => `${FIX} line ${lineOf(t, "'chip_min'")}: “chip_min” isn’t a key. Use words joined by dots, such as chip.min.`],
  ['a common word in a widget', FIX, t => swap(t, '    minus: {', "    'b21.start': { en: 'Start', es: 'Iniciar', ru: 'Старт', uk: 'Старт' },\n    minus: {"), t => `${FIX} line ${lineOf(t, "'b21.start'")}: b21.start is a common word. Use it without a row.`],
  ['a key in both sections', FIX, t => swap(t, '    minus: {', "    warn: { en: 'Warning', es: 'Aviso', ru: 'Внимание', uk: 'Увага' },\n    minus: {"), t => `${FIX} line ${lineOf(t, '    warn: {', t.indexOf('  board: {'))}: warn is in window and board. Keep it in one.`],
  ['a key twice in one section', FIX, t => swap(t, '    minus: {', "    minus: { en: 'Take one away', es: 'Quitar uno', ru: 'Убрать один', uk: 'Прибрати один' },\n    minus: {"), t => `${FIX} line ${lineOf(t, '    minus: {', t.indexOf('Прибрати один'))}: minus is in window twice. Keep one.`],
  ['dynamic without a dot', FIX, t => swap(t, "dynamic: ['sound.']", "dynamic: ['sound']"), t => `${FIX} line ${lineOf(t, 'dynamic:')}: dynamic “sound” needs a dot at the end.`],
  ['dynamic that covers no row', FIX, t => swap(t, "dynamic: ['sound.']", "dynamic: ['sound.', 'snd.']"), t => `${FIX} line ${lineOf(t, 'dynamic:')}: dynamic “snd.” covers no row.`],
  ['a row that isn’t used', FIX, t => swap(t, '    minus: {', "    'chip.extra': { en: 'More', es: 'Más', ru: 'Ещё', uk: 'Ще' },\n    minus: {"), t => `${FIX} line ${lineOf(t, "'chip.extra'")}: chip.extra isn’t used. Remove it, or add its prefix to dynamic.`],
  ['a Russian letter in Ukrainian', FIX, t => swap(t, "uk: '{n} хв' }", "uk: '{n} хы' }"), t => `${FIX} line ${lineOf(t, "'{n} хы'")}: chip.min in Ukrainian has ы, a Russian letter.`],
  ['a Ukrainian letter in Russian', FIX, t => swap(t, "ru: '{n} мин',", "ru: '{n} мін',"), t => `${FIX} line ${lineOf(t, "'{n} мін'")}: chip.min in Russian has і, a Ukrainian letter.`],
  ['Cyrillic in Spanish', FIX, t => swap(t, "es: '{n} min',", "es: '{n} мин',"), t => `${FIX} line ${lineOf(t, "es: '{n} мин'")}: chip.min in Spanish has Cyrillic letters.`],
  ['a never word in Spanish', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar, tontito',"), t => `${FIX} line ${lineOf(t, 'tontito')}: minus in Spanish has “tontito”. Never use it.`],
  ['a never word in Spanish, capitalized', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Atontada',"), t => `${FIX} line ${lineOf(t, 'Atontada')}: minus in Spanish has “Atontada”. Never use it.`],
  ['excitado in Spanish', FIX, t => swap(t, "es: 'Restar un minuto',", "es: 'Restar, excitadas',"), t => `${FIX} line ${lineOf(t, 'excitadas')}: minus in Spanish has “excitadas”. Never use it.`],
  ['a never word in Russian', FIX, t => swap(t, "ru: 'Убавить минуту',", "ru: 'Возбуждение',"), t => `${FIX} line ${lineOf(t, 'Возбуждение')}: minus in Russian has “Возбуждение”. Never use it.`],
  ['a never word in Ukrainian', FIX, t => swap(t, "uk: 'Відняти хвилину'", "uk: 'Відняти, збуджений'"), t => `${FIX} line ${lineOf(t, 'збуджений')}: minus in Ukrainian has “збуджений”. Never use it.`],
  ['ʼ in Ukrainian', FIX, t => swap(t, "uk: 'Відняти хвилину'", "uk: 'Відняти пʼять хвилин'"), t => `${FIX} line ${lineOf(t, 'пʼять')}: minus in Ukrainian has ʼ. Type ’ instead.`],
  ['a straight apostrophe in Ukrainian', FIX, t => swap(t, "uk: 'Відняти хвилину'", "uk: 'Відняти п\\'ять хвилин'"), t => `${FIX} line ${lineOf(t, "п\\'ять")}: minus in Ukrainian has '. Type ’ instead.`],
  ['a missing Oxford comma in English', FIX, t => swap(t, "en: 'Subtract one minute',", "en: 'Subtract one, two and three minutes',"), t => `${FIX} line ${lineOf(t, 'two and three')}: minus in English needs a comma before “and”.`],
  ['a missing Oxford comma in a note', FIX, t => swap(t, '5m, and 10m', '5m and 10m'), t => `${FIX} line ${lineOf(t, "'chip.min'")}: chip.min’s note needs a comma before “and”.`],
  ['a missing Oxford comma after a phrase', FIX, t => swap(t, "en: 'Subtract one minute',", "en: 'Subtract one, two or more, and three or four, five and six',"), t => `${FIX} line ${lineOf(t, 'five and six')}: minus in English needs a comma before “and”.`],
  ['a missing Oxford comma between items that start the same', FIX, t => swap(t, "en: 'Subtract one minute',", "en: 'Subtract one as it runs, when it stops and when it rings',"), t => `${FIX} line ${lineOf(t, 'when it stops')}: minus in English needs a comma before “and”.`],
  ['noList on a widget’s row', FIX, t => swap(t, "'chip.min': { note: 'Preset buttons 1m, 5m, and 10m. The m means minutes.', max: 6,", "'chip.min': { note: 'Preset buttons 1m, 5m, and 10m. The m means minutes.', max: 6, noList: true,"), t => `${FIX} line ${lineOf(t, "'chip.min'")}: chip.min has “noList”. A row takes note, max, fill, to, and its languages.`],
  ['a file not laid out', FIX, t => swap(t, "      en: '{n}m',", "      en:  '{n}m',"), () => `${FIX} isn’t laid out. Run node tools/words.js --format.`],
  ['the common words not laid out', SDK, t => { const a = t.indexOf('// #region Common words'), i = t.indexOf(' en: ', a); return t.slice(0, i) + ' en:   ' + t.slice(i + 5); }, () => `${SDK}’s Common words aren’t laid out. Run node tools/words.js --format.`],
  ['a key with no row', FIX_PAGE, t => swap(t, "'b21.pause'", "'b21.paus'"), t => `${FIX_PAGE} line ${lineOf(t, "'b21.paus'")}: no row for b21.paus.`],
  ['a key with no row, named like an object’s own member', FIX_PAGE, t => swap(t, "Board21.ui('warn')", "Board21.ui('warn'), Board21.t('constructor')"), t => `${FIX_PAGE} line ${lineOf(t, "'constructor'")}: no row for constructor.`],
  ['t() on a board row', FIX_PAGE, t => swap(t, "Board21.ui('title.done')", "Board21.t('title.done')"), t => `${FIX_PAGE} line ${lineOf(t, "Board21.t('title.done')")}: title.done is a board row. Show it with Board21.ui().`],
  ['static English with no data-t', FIX_PAGE, t => swap(t, '<div id="chips"></div>', '<div id="chips"></div>\n  <p>Ready</p>'), t => `${FIX_PAGE} line ${lineOf(t, '<p>Ready')}: “Ready” isn’t in the words table. Add data-t with its key.`],
  ['a static label with no data-t-aria-label', FIX_PAGE, t => swap(t, ' data-t-aria-label="minus"', ''), t => `${FIX_PAGE} line ${lineOf(t, 'id="minus"')}: “Subtract one minute” isn’t in the words table. Add data-t-aria-label with its key.`],
  ['English beside data-t that differs from its row', FIX_PAGE, t => swap(t, 'aria-label="Subtract one minute"', 'aria-label="Subtract a minute"'), t => `${FIX_PAGE} line ${lineOf(t, 'Subtract a minute')}: “Subtract a minute” doesn’t match minus in English, “Subtract one minute”.`],
  ['a bare toLocaleString(', FIX_PAGE, t => swap(t, '  const PRESETS', '  const BIG = (1234).toLocaleString();\n  const PRESETS'), t => `${FIX_PAGE} line ${lineOf(t, 'toLocaleString(')}: toLocaleString( needs 'en-US'. Numbers always use English rules.`],
  ['a bare toLocaleDateString(', FIX_PAGE, t => swap(t, '  const PRESETS', '  const DAY1 = new Date().toLocaleDateString();\n  const PRESETS'), t => `${FIX_PAGE} line ${lineOf(t, 'toLocaleDateString(')}: toLocaleDateString( needs Board21.locale, or use Board21.format.date.`]
];
for (const [name, file, change, want] of BITES) {
  test(`each rule bites: ${name}`, () => {
    need();
    const after = change(file === SDK ? read(SDK) : FIXTURE[file]), expect = want(after);
    const r = W.check({ files: fixture({ [file]: after }) });
    yes(r.problems.includes(expect), `want “${expect}” in:\n${r.problems.join('\n') || '(no problems)'}`);
  });
}
// Never words match a word's start, in their own language only.
test('never words: only at a word’s start, in their own language', () => {
  need();
  const t = swap(swap(FIXTURE[FIX], "en: 'Subtract one minute',", "en: 'Subtract tonto excitado',"), "es: 'Restar un minuto',", "es: 'Restar un montón',");
  const r = W.check({ files: fixture({ [FIX]: t }) });
  const hit = r.problems.filter(p => /Never use it/.test(p));
  yes(!hit.length, hit.join('\n'));
});
// The apps' words (sdk/app-words.js) are a table too: a board row there takes all four languages, as a widget's does.
test('the apps’ words: a board row with no Spanish is turned away, with its file and line', () => {
  need();
  const file = 'sdk/app-words.js', text = read(file), at = text.indexOf("en: 'Window menu',"), es = text.indexOf('\n      es: ', at);
  yes(at > 0 && es > at, `${file} has its menu row, in Spanish`);
  const broken = text.slice(0, es) + text.slice(text.indexOf('\n', es + 1));
  const r = W.check({ files: { [file]: broken } });
  const want = `${file} line ${lineOf(broken, "menu: { note: 'Tooltip")}: menu has no Spanish.`;
  yes(r.problems.includes(want), `want “${want}” in:\n${r.problems.join('\n') || '(no problems)'}`);
});
// The picture cards (widgets/cards.js) are a table too, checked once for every widget that loads them.
test('the picture cards: a card with no Ukrainian is turned away, with its file and line', () => {
  need();
  const file = 'widgets/cards.js', text = read(file), at = text.indexOf("key: 'math'"), uk = text.indexOf("uk: 'Математика'", at), ru = text.lastIndexOf("',", uk);
  yes(at > 0 && uk > at, `${file} has Math, in Ukrainian`);
  const broken = text.slice(0, ru) + "' }" + text.slice(text.indexOf(' }', uk) + 2);
  const r = W.check({ files: { [file]: broken } });
  const want = `${file} line ${lineOf(broken, "key: 'math'")}: card.math has no Ukrainian.`;
  yes(r.problems.includes(want), `want “${want}” in:\n${r.problems.join('\n') || '(no problems)'}`);
});
// The languages a widget lists (its registry entry, or the starter's manifest) and its table go together.
const REG = FIXTURE['widgets/registry.js'] || '';
const TEMPLATE = 'widgets/_template/index.html';
const TEMPLATE_HTML = (manifest, row) => `<!DOCTYPE html>
<html lang="en">
<head>
<script src="../../sdk/board21.js"></script>
<script type="application/json" id="board21-widget">
  ${manifest}
</script>
<script>
Board21.words({
  window: {
    ${row}
  }
});
</script>
<title>My Widget</title>
</head>
<body>
  <button id="add" data-t="add">Add one</button>
</body>
</html>
`;
const ADD_ROW = "add: { note: 'The main button.', en: 'Add one', es: 'Sumar uno', ru: 'Прибавить один', uk: 'Додати один' }";
const LANGS4 = '"languages": ["en", "es", "ru", "uk"]';
const LANG_BITES = [
  ['a table and no languages', { 'widgets/registry.js': swapSafe(REG, ", languages: ['en', 'es', 'ru', 'uk']", '') }, 'widgets/registry.js: fixture has a words table but no languages. Add languages: [\'en\', \'es\', \'ru\', \'uk\'].'],
  ['languages and no table', { 'widgets/registry.js': swapSafe(REG, '}];', "}, { id: 'plain', name: 'Plain', entry: 'widgets/plain/index.html', languages: ['en', 'es', 'ru', 'uk'] }];"), 'widgets/plain/index.html': '<!doctype html><title>Plain</title>' }, 'widgets/registry.js: plain lists languages but has no words table.'],
  ['languages that aren’t the four', { 'widgets/registry.js': swapSafe(REG, "languages: ['en', 'es', 'ru', 'uk']", "languages: ['es', 'en']") }, 'widgets/registry.js: fixture’s languages must be [\'en\', \'es\', \'ru\', \'uk\'].'],
  ['the starter’s manifest with no languages', { [TEMPLATE]: TEMPLATE_HTML('{"id": "my-widget", "name": "My Widget", "version": "1.0.0"}', ADD_ROW) }, `${TEMPLATE}: the manifest has no languages. Add ${LANGS4}.`]
];
function swapSafe(text, a, b) { return text.includes(a) ? text.replace(a, b) : text + `\n// (not found: ${a})`; }
for (const [name, files, want] of LANG_BITES) {
  test(`each rule bites: ${name}`, () => {
    need();
    const r = W.check({ files: fixture(files) });
    yes(r.problems.includes(want), `want “${want}” in:\n${r.problems.join('\n') || '(no problems)'}`);
  });
}
test('the starter is checked as a widget is: its table, by its file and line', () => {
  need();
  const ok1 = TEMPLATE_HTML(`{"id": "my-widget", "name": "My Widget", "version": "1.0.0", ${LANGS4}}`, ADD_ROW);
  let r = W.check({ files: fixture({ [TEMPLATE]: ok1 }) });
  eq([r.tables.map(t => t.id), r.problems], [['common', 'fixture', '_template'], []], 'a good starter: its table, and no problems');
  const bad = swap(ok1, " ru: 'Прибавить один',", '');
  r = W.check({ files: fixture({ [TEMPLATE]: bad }) });
  eq(r.problems, [`${TEMPLATE} line ${lineOf(bad, 'add: {')}: add has no Russian.`], 'a row with no Russian');
});
// Every widget lists all four languages and has a words table (CLAUDE.md: a new widget ships all four). NOT_YET would
// hold one still to come; it is empty.
const NOT_YET = [];
test('every widget lists all four languages and has a words table, but those still to come (NOT_YET), which list none', () => {
  need();
  const box = { self: {} };
  vm.runInNewContext(read('widgets/registry.js'), box);
  const tables = new Set(W.check().tables.map(t => t.id)), bad = [];
  for (const w of box.self.BOARD21_WIDGETS.filter(x => !x.external && x.id !== 'sdk-playground')) {
    const langs = JSON.stringify(Array.from(w.languages || []));
    if (NOT_YET.includes(w.id)) { if (w.languages) bad.push(`${w.id} lists ${langs}, and is in NOT_YET`); }
    else if (langs !== JSON.stringify(['en', 'es', 'ru', 'uk']) || !tables.has(w.id)) bad.push(`${w.id}: ${langs}, ${tables.has(w.id) ? 'a table' : 'no table'}`);
  }
  eq(bad, [], 'widgets');
});
test('each problem reads right: a row named like an object’s own member, and English that ends a sentence', () => {
  need();
  const t = swap(FIXTURE[FIX], '    minus: {', "    constructor: {\n      en: 'Build',\n      es: 'Construir',\n      ru: 'Строить',\n      uk: 'Будувати' },\n    minus: {");
  let r = W.check({ files: fixture({ [FIX]: t }) });
  eq(r.problems, [`${FIX} line ${lineOf(t, 'constructor:')}: constructor isn’t used. Remove it, or add its prefix to dynamic.`], 'a row named constructor');
  r = W.check({ files: fixture({ [FIX]: swap(FIXTURE[FIX], "en: 'Subtract one minute',", "en: 'Take one away.',") }) });
  eq(r.problems.filter(p => /doesn’t match/.test(p)), [`${FIX_PAGE} line ${lineOf(FIX_HTML, 'id="minus"')}: “Subtract one minute” doesn’t match minus in English, “Take one away.”`], 'no period after a quote that ends a sentence');
});
test('a broken table is counted in the summary', () => {
  need();
  const r = W.check({ files: fixture({ [FIX]: swap(FIXTURE[FIX], "es: '{n} min',", "es: '',") }) });
  const rows = Object.keys(Words.COMMON_WORDS.window).length + Object.keys(fixTable().window).length + Object.keys(fixTable().board).length;
  eq(W.summary(r), `Words: 2 tables, ${rows} rows. 1 problem.`, 'summary');
});
test('a words file never runs: code that reaches for Node’s process is turned away untouched', () => {
  need();
  for (const code of ["Board21.words.constructor('return process')().__b21Ran = 1;\n", "this.constructor.constructor('return process')().__b21Ran = 2;\n"]) {
    delete process.__b21Ran;
    const r = W.check({ files: fixture({ [FIX]: code + FIXTURE[FIX] }) });
    let thrown = '';
    try { W.layout(FIX, code + FIXTURE[FIX], { files: fixture() }); } catch (e) { thrown = e.message; }
    yes(process.__b21Ran === undefined, `it ran: ${code.trim()}`);
    yes(r.problems.includes(SHAPE) && thrown === SHAPE, `${code.trim()}: ${r.problems.join(' | ')} | ${thrown}`);
  }
});
test('the SDK’s Words region missing: one message', () => {
  need();
  const r = W.check({ files: { [SDK]: read(SDK).replace(/#(end)?region Words\n/g, '#$1region Wordz\n') } });
  eq(r.problems, [`${SDK}: the Words region can’t be read. Its // #region Words markers are missing.`], 'problems');
});
test('node tools/words.js --format with a file that isn’t there', () => {
  const p = child.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'words.js'), '--format', 'widgets/nope/words.js'], { cwd: ROOT, encoding: 'utf8', timeout: 30e3 });
  yes(p.status === 1 && p.stdout === 'widgets/nope/words.js isn’t there.\n', `exit ${p.status}: ${p.stdout}${p.stderr}`);
});

// ---- The board's own words: board-words.js, with board.js, index.html, and sw.js, in memory, and no widgets.
const BW = 'board-words.js';
const BOARD_TABLE = `// Fixture: the board's own words.
self.BOARD21_WORDS = {
  board: {
    // ---- The Widget Picker.
    'picker.title': { note: 'Heading over the Widget Picker.',
      en: 'Widgets',
      es: 'Widgets',
      ru: 'Виджеты',
      uk: 'Віджети' },
    'picker.count': { note: 'How many widgets the board has.',
      en: { one: '{n} widget', other: '{n} widgets' },
      es: { one: '{n} widget', other: '{n} widgets' },
      ru: { one: '{n} виджет', few: '{n} виджета', many: '{n} виджетов', other: '{n} виджета' },
      uk: { one: '{n} віджет', few: '{n} віджети', many: '{n} віджетів', other: '{n} віджета' } },
    'picker.help': {
      en: 'Tap a widget to add it. <b>Hold</b> to pin it.',
      es: 'Toca un widget para agregarlo. <b>Mantén presionado</b> para fijarlo.',
      ru: 'Нажмите на виджет, чтобы добавить его. <b>Удерживайте</b>, чтобы закрепить.',
      uk: 'Торкніться віджета, щоб додати його. <b>Утримуйте</b>, щоб закріпити.' },
    'picker.lock': {
      en: 'Lock',
      es: 'Bloquear',
      ru: 'Заблокировать',
      uk: 'Заблокувати' },

    // ---- The empty board.
    'desk.tap': {
      en: 'Tap {icon} in either bottom corner to open a widget.',
      es: 'Toca {icon} en cualquier esquina de abajo para abrir un widget.',
      ru: 'Нажмите {icon} в любом нижнем углу, чтобы открыть виджет.',
      uk: 'Торкніться {icon} у будь-якому нижньому куті, щоб відкрити віджет.' },
    'desk.rescue': {
      en: 'Windows gone? {go}',
      es: '¿No ves las ventanas? {go}',
      ru: 'Окна пропали? {go}',
      uk: 'Вікна зникли? {go}' },
    'desk.rescueGo': {
      en: 'Go back to an earlier version',
      es: 'Volver a una versión anterior',
      ru: 'Вернуться к прежней версии',
      uk: 'Повернутися до попередньої версії' },
    'look.dark': {
      en: 'Dark',
      es: 'Oscuro',
      ru: 'Тёмный',
      uk: 'Темний' },
    'look.light': {
      en: 'Light',
      es: 'Claro',
      ru: 'Светлый',
      uk: 'Світлий' },

    // ---- Messages.
    'startup.fail': { note: 'Shown when the board can’t start.',
      en: 'Something went wrong.',
      es: 'Algo salió mal.',
      ru: 'Что-то пошло не так.',
      uk: 'Щось пішло не так.' },
    'toast.saved': {
      en: 'Saved {name}.',
      es: 'Se guardó {name}.',
      ru: 'Сохранено: {name}.',
      uk: 'Збережено: {name}.' },
    'offline.notYet': {
      en: 'Not available offline yet',
      es: 'Aún no funciona sin conexión',
      ru: 'Пока не работает офлайн',
      uk: 'Поки не працює офлайн' }
  },
  dynamic: ['look.']
};
self.BOARD21_WORDS_BUILD = '0123abcd';
`;
const BOARD_JS = `(() => {
  // ui('picker.gone') in a comment names nothing.
  const t = n => n;   // (a t( that isn't a word: board.js has its own scan)
  t('done');
  const title = ui('picker.title');
  const count = n => ui('picker.count', { n });
  const help = ui.html('picker.help');
  const mode = dark => ui('look.' + (dark ? 'dark' : 'light'));
  const fail = () => ui.boot('startup.fail', 'Something went wrong.');
  if (ui.has('toast.saved')) t(ui('toast.saved', { name: 'Board 1' }));
})();
`;
const BOARD_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>21Board</title>
</head>
<body>
  <div id="boot-note" data-t-none>Starting 21Board…</div>
  <noscript data-t-none>Turn on JavaScript to use 21Board.</noscript>
  <h2 translate="no" data-t="picker.title">Widgets</h2>
  <button id="lock" aria-label="Lock" data-t-aria-label="picker.lock" data-t="picker.lock">Lock</button>
  <div class="small" data-t="desk.tap">Tap <svg data-t-part="icon" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg> in either bottom corner to open a widget.</div>
  <div class="rescue" data-t="desk.rescue" hidden>Windows gone? <button data-t-part="go" data-t="desk.rescueGo">Go back to an earlier version</button></div>
  <script src="board-words.js"></script>
  <script src="board.js"></script>
</body>
</html>
`;
const BOARD_SW = `const offline = () => '<p>' + /* words: offline.notYet */ 'Not available offline yet' + '</p>';
`;
// The words still written in that board.js (the ratchet): one, a board's name.
const LEFT = 'tools/words-left.json';
const BOARD_LEFT = `{
  "note": "Words still written in board.js, each with the code just before it. Give each a row in board-words.js, then run node tools/words.js --left --write. The list only shrinks.",
  "left": [
    { "text": "Board 1", "before": "…t(ui('toast.saved', { name: '" }
  ]
}
`;
const boardFixture = (changes = {}) => Object.assign({
  'widgets/registry.js': 'self.BOARD21_WIDGETS = [];\n', 'widgets/_template/index.html': null, 'sdk/app-words.js': null, 'widgets/cards.js': null,
  [BW]: BOARD_TABLE, 'board.js': BOARD_JS, 'index.html': BOARD_HTML, 'sw.js': BOARD_SW, [LEFT]: BOARD_LEFT
}, changes);
const BOARD_FILES = { [BW]: BOARD_TABLE, 'board.js': BOARD_JS, 'index.html': BOARD_HTML, 'sw.js': BOARD_SW, [LEFT]: BOARD_LEFT };
test('the board fixture alone has no problems', () => {
  need();
  const r = W.check({ files: boardFixture() });
  eq([r.tables.map(t => t.id), r.problems], [['common', 'board'], []], 'tables and problems');
});
// The apps' words with one row's note naming a board row (sdk/app-words.js, the real one).
const twin = key => { const text = read('sdk/app-words.js'); return swap(text, "The board\\'s windows say the same.", `Same as the board’s ${key}.`); };
const BOARD_BITES = [
  ['ui() with no row', 'board.js', t => swap(t, "ui('picker.title')", "ui('picker.nope')"), t => `board.js line ${lineOf(t, 'picker.nope')}: no row for picker.nope.`],
  ['a row nobody uses', BW, t => swap(t, "      uk: 'Заблокувати' },\n", "      uk: 'Заблокувати' },\n    'picker.extra': {\n      en: 'More',\n      es: 'Más',\n      ru: 'Ещё',\n      uk: 'Ще' },\n"), t => `${BW} line ${lineOf(t, "'picker.extra'")}: picker.extra isn’t used. Remove it, or add its prefix to dynamic.`],
  ['a window section', BW, t => swap(t, '  board: {\n', "  window: {\n    'picker.more': { en: 'More' }\n  },\n  board: {\n"), t => `${BW} line ${lineOf(t, 'window:')}: the board’s own words are board rows. Put them in board, not window.`],
  ['a row with no Spanish', BW, t => swap(t, "      es: 'Bloquear',\n", ''), t => `${BW} line ${lineOf(t, "'picker.lock'")}: picker.lock has no Spanish.`],
  ['a key with an unknown area', BW, t => swap(t, "'toast.saved':", "'note.saved':"), t => `${BW} line ${lineOf(t, "'note.saved'")}: note.saved needs one of the board’s areas first, such as common or picker. BOARD_AREAS in tools/words.js lists them.`],
  ['a plural row with no other', BW, t => swap(t, "en: { one: '{n} widget', other: '{n} widgets' }", "en: { one: '{n} widget' }"), t => `${BW} line ${lineOf(t, "en: { one: '{n} widget' }")}: picker.count in English needs one and other.`],
  ['a board table not laid out', BW, t => swap(t, "'look.dark': {\n      en: 'Dark',", "'look.dark': {en: 'Dark',"), () => `${BW} isn’t laid out. Run node tools/words.js --format.`],
  ['an HTML row shown with ui()', 'board.js', t => swap(t, "ui.html('picker.help')", "ui('picker.help')"), t => `board.js line ${lineOf(t, "ui('picker.help')")}: picker.help holds HTML. Show it with ui.html().`],
  ['ui.boot whose English doesn’t match', 'board.js', t => swap(t, "'Something went wrong.'", "'Something broke.'"), t => `board.js line ${lineOf(t, 'Something broke.')}: “Something broke.” doesn’t match startup.fail in English, “Something went wrong.”`],
  ['ui.boot whose English isn’t in quotes', 'board.js', t => swap(t, "'Something went wrong.')", 'msg)'), t => `board.js line ${lineOf(t, 'ui.boot(')}: ui.boot('startup.fail', …) needs its English in quotes.`],
  ['index.html text with no data-t', 'index.html', t => swap(t, '  <script src="board-words.js">', '  <p>Ready</p>\n  <script src="board-words.js">'), t => `index.html line ${lineOf(t, '<p>Ready')}: “Ready” isn’t in the words table. Add data-t with its key.`],
  ['index.html label with no data-t-aria-label', 'index.html', t => swap(t, ' data-t-aria-label="picker.lock"', ''), t => `index.html line ${lineOf(t, 'id="lock"')}: “Lock” isn’t in the words table. Add data-t-aria-label with its key.`],
  ['a data-t whose English doesn’t match', 'index.html', t => swap(t, '>Lock</button>', '>Lock it</button>'), t => `index.html line ${lineOf(t, 'Lock it')}: “Lock it” doesn’t match picker.lock in English, “Lock”.`],
  ['translate="no" text is still checked', 'index.html', t => swap(t, '>Widgets</h2>', '>Widget list</h2>'), t => `index.html line ${lineOf(t, 'Widget list')}: “Widget list” doesn’t match picker.title in English, “Widgets”.`],
  ['parts: the text around them doesn’t match', 'index.html', t => swap(t, '</svg> in either bottom corner', '</svg> in a bottom corner'), t => `index.html line ${lineOf(t, 'in a bottom corner')}: “Tap in a bottom corner to open a widget.” doesn’t match desk.tap in English, “Tap {icon} in either bottom corner to open a widget.”`],
  ['a data-t-part whose row has no {part}', BW, t => swap(t, "'Windows gone? {go}'", "'Windows gone?'"), () => `index.html line ${lineOf(BOARD_HTML, 'data-t-part="go"')}: desk.rescue has no {go}. Add it where the part goes.`],
  ['a data-t-part with no data-t on its parent', 'index.html', t => swap(t, ' data-t="desk.tap"', ''), t => `index.html line ${lineOf(t, 'data-t-part="icon"')}: data-t-part="icon" needs data-t on its parent.`],
  ['an sw.js copy that doesn’t match', 'sw.js', t => swap(t, "'Not available offline yet'", "'Not offline yet'"), t => `sw.js line ${lineOf(t, 'Not offline yet')}: “Not offline yet” doesn’t match offline.notYet in English, “Not available offline yet”.`],
  ['an sw.js copy with no row', 'sw.js', t => swap(t, 'offline.notYet', 'offline.gone'), t => `sw.js line ${lineOf(t, 'offline.gone')}: no row for offline.gone.`],
  ['an app row the same as a board row with no row', 'sdk/app-words.js', () => twin('picker.gone'), t => `sdk/app-words.js line ${lineOf(t, 'picker.gone')}: menu’s note names the board’s picker.gone, which has no row.`],
  ['an app row the same as a board row whose English differs', 'sdk/app-words.js', () => twin('picker.lock'), t => `sdk/app-words.js line ${lineOf(t, 'picker.lock')}: “Window menu” doesn’t match the board’s picker.lock in English, “Lock”.`],
  ['noList that isn’t true', BW, t => swap(t, "'picker.lock': {\n", "'picker.lock': { noList: 1,\n"), t => `${BW} line ${lineOf(t, 'noList: 1')}: picker.lock’s noList can only be true.`],
  ['noList on English with no list', BW, t => swap(t, "'picker.lock': {\n", "'picker.lock': { noList: true,\n"), t => `${BW} line ${lineOf(t, 'noList: true')}: picker.lock doesn’t need noList. Take it out.`],
  ['a new word in board.js', 'board.js', t => swap(t, "  t('done');\n", "  t('done');\n  toast('Copied.');\n"), t => `board.js line ${lineOf(t, 'Copied.')}: “Copied.” has no row. Add it to board-words.js and show it with ui().`],
  ['a word in a label attribute', 'board.js', t => swap(t, "  t('done');\n", "  t('done');\n  const b = n => `<span class=\"badge\" aria-label=\"${n} open\">${n}</span>`;\n"), t => `board.js line ${lineOf(t, 'aria-label')}: “{} open” has no row. Add it to board-words.js and show it with ui().`],
  ['a word the list holds that board.js no longer has', 'board.js', t => swap(t, "{ name: 'Board 1' }", '{ name }'), () => `${LEFT} lists 1 text board.js no longer has, such as “Board 1”. Run node tools/words.js --left --write.`],
  ['a list not laid out', LEFT, t => swap(t, '\n    { "text"', '\n  { "text"'), () => `${LEFT} isn’t laid out. Run node tools/words.js --left --write.`],
  ['a list of the wrong shape', LEFT, () => '{ "note": "", "left": [{ "text": "Board 1" }] }\n', () => `${LEFT}: it holds a note and left, a list of { "text", "before" }.`]
];
for (const [name, file, change, want] of BOARD_BITES) {
  test(`each board rule bites: ${name}`, () => {
    need();
    const after = change(BOARD_FILES[file] || ''), expect = want(after);
    const r = W.check({ files: boardFixture({ [file]: after }) });
    yes(r.problems.includes(expect), `want “${expect}” in:\n${r.problems.join('\n') || '(no problems)'}`);
  });
}
test('the board’s words: a file with code after its table, and --sheet board --area with one area', () => {
  need();
  const r = W.check({ files: boardFixture({ [BW]: 'self.BOARD21_WORDS = { board: {} };\nwindow.x = 1;\n' }) });
  eq(r.problems, [`${BW}: it holds one self.BOARD21_WORDS = { … };, its build line, and comments. Nothing else.`], 'code after the table');
  const keys = opts => W.sheet('board', Object.assign({ files: boardFixture() }, opts)).trim().split('\n').slice(1).map(l => l.split('\t')[0]);
  eq(keys({ area: 'desk' }), ['desk.tap', 'desk.rescue', 'desk.rescueGo'], 'the desk area only');
  eq(new Set(keys({})).size, 12, 'every row');
});
test('the Oxford comma check: a phrase after a comma, or a count, isn’t a list', () => {
  need();
  for (const en of ['Subtract one minute, such as 1:00 or 0:59.', 'Subtract one minute, here and on your other devices.', 'Subtract one minute, 2 or more times.',
    'Subtract one minute, unless it reads 0:00 or less.', 'Subtract one minute as it runs, and before it rings or stops.']) {
    const r = W.check({ files: fixture({ [FIX]: swap(FIXTURE[FIX], "note: 'Screen reader name of the −1:00 button.',", `note: '${en}',`) }) });
    eq(r.problems, [], en);
  }
});
test('the Oxford comma check: a board row whose English only looks like a list passes with noList, and only with it', () => {
  need();
  const row = english => swap(BOARD_TABLE, "      uk: 'Заблокувати' },\n", `      uk: 'Заблокувати' },\n    'quit.cantClose': {${english}\n      en: 'To leave, restart the device or ask your school’s IT.',\n      es: 'Para salir, reinicia el dispositivo o pide ayuda al equipo de IT de tu escuela.',\n      ru: 'Чтобы выйти, перезагрузите устройство или обратитесь в IT-отдел школы.',\n      uk: 'Щоб вийти, перезавантажте пристрій або зверніться до IT-відділу школи.' },\n`);
  const js = swap(BOARD_JS, "  t('done');\n", "  t('done');\n  const quit = () => ui('quit.cantClose');\n");
  let r = W.check({ files: boardFixture({ [BW]: row(''), 'board.js': js }) });
  const at = lineOf(row(''), 'To leave');
  eq(r.problems, [`${BW} line ${at}: quit.cantClose in English needs a comma before “or”.`], 'without noList');
  r = W.check({ files: boardFixture({ [BW]: row(' noList: true,'), 'board.js': js }) });
  eq(r.problems, [], 'with noList');
  // noList lets only the first through. A list after it still needs its comma.
  const both = swap(row(' noList: true,'), 'ask your school’s IT.', 'ask your school’s IT. Pick red, yellow and green.');
  r = W.check({ files: boardFixture({ [BW]: both, 'board.js': js }) });
  eq(r.problems, [`${BW} line ${lineOf(both, 'To leave')}: quit.cantClose in English needs a comma before “and”.`], 'a second list');
});
test('the ratchet: a new word fails, and --left --write takes out one that’s gone but never adds one', () => {
  need();
  // A new word: a problem by its line, and --left --write writes nothing. --grow, a merge commit's way in, adds it.
  const added = swap(BOARD_JS, "  t('done');\n", "  t('done');\n  toast('Copied.');\n");
  eq(W.check({ files: boardFixture({ 'board.js': added }) }).problems, [`board.js line ${lineOf(added, 'Copied.')}: “Copied.” has no row. Add it to board-words.js and show it with ui().`], 'a new word');
  let w = W.leftWrite({ files: boardFixture({ 'board.js': added }) });
  eq([w.refused, w.text, w.messages[w.messages.length - 1]], [true, null, `Nothing was written: ${LEFT} only shrinks. A merge commit may pass --grow.`], 'no --grow');
  w = W.leftWrite({ files: boardFixture({ 'board.js': added }), grow: true });
  eq([w.refused, w.messages], [false, [`${LEFT}: 1 added, 2 left. Name them in the merge commit:`, `  “Copied.” (board.js line ${lineOf(added, 'Copied.')})`]], '--grow');
  eq(W.check({ files: boardFixture({ 'board.js': added, [LEFT]: w.text }) }).problems, [], 'the grown list');
  // A word that's gone: a problem until --left --write takes it out. Then the list is up to date.
  const gone = swap(BOARD_JS, "{ name: 'Board 1' }", '{ name }');
  eq(W.check({ files: boardFixture({ 'board.js': gone }) }).problems.length, 1, 'the list holds a word that’s gone');
  w = W.leftWrite({ files: boardFixture({ 'board.js': gone }) });
  eq([w.refused, w.messages, JSON.parse(w.text).left], [false, [`${LEFT}: 1 gone, 0 left.`], []], '--left --write');
  eq(W.check({ files: boardFixture({ 'board.js': gone, [LEFT]: w.text }) }).problems, [], 'after --left --write');
  eq(W.leftWrite({ files: boardFixture({ 'board.js': gone, [LEFT]: w.text }) }).text, null, 'twice');
  // The list as it is, unchanged; and no list is an empty one.
  w = W.leftWrite({ files: boardFixture() });
  eq([w.text, w.messages], [null, [`${LEFT} is up to date. 1 left.`]], 'up to date');
  eq(W.check({ files: boardFixture({ [LEFT]: null }) }).problems, [`board.js line ${lineOf(BOARD_JS, 'Board 1')}: “Board 1” has no row. Add it to board-words.js and show it with ui().`], 'no list');
});
test('the ratchet: a new copy of a listed word is named by its own line, and the list changes only when words do', () => {
  need();
  // A second “Board 1”, above the one the list holds: the problem names the new one.
  const twice = swap(BOARD_JS, "  t('done');\n", "  t('done');\n  const b = { name: 'Board 1' };\n");
  eq(W.check({ files: boardFixture({ 'board.js': twice }) }).problems, [`board.js line ${lineOf(twice, "const b = { name: 'Board 1' }")}: “Board 1” has no row. Add it to board-words.js and show it with ui().`], 'the new copy');
  // The code just before a listed word changes: nothing to write.
  const beside = swap(BOARD_JS, "t(ui('toast.saved', { name: 'Board 1' }))", "say(ui('toast.saved', { name: 'Board 1' }))");
  eq(W.check({ files: boardFixture({ 'board.js': beside }) }).problems, [], 'code beside a word');
  eq(W.leftWrite({ files: boardFixture({ 'board.js': beside }) }).text, null, 'code beside a word, --left --write');
  // A word goes: the rest stay as they were listed.
  const added = swap(BOARD_JS, "  t('done');\n", "  t('done');\n  toast('Copied.');\n");
  const two = W.leftWrite({ files: boardFixture({ 'board.js': added }), grow: true }).text;
  const later = swap(swap(added, "  toast('Copied.');\n", "  if (n) toast('Copied.');\n"), "{ name: 'Board 1' }", '{ name }');
  const w = W.leftWrite({ files: boardFixture({ 'board.js': later, [LEFT]: two }) });
  eq([w.messages, JSON.parse(w.text).left], [[`${LEFT}: 1 gone, 1 left.`], [{ text: 'Copied.', before: "toast('" }]], 'one gone');
});
test('the ratchet: --left counts what’s left by board.js’s numbered sections', () => {
  need();
  const js = `(() => {\n  // ====================\n  // 1. Constants\n  // ====================\n  toast('One.');\n  // ====================\n  // 2. Widget Picker: the panel\n  // --------------------\n  toast('Two.');\n  // --------------------\n  // 2a. Its pages\n  toast('Three.');\n  // ---- (end of section 2a)\n  toast('Four.');\n})();\n`;
  const l = W.left({ files: boardFixture({ 'board.js': js, [LEFT]: null }) });
  eq([l.counts, l.added.length, l.gone], [[['1. Constants', 1], ['2. Widget Picker', 2], ['2a. Its pages', 1]], 4, []], 'by section');
});
// labs keeps the English words its Live sync and Chrome code still has outside the table, listed in
// tools/words-left.json when main was merged in (Dec 12). The list may only shrink: a new word goes in the table.
test('board.js adds no words outside the table beyond tools/words-left.json', () => {
  need();
  eq(W.left().added.map(x => `line ${x.line}: ${x.text}`), [], 'what node tools/words.js --left counts as new');
});

// ---- The ratchet's scan, tools/wordy.js: what reads as words, and what doesn't. [name, source, the texts it finds]
let wordy = null;
try { wordy = require(path.join(ROOT, 'tools', 'wordy.js')).wordy; } catch (e) { loadError = loadError || e.message; }
const WORDY = [
  ['the Not words region is skipped', `
  // #region Not words: saved names, file names, and the folder's notes
  const DATA_NAMES = { page1: 'Page 1', photo: 'Photo', copy: '{name} (copy)' };
  // #endregion
  toast('Saved.');`, ['Saved.']],
  ['the Board words lookup region is skipped', `
  // #region Board words lookup
  function ui(key, vals) { if (!WORDS[key]) throw new Error('No such word: ' + key); return 'Missing word'; }
  // #endregion
  dialog({ title: 'Delete this page?' });`, ['Delete this page?']],
  ['a region inside a skipped region keeps the skip until its own end', `
  // #region Not words
  // #region inner
  const A = 'Board history';
  // #endregion
  const B = 'Photos folder';
  // #endregion
  const D = 'Shown again';`, ['Shown again']],
  ['other regions are scanned', `
  // #region Board Sync merge
  const n = 'Both versions are kept.';
  // #endregion`, ['Both versions are kept.']],
  ['console calls are skipped, with their templates', `
  console.warn(\`21Board: the page (\${pageBuild() || 'an earlier version'}) and board.js are different builds\`);
  toast('Couldn’t save.');`, ['Couldn’t save.']],
  ['ui() and ui.boot(): tools/words.js checks their English', `
  const t = ui.boot('startup.starting', 'Starting 21Board…');
  const k = ui('window.copied');`, []],
  ['selectors, classes, events, attributes, and storage keys', `
  document.querySelector('.menu-item.on');
  el.classList.add('is open');
  el.className = 'btn small primary';
  el.addEventListener('pointer down', f);
  el.setAttribute('data-act', 'Open Sesame');
  localStorage.getItem('21board last board');`, []],
  ['compared, case, in, and keys', `
  if (e.key === 'Enter' || opts.action === 'Undo') go();
  switch (x) { case 'Same as now': break; }
  if ('BroadcastChannel' in self) start();
  const o = { 'Not a key': 1 };`, []],
  ['channel and lock names, as board.js names them', `
        this.ch = new BroadcastChannel('21Board timer ringing');
        navigator.locks.request(\`21Board timer away \${a.key}@\${e.at}\`, { ifAvailable: true }, lock => lock);`, []],
  ['toasts, dialogs, label attributes, and textContent', `
  toast('Saved', { action: 'Undo' });
  dialog({ title: 'Unpin it?', buttons: [{ label: 'Cancel', value: 'cancel' }] });
  el.setAttribute('aria-label', 'close');
  el.textContent = 'more';`, ['Saved', 'Undo', 'Unpin it?', 'Cancel', 'close', 'more']],
  ['HTML: text and label attributes only, as Settings’ Open buttons', `
          (widget ? \`<button class="icon" data-act="inst-open" data-val="\${esc(ikey)}" title="Open" aria-label="Open \${esc(name)}">\${svg('open')}</button>\` : '') +`,
  ['Open', 'Open {}']],
  ['HTML across + pieces, and a badge’s label', `
  html += '<span class="badge" aria-label="' + c + ' open" data-n="' + c + '">' + c + '</span>';
          (c ? \`<span class="badge" aria-label="\${c} open">\${c}</span>\` : '') +`, ['open', '{} open']],
  ['an SVG label in set-up’s art', `
    const art = \`<svg viewBox="0 0 300 300" aria-hidden="true">
        <text class="lb" x="150" y="294">Google Drive</text></svg>\`;`, ['Google Drive']],
  ['credits: a name and its source, but not a license id', `
    ['Emoji data', 'by emojibase-data', 'MIT'], ['Emoji names', 'by Unicode CLDR', 'Unicode License v3']];`,
  ['Emoji data', 'by emojibase-data', 'Emoji names', 'by Unicode CLDR', 'Unicode License v3']],
  ['values inside a sentence are pieces of it', `
  toast(\`Board history may still have \${n > 1 ? 'them' : 'it'}.\`);`, ['Board history may still have {}.', 'them', 'it']],
  ['ternary branches go together', `
  const when = days <= 0 ? 'today' : days === 1 ? 'yesterday' : \`\${days} days ago\`;
  const cls = on ? 'tile on' : 'tile';`, ['today', 'yesterday', '{} days ago']],
  ['code shapes', `
  const a = 'https://example.com/a b', b = 'sdk/emoji/picker.js', c = 'image/png', d = 'America/Chicago';
  const e = '(prefers-reduced-motion: reduce)', f = 'position:fixed;top:0', g = 'QuotaExceededError', h = 'ArrowDown';
  const i = 'widget-language', j = 'resourceKey', k = 'link:pinned', l = 'en-US';`, []],
  ['word shapes', `
  const a = 'Field trip', b = 'Birthday', c = 'YouTube', d = 'the background photo', f = \`\${n} minutes\`;
  const g = 'Settings > Board Sync > Set up, and pick this folder', h = 'Українська';`,
  ['Field trip', 'Birthday', 'YouTube', 'the background photo', '{} minutes', 'Settings > Board Sync > Set up, and pick this folder', 'Українська']],
  ['a value in a class list isn’t words', `
  el.className = \`win \${max ? 'max' : 'small'}\`;
  el.title = \`\${name} \${on ? 'on' : 'off'}\`;`, ['on', 'off']],
  ['an error in lowercase is for the code that catches it', `
  reject(new Error('no picker'));
  throw new Error('This isn’t a 21Board file.');
  throw new Error(\`\${name} is too big.\`);`, ['This isn’t a 21Board file.', '{} is too big.']],
  ['codes sent to another board, and key labels', `
  const got = await Chan.ask('list');
  const kc = await hkdf(Ka, salt, 'ConfirmationKeys', 32);`, []]
];
for (const [name, src, want] of WORDY) {
  test(`the ratchet’s scan: ${name}`, () => {
    if (!wordy) throw new Error(loadError || 'tools/wordy.js not loaded');
    eq(wordy(src).map(x => x.text), want, 'texts');
  });
}
test('the ratchet’s scan: each run’s line, and the code just before it', () => {
  if (!wordy) throw new Error(loadError || 'tools/wordy.js not loaded');
  const src = `toast('One');\nconst x = \`<div>\n  <b>Two</b>\n</div>\`;\nconst y = 'a' +\n  'Three words here' + 'b';\nconst long = someFunctionWithAVeryLongName(argumentOne, argumentTwo, 'Four');`;
  eq(wordy(src).map(x => [x.line, x.text, x.before]), [[1, 'One', "toast('"], [3, 'Two', '<b>'], [6, 'Three words here', "const y = 'a' + '"], [7, 'Four', "…argumentTwo, '"]], 'runs');
});

// ---- 3. Layout.
test('--format leaves every real table as it is', () => {
  need();
  const real = W.check().tables.filter(t => !t.inline).map(t => t.file);   // (an inline table, the starter's, is laid out by hand)
  yes(real.includes(SDK) && real.length > 1, real.join());
  for (const f of real) eq(W.layout(f, read(f)) === read(f), true, f);
});
test('--format lays out a scrambled copy, lists the common words the page uses, and a second run changes nothing', () => {
  need();
  const real = FIXTURE[FIX];
  const scrambled = real
    .replace("minus: { note: 'Screen reader name of the −1:00 button.',\n      en: 'Subtract one minute',", "minus: { en: 'Subtract one minute', note: 'Screen reader name of the −1:00 button.',")
    .replace("'chip.min': { note:", '"chip.min":{note:')
    .replace(/\n      (en|es|ru|uk): /g, ' $1:')
    .replace('\n\n    minus', '\n\n\n\n    minus')
    .replace(/\n\/\/ Common words used here[\s\S]*$/, '\n');
  yes(scrambled !== real && !scrambled.includes('Common words'), 'scrambled');
  const once = W.layout(FIX, scrambled, { files: fixture() });
  eq(once === real, true, 'laid out as the fixture:\n' + once);
  eq(W.layout(FIX, once, { files: fixture() }) === once, true, 'twice');
  const sdk = read(SDK), sdk2 = sdk.replace(/\n {8}(en|es|ru|uk): /g, ' $1: ');
  yes(sdk2 !== sdk && W.layout(SDK, sdk2) === sdk, 'the common words region, laid out again');
});

test('--format leaves the board’s words as they are: the real file with its build line, and the fixture’s // ---- headers', () => {
  need();
  const real = read(BW);
  yes(/^self\.BOARD21_WORDS = \{$/m.test(real) && /\nself\.BOARD21_WORDS_BUILD = '[0-9a-f]*';\n$/.test(real), 'the real file: its table, then its build line');
  eq(W.layout(BW, real) === real, true, 'the real file');
  const scrambled = BOARD_TABLE
    .replace("'picker.title': { note: 'Heading over the Widget Picker.',\n      en: 'Widgets',", "'picker.title': { en: 'Widgets', note: 'Heading over the Widget Picker.',")
    .replace("'picker.lock': {\n      en: 'Lock',", '"picker.lock":{en:\'Lock\',')
    .replace('\n\n    // ---- Messages.', '\n\n\n    // ---- Messages.');
  yes(scrambled !== BOARD_TABLE, 'scrambled');
  const once = W.layout(BW, scrambled, { files: boardFixture() });
  eq(once === BOARD_TABLE, true, 'laid out as the fixture:\n' + once);
  eq((once.match(/^ {4}\/\/ ---- .*$/gm) || []).length, 3, 'its three headers');
  eq(W.layout(BW, once, { files: boardFixture() }) === once, true, 'twice');
});

// ---- 4. The Sheet.
const tsv = text => text.trim().split('\n').map(l => l.split('\t'));
const edit = (text, key, col, value, form = '') => tsv(text).map(r => (r[0] === key && r[1] === form ? Object.assign(r.slice(), { [col]: value }) : r)).map(r => r.join('\t')).join('\n') + '\n';
const diffLines = (a, b) => a.split('\n').map((l, i) => [l, b.split('\n')[i]]).filter(([x, y]) => x !== y);
test('--sheet: the 15 columns, a plural row as four lines, and the hints', () => {
  need();
  const rows = tsv(W.sheet('fixture', { files: fixture() }));
  eq(rows[0], ['Key', 'Form', 'Hint', 'Section', 'Note', 'Max', 'English', 'Español', 'Русский', 'Українська', 'OK es', 'OK ru', 'OK uk', 'Comment', 'Hash'], 'columns');
  yes(rows.every(r => r.length === 15), 'every line has 15 cells');
  const label = rows.filter(r => r[0] === 'chip.label');
  eq(label.map(r => r[1]), ['one', 'few', 'many', 'other'], 'chip.label forms');
  eq(label.map(r => r[6]), ['{n} minute', '', '', '{n} minutes'], 'English blank for few and many');
  eq(label.map(r => r[8]), ['{n} минута', '{n} минуты', '{n} минут', '{n} минуты'], 'Russian');
  eq(label.map(r => r[2]), ['1. Russian and Ukrainian: 1, 21, 31.', '2-4, 22-24', '0, 5-20, 25-30. Spanish: 1000000.', 'Every other count. Russian and Ukrainian: 1.5.'], 'hints');
  const minus = rows.find(r => r[0] === 'minus');
  eq([minus[1], minus[2], minus[3], minus[6], minus[10], minus[13], /^[0-9a-f]{12}$/.test(minus[14])], ['', '', 'window', 'Subtract one minute', '', '', true], 'a plain row');
  eq(rows.find(r => r[0] === 'chip.min')[5], '6', 'Max');
});
test('--apply: an edit changes only its line; a word changed in both places is a conflict; English is skipped', () => {
  need();
  const files = fixture(), text = W.sheet('fixture', { files });
  let r = W.apply(edit(text, 'minus', 8, 'Отнять минуту'), { files });
  eq(diffLines(FIXTURE[FIX], r.writes[FIX] || ''), [["      ru: 'Убавить минуту',", "      ru: 'Отнять минуту',"]], 'only minus’s ru line changes');
  yes(r.messages.includes(`${FIX}: 1 change.`), r.messages.join(' | '));
  // The file's Russian changed since the Sheet was made, and a reviewer changed the Spanish: the Spanish comes in, and
  // the file's Russian stays.
  const ruLater = fixture({ [FIX]: swap(FIXTURE[FIX], "ru: 'Убавить минуту',", "ru: 'Отнять минуту',") });
  r = W.apply(edit(text, 'minus', 7, 'Quitar un minuto'), { files: ruLater });
  eq([diffLines(ruLater[FIX], r.writes[FIX] || ''), r.messages], [[["      es: 'Restar un minuto',", "      es: 'Quitar un minuto',"]], [`${FIX}: 1 change.`]], 'a word changed in one place only comes in');
  // The same word changed in both: a conflict, and nothing changes.
  r = W.apply(edit(text, 'minus', 8, 'Снять минуту.'), { files: ruLater });
  eq([Object.keys(r.writes), r.messages], [[], ['Conflict: minus changed in the file and in the Sheet. Russian: file “Отнять минуту”, Sheet “Снять минуту.” Pick one by hand.']], 'a word changed in both places');
  r = W.apply(edit(text, 'minus', 6, 'Take a minute away'), { files });
  eq([Object.keys(r.writes), r.messages], [[], ['minus: English changes come from the code, not the Sheet. Skipped.']], 'an English edit');
  r = W.apply(edit(text, 'chip.label', 9, '{n} хвилинки', 'few'), { files });
  yes((r.writes[FIX] || '').includes("uk: { one: '{n} хвилина', few: '{n} хвилинки', many: '{n} хвилин', other: '{n} хвилини' } },"), 'a plural line folds back into its row');
});
test('--sheet and --apply keep a tab or a new line in a word', () => {
  need();
  const files = fixture({ [FIX]: swap(swap(FIXTURE[FIX], "es: 'Restar un minuto',", "es: 'Restar\\tun minuto',"), "ru: 'Убавить минуту',", "ru: 'Убавить\\nминуту',") });
  const text = W.sheet('fixture', { files }), minus = tsv(text).find(r => r[0] === 'minus');
  eq([minus.length, minus[7], minus[8]], [15, 'Restar\\tun minuto', 'Убавить\\nминуту'], 'escaped in the Sheet');
  let r = W.apply(text, { files });
  eq([Object.keys(r.writes), r.messages], [[], []], 'unedited: nothing changes');
  r = W.apply(edit(text, 'minus', 9, 'Відняти\\nхвилину'), { files });
  eq(diffLines(files[FIX], r.writes[FIX] || ''), [["      uk: 'Відняти хвилину' }", "      uk: 'Відняти\\nхвилину' }"]], 'an edit with \\n comes back as a new line');
});
// The emoji picker's School words (tools/emoji-school.js) get a tab too: a School list of the tests' own, then the real one.
const SCHOOL = 'tools/emoji-school.js', SCHOOL_JSON = 'sdk/emoji/school.json';
const FIX_SCHOOL = `/*
 * Fixture: a School list of the tests' own.
 */
'use strict';
module.exports = {
  subjects: [
    ['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, читати'],
    ['➕', 'math, plus', 'matemáticas, más', 'математика, плюс', 'математика, плюс']
  ],
  supplies: [],
  routines: [],
  feelings: [
    ['😀', 'happy', 'feliz', 'радость', 'радість']
  ],
  food: [], play: [], places: [], people: [],
  // The name each picture shows: en | es | ru | uk.
  names: {
    '➕': 'Adding|Sumar|Сложение|Додавання'
  },
  extra: [
    ['🧴', 'glue', 'pegamento', 'клей', 'клей']
  ]
};
`;
test('--sheet emoji-school: a line for each picture’s class words, each name, and each extra picture', () => {
  need();
  const rows = tsv(W.sheet('emoji-school', { files: { [SCHOOL]: FIX_SCHOOL } }));
  eq(rows[0], W.COLUMNS, 'columns');
  yes(rows.every(r => r.length === 15) && rows.slice(1).every(r => /^[0-9a-f]{12}$/.test(r[14])), 'every line has 15 cells and a Hash');
  eq(rows.slice(1).map(r => r.slice(0, 14)), [
    ['words.📖', '', '', 'window', 'Subjects. Class words, split by commas. The first is its name.', '', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, читати', '', '', '', ''],
    ['words.➕', '', '', 'window', 'Subjects. Class words, split by commas.', '', 'math, plus', 'matemáticas, más', 'математика, плюс', 'математика, плюс', '', '', '', ''],
    ['names.➕', '', '', 'window', 'Subjects. The picture’s name.', '', 'Adding', 'Sumar', 'Сложение', 'Додавання', '', '', '', ''],
    ['words.😀', '', '', 'window', 'Feelings. Class words, split by commas. The first is its name.', '', 'happy', 'feliz', 'радость', 'радість', '', '', '', ''],
    ['words.🧴', '', '', 'window', 'Search only. Class words, split by commas.', '', 'glue', 'pegamento', 'клей', 'клей', '', '', '', '']
  ], 'the lines');
  // The real list: a line for each picture and each name, each key once.
  const s = require(path.join(ROOT, SCHOOL)), real = tsv(W.sheet('emoji-school')).slice(1);
  const want = ['subjects', 'supplies', 'routines', 'feelings', 'food', 'play', 'places', 'people', 'extra'].reduce((n, k) => n + s[k].length, 0) + Object.keys(s.names).length;
  eq([real.length, new Set(real.map(r => r[0])).size], [want, want], 'the real list’s lines and keys');
});
test('--apply on the School tab: an edit in one language changes only its word, and school.json follows', () => {
  need();
  const files = { [SCHOOL]: FIX_SCHOOL }, text = W.sheet('emoji-school', { files });
  let r = W.apply(text, { files });
  eq([Object.keys(r.writes), r.messages], [[], []], 'unedited: nothing changes');
  r = W.apply(edit(text, 'names.➕', 8, 'Плюс'), { files });
  eq(diffLines(FIX_SCHOOL, r.writes[SCHOOL] || ''), [["    '➕': 'Adding|Sumar|Сложение|Додавання'", "    '➕': 'Adding|Sumar|Плюс|Додавання'"]], 'a name');
  r = W.apply(edit(text, 'names.➕', 8, 'Сложение|Плюс'), { files });
  eq([Object.keys(r.writes), r.messages], [[], ['names.➕: a name can’t hold |. Skipped.']], 'a name with |');
  r = W.apply(edit(text, 'words.📖', 9, 'читання, книжка'), { files });
  eq(diffLines(FIX_SCHOOL, r.writes[SCHOOL] || ''), [["    ['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, читати'],", "    ['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, книжка'],"]], 'class words');
  eq(Object.keys(r.writes).sort(), [SCHOOL_JSON, SCHOOL], 'the files written');
  yes((r.writes[SCHOOL_JSON] || '').includes(JSON.stringify(['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, книжка'])), `${SCHOOL_JSON} has the new words`);
  eq(r.messages, [`${SCHOOL}: 1 change.`, `${SCHOOL_JSON}: rebuilt.`], 'messages');
  // A picture moved to another group keeps its key, so the Sheet's edits still come back.
  const row = "    ['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, читати'],\n";
  const moved = swap(swap(FIX_SCHOOL, row, ''), '  feelings: [\n', '  feelings: [\n' + row);
  r = W.apply(edit(text, 'words.📖', 9, 'читання, книжка'), { files: { [SCHOOL]: moved } });
  eq(diffLines(moved, r.writes[SCHOOL] || '').map(d => d[1]), ["    ['📖', 'reading, read', 'lectura, leer', 'чтение, читать', 'читання, книжка'],"], 'a picture moved to another group');
  // The real list: one Spanish edit changes that word on its line and nothing else.
  const real = read(SCHOOL), sheet = W.sheet('emoji-school'), first = tsv(sheet)[1];
  r = W.apply(edit(sheet, first[0], 7, first[7] + ', prueba'), {});
  const d = diffLines(real, r.writes[SCHOOL] || '');
  yes(d.length === 1 && d[0][1] === d[0][0].replace(`'${first[7]}'`, `'${first[7]}, prueba'`), `the real list: ${JSON.stringify(d)}`);
});
test('the School list: a picture in two groups is turned away', () => {
  need();
  const text = read(SCHOOL), row = text.split('\n').find(l => /^\s+\['/.test(l)), twice = swap(text, '  play: [\n', '  play: [\n' + row.replace(/,?$/, ',') + '\n');
  const em = /\['([^']+)'/.exec(row)[1], want = `${SCHOOL} line ${lineOf(twice, '  play: [') + 1}: ${em} is in subjects and play. Keep one.`;
  const r = W.check({ files: fixture({ [SCHOOL]: twice }) });
  yes(r.problems.includes(want), `want “${want}”, got ${JSON.stringify(r.problems)}`);
});
test('the School list holds only text in quotes', () => {
  need();
  const text = read(SCHOOL), joined = swap(text, "['🧴', 'glue, glue stick'", "['🧴', 'glue, ' + 'glue stick'");
  const want = `${SCHOOL}: it holds 'use strict'; and one module.exports = { … }; of lists and text in quotes. Nothing else.`;
  const r = W.check({ files: fixture({ [SCHOOL]: joined }) });
  yes(r.problems.includes(want), `want “${want}”, got ${JSON.stringify(r.problems)}`);
});
test('--list and --glossary name every key of a table', () => {
  need();
  const t = fixTable(), keys = Object.keys(t.window).concat(Object.keys(t.board));
  const files = fixture({ 'tools/glossary.json': JSON.stringify([{ en: 'minute / minutes', es: 'minuto; minutos', ru: 'минута; минуты; минут', uk: 'хвилина; хвилини; хвилин' }]) });
  const list = W.list('fixture', { files }), gloss = W.glossary('fixture', { files });
  for (const [what, text] of [['list', list], ['glossary', gloss]]) {
    const lost = keys.filter(k => !new RegExp(`(^|\\s)${k.replace(/\./g, '\\.')}(\\s|$)`, 'm').test(text));
    yes(keys.length > 5 && !lost.length, `${what}: missing ${lost.join(', ')}`);
  }
  yes(list.includes(`  es  ${t.window.minus.es}`) && list.includes(`one: ${t.window['chip.label'].ru.one}`), 'list shows the languages and the forms by name');
  yes(gloss.includes('glossary, minute / minutes: minuto; minutos | минута; минуты; минут | хвилина; хвилини; хвилин'), 'glossary shows the entries a row’s English uses');
});

// ---- 5. Lookup.
test('lookup: the window’s language, then English, then the key; board rows and ui() in English', () => {
  need();
  const table = { window: { a: { en: 'Apple', es: 'Manzana', ru: 'Яблоко', uk: 'Яблуко' }, b: { en: 'Bee', es: 'Abeja' } }, board: { 'menu.x': { en: 'Menu X' } } };
  const w = engine('ru', table);
  eq([w.t('a'), w.t('b'), w.t('zz'), w.t('menu.x'), w.ui('a'), w.ui('menu.x')], ['Яблоко', 'Bee', 'zz', 'Menu X', 'Apple', 'Menu X'], 'texts');
  w.t('b'); w.t('zz');
  eq(w.report(), { missing: ['zz'], fallback: ['b'] }, 'each key counted once');
  eq(w.said, [
    ['warn', '21Board: 1 row needs more languages. b: Russian and Ukrainian.'],
    ['warn', '21Board: "b" has no Russian, so it shows in English.'],
    ['error', '21Board: no words for "zz". Add it to the words table.']
  ], 'what the console says, once each');
  eq(engine('en').t('a'), 'a', 'no table at all: the key');
  const bad = engine('es');
  bad.add('nope'); bad.add({ window: { 'b21.start': { en: 'Go', es: 'Ir', ru: 'Иди', uk: 'Іди' } } });
  eq([bad.t('b21.start'), bad.said], [Words.COMMON_WORDS.window['b21.start'].es, [['error', '21Board: words() takes a table: { window, board }.'], ['warn', '21Board: "b21.start" is a common word. Use it without a row.']]], 'not a table, and a widget row for a common word');
  const two = engine('en', { window: { 'chip.min': { en: 'a', es: 'b', uk: 'c' }, plus: { en: 'a', ru: 'b' }, z: { en: 'a' } } });
  eq(two.said[0], ['warn', '21Board: 3 rows need more languages. chip.min: Russian. plus: Spanish and Ukrainian. z: Spanish, Russian, and Ukrainian.'], 'rows missing languages, in one warning');
});

// ---- 6. Plurals.
test('plurals: chip.label at 0, 1, 2, 5, 11, 21, 22, 25, and 1.5 in each language', () => {
  need();
  const table = fixTable(), N = [0, 1, 2, 5, 11, 21, 22, 25, 1.5];
  const WANT = {
    en: ['0 minutes', '1 minute', '2 minutes', '5 minutes', '11 minutes', '21 minutes', '22 minutes', '25 minutes', '1.5 minutes'],
    es: ['0 minutos', '1 minuto', '2 minutos', '5 minutos', '11 minutos', '21 minutos', '22 minutos', '25 minutos', '1.5 minutos'],
    ru: ['0 минут', '1 минута', '2 минуты', '5 минут', '11 минут', '21 минута', '22 минуты', '25 минут', '1.5 минуты'],
    uk: ['0 хвилин', '1 хвилина', '2 хвилини', '5 хвилин', '11 хвилин', '21 хвилина', '22 хвилини', '25 хвилин', '1.5 хвилини']
  };
  for (const [lang, want] of Object.entries(WANT)) {
    const w = engine(lang, table);
    eq(N.map(n => w.t('chip.label', { n })), want, lang);
    eq(w.report().fallback, [], lang + ': no fallback');
  }
  const es = engine('es', table);
  eq([es.t('chip.label', { n: 1000000 }), es.report(), es.said], ['1000000 minutos', { missing: [], fallback: [] }, []], 'es 1000000: many, then other, with no fallback');
  const few = engine('ru', { window: { k: { en: { one: '{n} cat', other: '{n} cats' }, es: { one: '{n} gato', other: '{n} gatos' }, ru: { one: '{n} кот', many: '{n} котов', other: '{n} кота' }, uk: { one: '{n} кіт', few: '{n} коти', many: '{n} котів', other: '{n} кота' } } } });
  eq([few.t('k', { n: 3 }), few.report().fallback, few.said.slice(-1)], ['3 кота', ['k'], [['warn', '21Board: "k" in Russian has no few form, so it shows the other form.']]], 'a ru row missing few uses other and counts a fallback');
  eq(engine('en', table).t('chip.label'), '{n} minutes', 'no n: other');
});

// ---- 7. Placeholders.
test('placeholders: numbers as String(n), text as plain text, a missing value left as it is', () => {
  need();
  const w = engine('en', { window: { 'say.picked': { en: 'Picked: {names}', es: 'Elegidos: {names}', ru: 'Выбрано: {names}', uk: 'Вибрано: {names}' }, n: { en: '{n} and {n}', es: '{n} y {n}', ru: '{n} и {n}', uk: '{n} і {n}' } } });
  eq([w.t('n', { n: 1234.5 }), w.t('n', { n: 2026 }), w.t('say.picked', { names: '<b>Ana</b>' }), w.t('say.picked'), w.t('say.picked', {})], ['1234.5 and 1234.5', '2026 and 2026', 'Picked: <b>Ana</b>', 'Picked: {names}', 'Picked: {names}'], 'filled');
  eq(w.said, [['error', '21Board: "say.picked" needs a value for {names}.']], 'one console error for the missing value');
});

// ---- 8. Numbers and dates.
test('format: numbers in English form, the time of day in words, weekdays, lists, plurals, and capitals', () => {
  need();
  const F = Words.format;
  for (const loc of Object.values(Words.LOCALES)) eq([F.number(1234.5), F.number(1234.5, { minimumFractionDigits: 2 })], ['1,234.5', '1,234.50'], `number in a ${loc} window`);
  const at = (h, m) => new Date(2026, 10, 27, h, m), T = { hour: 'numeric', minute: '2-digit' };
  const WANT = { 'en-US': ['9:05 AM', '3:05 PM', '8:05 PM', '10:05 PM', '12:00 PM', '2:05 AM', '4:59 PM', '5:00 PM'], 'es-US': ['9:05 a.m.', '3:05 p.m.', '8:05 p.m.', '10:05 p.m.', '12:00 p.m.', '2:05 a.m.', '4:59 p.m.', '5:00 p.m.'], 'ru-RU': ['9:05 утра', '3:05 дня', '8:05 вечера', '10:05 вечера', '12:00 дня', '2:05 ночи', '4:59 дня', '5:00 вечера'], 'uk-UA': ['9:05 ранку', '3:05 дня', '8:05 вечора', '10:05 вечора', '12:00 дня', '2:05 ночі', '4:59 дня', '5:00 вечора'] };
  for (const [loc, want] of Object.entries(WANT)) eq([at(9, 5), at(15, 5), at(20, 5), at(22, 5), at(12, 0), at(2, 5), at(16, 59), at(17, 0)].map(d => sp(F.date(d, T, loc))), want, loc);
  eq([sp(F.date(at(15, 5), Object.assign({ hourCycle: 'h23' }, T), 'en-US')), sp(F.date(at(15, 5), Object.assign({ hourCycle: 'h23' }, T), 'ru-RU'))], ['15:05', '15:05'], '24-hour');
  eq(['en-US', 'es-US', 'ru-RU', 'uk-UA'].map(loc => Array.from({ length: 24 }, (_, h) => F.dayPart(h, loc)).reduce((l, x, h, all) => (x === all[h - 1] ? l : l.concat(x + ' ' + h)), []).join()),
    [18, 19, 17, 17].map(h => `night 0,morning 4,afternoon 12,evening ${h}`), 'the part of the day, with evening at each language’s own hour');
  eq(F.date(at(9, 0), { weekday: 'long' }, 'uk-UA'), 'п’ятниця', 'uk weekday with ’');
  eq([F.list(['red', 'yellow', 'green'], 'and', 'en-US'), F.list(['rojo', 'amarillo', 'verde'], 'and', 'es-US'), F.list(['español', 'inglés'], 'and', 'es-US'), F.list(['siete', 'ocho'], 'or', 'es-US')],
    ['red, yellow, and green', 'rojo, amarillo y verde', 'español e inglés', 'siete u ocho'], 'lists');
  eq([F.plural(21, 'ru-RU'), F.plural(1000000, 'es-US'), F.plural(1.5, 'uk-UA'), F.capital('noviembre de 2026', 'es-US')], ['one', 'many', 'other', 'Noviembre de 2026'], 'plural and capital');
});

// ---- 9. Frame names and addresses.
test('the language from a frame’s name, from the address, and the board’s, and the board’s locale', () => {
  need();
  const N = { 'b21-board:timer:1;es': 'es', 'b21-board:dev-my-widget:2;uk': 'uk', 'b21-board:timer:1;qps': 'qps', 'b21-board:timer:1': 'en', 'b21-board:timer:1;fr': 'en', 'b21-board:timer:1;ES': 'en', 'b21-board:timer:1;': 'en', 'b21-board:timer:1;es;ru': 'en', 'b21-board:dev-my-widget:2;uk;calm': 'uk', 'b21-board:dev-my-widget:2;calm': 'en', 'b21-bare': 'en', '': 'en' };
  eq(Object.keys(N).map(Words.langFromName), Object.values(N), 'names');
  const H = { '#b21-bare&b21-lang=ru': 'ru', '#b21-lang=ru&b21-bare': 'ru', '#x&b21-lang=es': 'es', '#b21-lang=xx': 'en', '#b21-language=es': 'en', '': 'en' };
  eq(Object.keys(H).map(Words.langFromHash), Object.values(H), 'addresses');
  eq([Words.confirm('es', 'en'), Words.confirm('fr', 'ru'), Words.confirm(undefined, 'ru')], ['es', 'ru', 'ru'], 'confirm');
  const L = [['ru-RU', 'ru'], ['fr-FR', 'ru'], ['es-MX', 'es'], ['en-GB', 'en'], ['ru-RU', 'qps'], ['en-US', 'qps'], [undefined, 'es']];
  eq(L.map(([sent, lang]) => typeof Words.localeFrom === 'function' ? Words.localeFrom(sent, lang) : 'none'), ['ru-RU', null, 'es-MX', 'en-GB', 'ru-RU', null, null], 'the board’s locale, only when it suits the window’s language');
});

// ---- 10. The pseudo language.
test('pseudo: brackets, no English letters, one Cyrillic letter, {n} kept, as long as the longest, ru plural rules', () => {
  need();
  const table = fixTable();
  const look = (s, longest, what) => {
    const inner = s.slice(1, -1), bare = inner.replace(/\{[A-Za-z0-9]+\}/g, '');
    yes(s[0] === '［' && s[s.length - 1] === '］', `${what}: brackets (${s})`);
    yes(!/[A-Za-z]/.test(bare) && (bare.match(/[Ѐ-ӿ]/g) || []).length === 1, `${what}: no ASCII letters, one Cyrillic letter (${s})`);
    yes(inner.length >= longest, `${what}: ${inner.length} long, at least ${longest} (${s})`);
  };
  const longest = (row, f) => Math.max(...['es', 'ru', 'uk'].map(l => (f ? row[l][f] || '' : row[l]).length));
  const minus = Words.pseudo(table.window.minus);
  look(minus, longest(table.window.minus), 'minus');
  const chip = Words.pseudo(table.window['chip.min']);
  look(chip, longest(table.window['chip.min']), 'chip.min'); yes(chip.includes('{n}'), 'chip.min keeps {n}');
  const label = Words.pseudo(table.window['chip.label']);
  eq(Object.keys(label), ['one', 'few', 'many', 'other'], 'ru forms');
  for (const f of Object.keys(label)) look(label[f], longest(table.window['chip.label'], f), 'chip.label ' + f);
  const w = engine('qps', table);
  yes(w.t('chip.label', { n: 2 }) === label.few.replace('{n}', '2') && w.t('chip.label', { n: 21 }) === label.one.replace('{n}', '21'), 'qps counts by Russian rules');
  eq([w.ui('minus'), w.t('title.done')], [table.window.minus.en, table.board['title.done'].en], 'ui() and board rows stay English');
  eq(['Start', 'OK ［…］', '［Ŝţàŕţ］', '15', 'a', '［［5 ţö 7д］ ŕöŵś］', '［ő］ Start'].map(s => Words.auditText(s).length > 0), [true, true, false, false, false, false, true], 'auditText');
});

// ---- 11. Fonts: the shipped Inter files (tests/woff2.js reads them) against tools/inter-chars.json and the tables.
const font = rel => require('./woff2.js')(fs.readFileSync(path.join(ROOT, rel)));
const CHARS = JSON.parse(read('tools/inter-chars.json'));
const points = ranges => ranges.flatMap(r => { const [a, b = a] = r.split('-').map(h => parseInt(h, 16)); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const U = cp => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
// Every table's words, by table: the window and board rows in each language, and each window row in the pseudo language.
const allWords = () => {
  const out = [['common', Object.values(Words.COMMON_WORDS.window)]];
  for (const t of W.check().tables) {
    if (t.id === 'common') continue;
    let text = read(t.file);
    if (t.inline) text = /<script>\s*(Board21\.words\([\s\S]*?)<\/script>/.exec(text)[1];
    const table = t.id === 'cards' ? W.parseCards(t.file, text) : W.parse(t.file, text);   // (the picture cards: a list of cards)
    out.push([t.id, Object.values(table.window || {}).concat(Object.values(table.board || {}))]);
    out.push([t.id + ' (pseudo)', Object.values(table.window || {}).map(row => ({ qps: Words.pseudo(row) }))]);
  }
  return out.map(([id, rows]) => [id, rows.flatMap(row => Object.entries(row).filter(([k]) => ['en', 'es', 'ru', 'uk', 'qps'].includes(k))
    .flatMap(([, v]) => (typeof v === 'string' ? [v] : Object.values(v || {}))))]);
};
test('fonts: the board’s font has every letter in every words table, and the list', () => {
  need();
  const has = font('fonts/Inter-21Board.woff2').cmap, roman = new Set(Object.values(CHARS.roman).flatMap(points)), fallback = new Set(points(CHARS.fallback));
  const lacks = [...roman].filter(cp => !has.has(cp));
  yes(!lacks.length, `fonts/Inter-21Board.woff2 lacks ${lacks.slice(0, 12).map(U).join(', ')} from tools/inter-chars.json`);
  const both = [...fallback].filter(cp => roman.has(cp));
  yes(!both.length, `fallback holds ${both.map(U).join(', ')}, which roman has`);
  const shown = /[\p{L}\p{M}\p{N}\p{P}\p{S}\p{Zs}]/u, picture = /\p{Extended_Pictographic}/u, missing = [];
  for (const [id, words] of allWords()) {
    for (const ch of new Set([...words.join('')])) {
      const cp = ch.codePointAt(0);
      if (shown.test(ch) && !picture.test(ch) && !has.has(cp) && !fallback.has(cp)) missing.push(`${U(cp)} ${ch} (${id})`);
    }
  }
  yes(!missing.length, 'not in the font or fallback: ' + missing.join(', '));
});
test('fonts: one weight axis and a heavier regular', () => {
  const f = font('fonts/Inter-21Board.woff2');
  eq(f.axes.map(a => [a.tag, a.min, a.max]), [['wght', 100, 900]], 'fvar axes');
  const { min, def, max } = f.axes[0];
  yes(def < 400, `the default is ${def}, under 400`);
  const map = f.avar.wght || [];
  const lerp = x => { for (let i = 1; i < map.length; i++) { const [a, b] = map[i - 1], [c, d] = map[i]; if (x <= c) return c === a ? b : b + (d - b) * (x - a) / (c - a); } return x; };
  const at = w => lerp(w < def ? (w - def) / (def - min) : (w - def) / (max - def));
  const n = [400, 500, 600, 700].map(at);
  yes(n[0] > 0 && n[0] < n[1] && n[1] < n[2] && n[2] < n[3], `avar maps 400, 500, 600, and 700 to ${n.map(x => x.toFixed(3)).join(', ')}`);
  for (const rel of ['fonts/Inter-21Board.woff2', 'widgets/calculator/fonts/InterItalic-21Board.woff2']) {
    const t = font(rel).tables;
    eq(['STAT', 'fvar', 'avar', 'gvar', 'HVAR'].filter(x => !t.includes(x)), [], rel + ': tables missing');
  }
});
test('fonts: the Calculator’s letters', () => {
  const f = font('widgets/calculator/fonts/InterItalic-21Board.woff2');
  const text = ['widgets/calculator/index.html', 'docs/calculator-manual/page-src.html'].map(read).join('\n');
  const of = W.parse('widgets/calculator/words.js', read('widgets/calculator/words.js')).window['word.of'];
  const letters = [...text.matchAll(/<i>([^<]*)<\/i>/g)].map(m => m[1]).concat(['en', 'es', 'ru', 'uk'].map(l => of[l])).join('');
  const lacks = [...new Set(letters)].filter(ch => !f.cmap.has(ch.codePointAt(0)));
  yes(letters.length && !lacks.length, `the italic lacks ${lacks.join(' ')}`);
  eq(f.axes.map(a => a.tag), ['wght'], 'fvar axes');
});

// ---- 12. The common words.
test('the common words: b21.start, b21.pause, b21.reset, and b21.now in all four languages, in any widget', () => {
  need();
  const common = Words.COMMON_WORDS.window;
  for (const k of ['b21.start', 'b21.pause', 'b21.reset', 'b21.now']) yes(!!common[k] && ['en', 'es', 'ru', 'uk'].every(l => typeof common[k][l] === 'string' && common[k][l]), k);
  eq(['en', 'es', 'ru', 'uk'].map(l => engine(l, fixTable()).t('b21.reset')), ['en', 'es', 'ru', 'uk'].map(l => common['b21.reset'][l]), 'found from any widget');
  eq(Words.LANGS, ['en', 'es', 'ru', 'uk'], 'LANGS');
});

// ---- 13. The Clock's Time in words: its page's builder (the "// #region Time in words" region) with its table, in each
// language, with 12-hour and 24-hour time. The cases are typed here on purpose: they are the grammar check. A reviewer's
// edit to a number row changes its case in the same change. null: that language isn't checked at that time.
const TIME_IN_WORDS = {
  '12-hour': {
    '17:27': ['five twenty-seven p.m.', 'las cinco veintisiete de la tarde', 'пять двадцать семь вечера', 'п’ята двадцять сім вечора'],
    '16:59': [null, null, 'четыре пятьдесят девять дня', 'четверта п’ятдесят дев’ять дня'],
    '18:30': [null, 'las seis treinta de la tarde', null, null],
    '19:00': ['seven o’clock p.m.', 'las siete en punto de la noche', null, null],
    '17:05': ['five oh five p.m.', 'las cinco y cinco de la tarde', 'пять ноль пять вечера', 'п’ята нуль п’ять вечора'],
    '5:10': ['five ten a.m.', 'las cinco diez de la mañana', null, null],
    '17:00': ['five o’clock p.m.', 'las cinco en punto de la tarde', 'пять часов вечера', 'п’ята година вечора'],
    '12:00': ['noon', null, null, null],
    '0:00': ['midnight', null, null, null],
    '0:30': ['twelve thirty a.m.', null, null, null],
    '1:00': [null, 'la una en punto de la madrugada', 'час ночи', 'перша година ночі'],
    '22:41': [null, 'las diez cuarenta y uno de la noche', 'десять сорок одна вечера', 'десята сорок одна вечора']
  },
  '24-hour': {
    '17:27': ['seventeen twenty-seven', 'las diecisiete veintisiete', 'семнадцать двадцать семь', 'сімнадцята двадцять сім'],
    '17:00': ['seventeen hundred', 'las diecisiete en punto', 'семнадцать часов', 'сімнадцята година'],
    '9:00': ['oh nine hundred', 'las nueve en punto', 'девять часов', 'дев’ята година'],
    '1:00': ['oh one hundred', null, null, null],
    '0:05': ['zero oh five', 'las cero y cinco', 'ноль ноль пять', 'нуль нуль п’ять'],
    '12:00': ['noon', null, null, null],
    '0:00': ['midnight', null, null, null],
    '21:00': [null, null, 'двадцать один час', 'двадцять перша година']
  },
  // Set the clock's time to match: 12-hour, with no part of the day, and 12:00 is twelve o'clock.
  'Set the clock': {
    '0:00': ['twelve o’clock', 'las doce en punto', 'двенадцать часов', 'дванадцята година'],
    '16:30': ['four thirty', 'las cuatro treinta', 'четыре тридцать', 'четверта тридцять']
  }
};
test('Time in words: the Clock’s builder in four languages, with 12-hour time, 24-hour time, and Set the clock’s, case by case, and every minute of the day', () => {
  need();
  const page = read('widgets/clock/index.html'), a = page.indexOf('// #region Time in words'), b = page.indexOf('// #endregion Time in words', a);
  yes(a >= 0 && b > a, 'widgets/clock/index.html: the "Time in words" region is missing');
  let lang = 'en';
  const inWords = vm.compileFunction(page.slice(a, b) + '\nreturn inWords;', ['dayPart'], { filename: 'clock#time-in-words' })(hh => Words.format.dayPart(hh, lang));
  const table = W.parse('widgets/clock/words.js', read('widgets/clock/words.js')), LANGS = ['en', 'es', 'ru', 'uk'];
  const off = [];
  LANGS.forEach((l, i) => {
    lang = l;
    const w = engine(lang, table);
    for (const [clock, cases] of Object.entries(TIME_IN_WORDS)) {
      const h24 = clock === '24-hour', bare = clock === 'Set the clock', say = (hh, mm) => inWords(hh, mm, w.t, h24, bare);
      for (const [at, want] of Object.entries(cases)) {
        if (want[i] == null) continue;
        const [hh, mm] = at.split(':').map(Number), got = say(hh, mm);
        if (got !== want[i]) off.push(`${lang} ${at}, ${clock}: “${got}”, want “${want[i]}”`);
      }
      for (let t = 0; t < 1440; t++) {
        const got = say(Math.floor(t / 60), t % 60);
        if (/[{}]/.test(got)) off.push(`${lang} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}, ${clock}: “${got}”`);
      }
    }
    if (w.said.length) off.push(`${lang}: ${w.said.slice(0, 3).map(s => s.join(' ')).join(' | ')}`);
  });
  eq(off.slice(0, 12), [], 'Time in words');
});

// ---- 14. The Calculator: its engine keeps its English for Node and the manual, and builds another language's words
// from words.js (create({ words })). The cases are typed here on purpose: they are the grammar check (no digit groups in
// Russian and Ukrainian speech, a percent's form after its number, целая and ціла й, a root's ending). A reviewer's edit
// to a say.* row changes its case in the same change.
const CALC_CASES = [
  ['2+3×4', {}, ['2 plus 3 times 4 equals 14', '2 más 3 por 4 es igual a 14', '2 плюс 3 умножить на 4 равно 14', '2 плюс 3 помножити на 4 дорівнює 14']],
  ['−3²+√16', {}, ['negative 3 squared plus the square root of 16 equals negative 5', 'menos 3 al cuadrado más la raíz cuadrada de 16 es igual a menos 5', 'минус 3 в квадрате плюс квадратный корень из 16 равно минус 5', 'мінус 3 у квадраті плюс квадратний корінь з 16 дорівнює мінус 5']],
  ['2^3', {}, ['2 cubed equals 8', '2 al cubo es igual a 8', '2 в кубе равно 8', '2 у кубі дорівнює 8']],
  ['2^4', {}, ['2 to the power of 4 equals 16', '2 elevado a 4 es igual a 16', '2 в степени 4 равно 16', '2 у степені 4 дорівнює 16']],
  ['1÷3', {}, ['1 divided by 3 equals 0.3333333333', '1 entre 3 es igual a 0.3333333333', '1 разделить на 3 равно 0.3333333333', '1 поділити на 3 дорівнює 0.3333333333']],
  ['∛8', {}, ['the cube root of 8 equals 2', 'la raíz cúbica de 8 es igual a 2', 'кубический корень из 8 равно 2', 'кубічний корінь з 8 дорівнює 2']],
  ['3⁄4', {}, ['3 over 4 equals 0.75', '3 sobre 4 es igual a 0.75', '3 дробь 4 равно 0.75', '3 дріб 4 дорівнює 0.75']],
  ['1024×1', {}, ['1,024 times 1 equals 1,024', '1,024 por 1 es igual a 1,024', '1024 умножить на 1 равно 1024', '1024 помножити на 1 дорівнює 1024']],
  ['1234567.89+1', {}, ['1,234,567.89 plus 1 equals 1,234,568.89', '1,234,567.89 más 1 es igual a 1,234,568.89', '1234567.89 плюс 1 равно 1234568.89', '1234567.89 плюс 1 дорівнює 1234568.89']],
  ['10%50', {}, ['10 percent of 50 equals 5', '10 por ciento de 50 es igual a 5', '10 процентов от 50 равно 5', '10 відсотків від 50 дорівнює 5']],
  ['1%200', {}, ['1 percent of 200 equals 2', '1 por ciento de 200 es igual a 2', '1 процент от 200 равно 2', '1 відсоток від 200 дорівнює 2']],
  ['2%50', {}, ['2 percent of 50 equals 1', '2 por ciento de 50 es igual a 1', '2 процента от 50 равно 1', '2 відсотки від 50 дорівнює 1']],
  ['5%40', {}, ['5 percent of 40 equals 2', '5 por ciento de 40 es igual a 2', '5 процентов от 40 равно 2', '5 відсотків від 40 дорівнює 2']],
  ['21%100', {}, ['21 percent of 100 equals 21', '21 por ciento de 100 es igual a 21', '21 процент от 100 равно 21', '21 відсоток від 100 дорівнює 21']],
  ['2.5%40', {}, ['2.5 percent of 40 equals 1', '2.5 por ciento de 40 es igual a 1', '2.5 процента от 40 равно 1', '2.5 відсотка від 40 дорівнює 1']],
  ['(2+3)%40', {}, ['open parenthesis 2 plus 3 close parenthesis percent of 40 equals 2', 'abre paréntesis 2 más 3 cierra paréntesis por ciento de 40 es igual a 2', 'открыть скобку 2 плюс 3 закрыть скобку процентов от 40 равно 2', 'відкрити дужку 2 плюс 3 закрити дужку відсотків від 40 дорівнює 2']],
  ['17÷5', { answerAs: 'remainder' }, ['17 divided by 5 equals 3 remainder 2', '17 entre 5 es igual a 3, residuo 2', '17 разделить на 5 равно 3, остаток 2', '17 поділити на 5 дорівнює 3, остача 2']],
  ['7÷2', { answerAs: 'mixed' }, ['7 divided by 2 equals 3 and 1 over 2', '7 entre 2 es igual a 3 y 1 sobre 2', '7 разделить на 2 равно 3 целых и 1 дробь 2', '7 поділити на 2 дорівнює 3 цілих і 1 дріб 2']],
  ['3÷2', { answerAs: 'mixed' }, ['3 divided by 2 equals 1 and 1 over 2', '3 entre 2 es igual a 1 y 1 sobre 2', '3 разделить на 2 равно 1 целая и 1 дробь 2', '3 поділити на 2 дорівнює 1 ціла й 1 дріб 2']],
  ['43÷2', { answerAs: 'mixed' }, ['43 divided by 2 equals 21 and 1 over 2', '43 entre 2 es igual a 21 y 1 sobre 2', '43 разделить на 2 равно 21 целая и 1 дробь 2', '43 поділити на 2 дорівнює 21 ціла й 1 дріб 2']],
  ['1÷6', { repeatingBar: true }, ['1 divided by 6 equals 0.16 with 6 repeating', '1 entre 6 es igual a 0.16 con 6 periódico', '1 разделить на 6 равно 0.16, 6 в периоде', '1 поділити на 6 дорівнює 0.16, 6 у періоді']],
  ['3±²', {}, ['open parenthesis negative 3 close parenthesis squared equals 9', 'abre paréntesis menos 3 cierra paréntesis al cuadrado es igual a 9', 'открыть скобку минус 3 закрыть скобку в квадрате равно 9', 'відкрити дужку мінус 3 закрити дужку у квадраті дорівнює 9']],
  ['2−3±', {}, ['2 minus negative 3 equals 5', '2 menos menos 3 es igual a 5', '2 минус минус 3 равно 5', '2 мінус мінус 3 дорівнює 5']],
  ['1⁄2→²', {}, ['1 over 2 squared equals 0.25', '1 sobre 2 al cuadrado es igual a 0.25', '1 дробь 2 в квадрате равно 0.25', '1 дріб 2 у квадраті дорівнює 0.25']],
  ['ⁿ√4→16', {}, ['the 4th root of 16 equals 2', 'la raíz de índice 4 de 16 es igual a 2', 'корень 4-й степени из 16 равно 2', 'корінь 4-го степеня з 16 дорівнює 2']],
  ['ⁿ√2→9', {}, ['the 2nd root of 9 equals 3', 'la raíz de índice 2 de 9 es igual a 3', 'корень 2-й степени из 9 равно 3', 'корінь 2-го степеня з 9 дорівнює 3']],
  ['ⁿ√11→2048', {}, ['the 11th root of 2,048 equals 2', 'la raíz de índice 11 de 2,048 es igual a 2', 'корень 11-й степени из 2048 равно 2', 'корінь 11-го степеня з 2048 дорівнює 2']],
  ['ⁿ√2.5→9', {}, ['the root 2.5 of 9 equals 2.408224685', 'la raíz de índice 2.5 de 9 es igual a 2.408224685', 'корень степени 2.5 из 9 равно 2.408224685', 'корінь степеня 2.5 з 9 дорівнює 2.408224685']],
  ['2^0.5', {}, ['2 to the power of 0.5 equals 1.414213562', '2 elevado a 0.5 es igual a 1.414213562', '2 в степени 0.5 равно 1.414213562', '2 у степені 0.5 дорівнює 1.414213562']],
  ['10^20', {}, ['10 to the power of 20 equals 1 times 10 to the power of 20', '10 elevado a 20 es igual a 1 por 10 elevado a 20', '10 в степени 20 равно 1 умножить на 10 в степени 20', '10 у степені 20 дорівнює 1 помножити на 10 у степені 20']],
  ['1÷10^20', {}, ['1 divided by 10 to the power of 20 equals 1 times 10 to the power of negative 20', '1 entre 10 elevado a 20 es igual a 1 por 10 elevado a menos 20', '1 разделить на 10 в степени 20 равно 1 умножить на 10 в степени минус 20', '1 поділити на 10 у степені 20 дорівнює 1 помножити на 10 у степені мінус 20']],
  ['3÷4', { answerAs: 'fraction' }, ['3 divided by 4 equals 3 over 4', '3 entre 4 es igual a 3 sobre 4', '3 разделить на 4 равно 3 дробь 4', '3 поділити на 4 дорівнює 3 дріб 4']],
  ['22÷4', { answerAs: 'fraction' }, ['22 divided by 4 equals 11 over 2', '22 entre 4 es igual a 11 sobre 2', '22 разделить на 4 равно 11 дробь 2', '22 поділити на 4 дорівнює 11 дріб 2']],
  ['π×2', {}, ['pi times 2 equals 6.283185307', 'pi por 2 es igual a 6.283185307', 'пи умножить на 2 равно 6.283185307', 'пі помножити на 2 дорівнює 6.283185307']]
];
// (The problem's text with the word of, then two rows of messages: = too early, 16 digits, 1 ÷ 0, an empty root; √−4,
// an empty fraction top and bottom, the 0th root of 8.)
const CALC_OF = ['10% of 50 = 5', '10% de 50 = 5', '10% от 50 = 5', '10% від 50 = 5'];
const CALC_MESSAGES = [
  ['Not finished yet. Put a number after +. | That’s the most digits. A number can have up to 15 digits. | Can’t divide by 0. Dividing by 0 has no answer. | Put a number for the root.',
    'Aún sin terminar. Escribe un número después de +. | Ya no caben más dígitos. Un número puede tener hasta 15 dígitos. | No se puede dividir entre 0. Dividir entre 0 no tiene respuesta. | Escribe el índice de la raíz.',
    'Ещё не закончено. Впиши число после +. | Больше цифр нельзя. В числе может быть до 15 цифр. | На 0 делить нельзя. У деления на 0 нет ответа. | Впиши степень корня.',
    'Ще не закінчено. Впиши число після +. | Більше цифр не можна. У числі може бути до 15 цифр. | На 0 ділити не можна. Ділення на 0 не має відповіді. | Впиши степінь кореня.'],
  ['No √ of a negative. No number times itself makes a negative. | Put a number on top of the fraction. | Put a number on the bottom of the fraction. | No 0th root. Use a number other than 0 for the root.',
    'No hay √ de un negativo. Ningún número multiplicado por sí mismo da un negativo. | Escribe un número en la parte de arriba de la fracción. | Escribe un número en la parte de abajo de la fracción. | No hay raíz de índice 0. Usa un número distinto de 0 para la raíz.',
    'Нет √ из отрицательного. Число, умноженное само на себя, не бывает отрицательным. | Впиши число вверху дроби. | Впиши число внизу дроби. | Нет корня 0-й степени. Для степени корня возьми любое число, кроме 0.',
    'Немає √ з від’ємного. Число, помножене саме на себе, не буває від’ємним. | Впиши число вгорі дробу. | Впиши число внизу дробу. | Немає кореня 0-го степеня. Для степеня кореня візьми будь-яке число, крім 0.']
];
const calcEngine = () => require(path.join(ROOT, 'widgets', 'calculator', 'calc-engine.js'));
const calcTable = () => W.parse('widgets/calculator/words.js', read('widgets/calculator/words.js'));
test('the Calculator: its engine’s English is words.js’s', () => {
  need();
  const C = calcEngine(), table = calcTable(), en = engine('en', table), off = [];
  yes(C.ENGLISH_WORDS && typeof C.ENGLISH_WORDS === 'object', 'calc-engine.js exports no ENGLISH_WORDS');
  for (const [k, v] of Object.entries(C.ENGLISH_WORDS)) {
    const row = table.window[k], forms = row && (typeof row.en === 'string' ? [row.en] : Object.values(row.en || {}));
    if (!forms || !forms.length || forms.some(f => f !== v)) off.push(`${k}: the engine’s “${v}”, words.js’s ${JSON.stringify(row && row.en)}`);
  }
  for (const [id, key] of [['P', 'rule.p'], ['G', 'rule.g'], ['E', 'rule.e'], ['MD', 'rule.md'], ['AS', 'rule.as'], ['O', 'rule.o']]) if (en.t(key) !== C.RULES[id]) off.push(`${key}: “${en.t(key)}”, RULES.${id} “${C.RULES[id]}”`);
  const pairs = [...read('widgets/calculator/index.html').matchAll(/\['([^']+)', '(\w+)', '(?:adv|fn|op|num)'/g)].map(m => [m[1], m[2]]);
  if (pairs.length !== 31) off.push(`the page’s KEYS table: ${pairs.length} keys, want 31`);
  for (const [k, area] of pairs) if (!C.KEYS[k] || en.t('key.' + area) !== C.KEYS[k].name) off.push(`key.${area}: “${en.t('key.' + area)}”, KEYS.${k} “${C.KEYS[k] && C.KEYS[k].name}”`);
  if (en.t('key.pctApple') !== 'percent') off.push(`key.pctApple: “${en.t('key.pctApple')}”`);
  // English through words.js draws, says, and saves what the engine's own English does.
  const SEQ = ['17÷5=×5=', '100÷3==', '17÷5=ans', '17÷5=±', '17÷5=√=', '17÷5=²=', '17÷5=÷5=', '17÷5=⇄×5=', '2+17÷5=×5=', '17÷5=×', '15÷5=×2=', '17÷5=×5÷3=⇄'];
  const runs = SEQ.flatMap(keys => [[keys, {}], [keys, { answerAs: 'fraction' }]]).concat(CALC_CASES.map(([keys, o]) => [keys, o]));
  const look = c => JSON.stringify([c.state(), c.serialize()]);
  for (const [keys, o] of runs) {
    const a = C.create(Object.assign({ separators: 'faint' }, o)), b = C.create(Object.assign({ separators: 'faint' }, o, { words: { t: en.t, lang: 'en' } }));
    a.input(keys); b.input(keys);
    if (look(a) !== look(b)) off.push(`${keys} ${JSON.stringify(o)}: English through words.js differs`);
  }
  if (en.said.length) off.push(`said: ${en.said.slice(0, 3).map(s => s.join(' ')).join(' | ')}`);
  eq(off.slice(0, 12), [], 'the engine’s English');
});
test('the Calculator in four languages, case by case', () => {
  need();
  const C = calcEngine(), table = calcTable(), LANGS = ['en', 'es', 'ru', 'uk'], off = [];
  LANGS.forEach((lang, i) => {
    const w = engine(lang, table), words = { t: w.t, lang }, typed = (keys, o) => { const c = C.create(Object.assign({ words }, o)); c.input(keys); return c; };
    const got = [];
    for (const [keys, o, want] of CALC_CASES) {
      const c = C.calc(keys, Object.assign({ separators: 'faint' }, o, { words })), said = (c.mode === 'done' ? c.equation : c.expression).speech;
      got.push(said);
      if (said !== want[i]) off.push(`${lang} ${keys}: “${said}”, want “${want[i]}”`);
    }
    const of = C.calc('10%50', { separators: 'faint', words }).equation.text;
    if (of !== CALC_OF[i]) off.push(`${lang} 10%50: “${of}”, want “${CALC_OF[i]}”`);
    const a = typed('2+'); a.press('equals');
    const b = typed('1234567890123456'), z = C.calc('1÷0', { words });
    const r = typed('ⁿ√'); r.press('equals');
    const s = C.calc('√4±', { words }), z0 = C.calc('ⁿ√0→8', { words });
    const f = typed('⁄'); f.press('equals');
    const g = typed('1⁄'); g.press('equals');
    const msgs = [`${a.state().notice.short}. ${a.state().notice.message} | ${b.state().notice.short}. ${b.state().notice.message} | ${z.error.short}. ${z.error.message} | ${r.state().notice.message}`,
      `${s.error.short}. ${s.error.message} | ${f.state().notice.message} | ${g.state().notice.message} | ${z0.error.short}. ${z0.error.message}`];
    msgs.forEach((m, j) => { if (m !== CALC_MESSAGES[j][i]) off.push(`${lang} messages ${j + 1}: “${m}”, want “${CALC_MESSAGES[j][i]}”`); });
    for (const x of got.concat(of, msgs)) if (/[{}]/.test(x)) off.push(`${lang}: “${x}” has a brace left`);
    if (w.said.length) off.push(`${lang}: ${w.said.slice(0, 3).map(x => x.join(' ')).join(' | ')}`);
  });
  eq(off.slice(0, 12), [], 'the Calculator read aloud');
});

// ---- 15. Weather's sentences: its page's builders (the "// #region Sentences" region, which reads no outer name but apKey) with
// its table, in each language. Weekdays and dates go in as Intl writes them. Typed here on purpose: they are the grammar
// check. In the cases, · is a no-break space; " · " is the middle dot between two lines.
const WX_SENT = {
  clock: ['12·AM | 4·AM | 9:05·AM | 12·PM | 3·PM | 5·PM | 11·PM', '12·a.m. | 4·a.m. | 9:05·a.m. | 12·p.m. | 3·p.m. | 5·p.m. | 11·p.m.',
    '12·ночи | 4·утра | 9:05·утра | 12·дня | 3·дня | 5·вечера | 11·вечера', '12·ночі | 4·ранку | 9:05·ранку | 12·дня | 3·дня | 5·вечора | 11·вечора'],
  'summary 1': ['Mostly sunny all day. / Clear tonight.', 'Mayormente soleado todo el día. / Despejado esta noche.', 'Преимущественно солнечно весь день. / Этой ночью ясно.', 'Переважно сонячно весь день. / Цієї ночі ясно.'],
  'summary 2': ['Sunny until 1·PM, then cloudy.', 'Soleado hasta la 1·p.m., luego nublado.', 'Солнечно до 1·дня, затем облачно.', 'Сонячно до 1·дня, потім хмарно.'],
  'summary 3': ['Rain until 3·PM, then partly cloudy until 8·PM.', 'Lluvia hasta las 3·p.m., luego parcialmente nublado hasta las 8·p.m.', 'Дождь до 3·дня, затем переменная облачность до 8·вечера.', 'Дощ до 3·дня, потім мінлива хмарність до 8·вечора.'],
  'air later': ['Good today. Moderate on Wednesday. / Good through Friday.', 'Bueno hoy. Moderado el miércoles. / Bueno hasta el viernes.', 'Сегодня хорошее. В среду умеренное. / До пятницы хорошее.', 'Сьогодні добра. У середу помірна. / До п’ятниці добра.'],
  'hero air': ['Air quality 142, unhealthy for sensitive groups', 'Calidad del aire 142, insalubre para grupos sensibles', 'Качество воздуха 142, вредное для чувствительных групп', 'Якість повітря 142, шкідлива для чутливих груп'],
  'next phase': ['Full moon today | New moon tomorrow | First quarter on Thursday | Last quarter on Dec 23', 'Luna llena hoy | Luna nueva mañana | Cuarto creciente el jueves | Cuarto menguante el 23 dic',
    'Полнолуние сегодня | Новолуние завтра | Первая четверть в четверг | Последняя четверть 23 дек.', 'Повня сьогодні | Молодик завтра | Перша чверть у четвер | Остання чверть 23 груд.'],
  span: ['Until further notice | From Wed 9·AM | Until 1·PM | Until 6·PM | Until Wed 9·AM | Tue 11·PM to 9·AM | Tue 11·PM to Wed 9·AM',
    'Hasta nuevo aviso | Desde el miércoles 9·a.m. | Hasta la 1·p.m. | Hasta las 6·p.m. | Hasta el miércoles 9·a.m. | Del martes 11·p.m. a las 9·a.m. | Del martes 11·p.m. al miércoles 9·a.m.',
    'До отмены | С ср 9·утра | До 1·дня | До 6·вечера | До ср 9·утра | С вт 11·вечера до 9·утра | С вт 11·вечера до ср 9·утра',
    'До скасування | З ср 9·ранку | До 1·дня | До 6·вечора | До ср 9·ранку | З вт 11·вечора до 9·ранку | З вт 11·вечора до ср 9·ранку'],
  'note today': ['Feels·like·31°·now. High·of·40°·at·2·PM.', 'Sensación·térmica·de·31°·ahora. Máxima·de·40°·a·las·2·p.m.', 'Сейчас·ощущается·как·31°. Максимум·40°·в·2·дня.', 'Зараз·відчувається·як·31°. Максимум·40°·о·2·дня.'],
  'note next': ['Feels·like·18°·at·8·AM. High·of·40°·at·1·PM.', 'Sensación·térmica·de·18°·a·las·8·a.m. Máxima·de·40°·a·la·1·p.m.', 'Ощущается·как·18°·в·8·утра. Максимум·40°·в·1·дня.', 'Відчувається·як·18°·о·8·ранку. Максимум·40°·о·1·дня.'],
  'note at 11': ['High·of·40°·at·11·AM. High·of·40°·at·11·PM.', 'Máxima·de·40°·a·las·11·a.m. Máxima·de·40°·a·las·11·p.m.', 'Максимум·40°·в·11·утра. Максимум·40°·в·11·вечера.', 'Максимум·40°·об·11·ранку. Максимум·40°·об·11·вечора.'],
  'advice lead': ['“Dress for” | cold weather. | Dress for cold weather. Bring a rain jacket. Wear boots.', '“Vístete para un día” | muy frío. | Vístete para un día muy frío. Lleva un impermeable. Ponte botas.',
    '“Одевайся по погоде:” | холодно. | Одевайся по погоде: холодно. Возьми дождевик. Надень сапоги.', '“Одягайся як на” | холодну погоду. | Одягайся як на холодну погоду. Візьми дощовик. Взуй чоботи.'],
  simple: ['Cold and sunny. | Very cold and snowy. | Warm and stormy.', 'Muy frío y soleado. | Muy, muy frío y con nieve. | Caluroso y con tormenta.', 'Холодно и солнечно. | Очень холодно и снежно. | Жарко и гроза.', 'Холодно та сонячно. | Дуже холодно та сніжно. | Спекотно та гроза.'],
  amounts: ['0·inches | 0.4·inches | 1·inch | 1.5·inches | 2·inches | 5·inches | 21·inches | 2.5 cm', '0·pulgadas | 0.4·pulgadas | 1·pulgada | 1.5·pulgadas | 2·pulgadas | 5·pulgadas | 21·pulgadas | 2.5 cm',
    '0·дюймов | 0.4·дюйма | 1·дюйм | 1.5·дюйма | 2·дюйма | 5·дюймов | 21·дюйм | 2.5 см', '0·дюймів | 0.4·дюйма | 1·дюйм | 1.5·дюйма | 2·дюйми | 5·дюймів | 21·дюйм | 2.5 см'],
  daylight: ['9 hr 5 min of daylight | 45% lit', '9 h 5 min de luz del día | 45% iluminada', 'Световой день 9 ч 5 мин | Освещена на 45%', 'Світловий день 9 год 5 хв | Освітлений на 45%'],
  wind: ['Feels like 0° · Wind 22·km/h NW | Gusts 30·mph | From the west', 'Sensación térmica 0° · Viento 22·km/h NO | Ráfagas de 30·mph | Del oeste',
    'Ощущается как 0° · Ветер 22·км/ч СЗ | Порывы до 30·миль/ч | С запада', 'Відчувається як 0° · Вітер 22·км/год ПнЗх | Пориви до 30·миль/год | Із заходу'],
  compare: ['Same as today | 53° colder | Today’s high is 40°. | Snow 0 inches · Rain 0.4 inches', 'Igual que hoy | 53° más frío | La máxima de hoy es 40°. | Nieve 0 pulgadas · Lluvia 0.4 pulgadas',
    'Как сегодня | На 53° холоднее | Сегодня максимум 40°. | Снег 0 дюймов · Дождь 0.4 дюйма', 'Як сьогодні | На 53° холодніше | Сьогодні максимум 40°. | Сніг 0 дюймів · Дощ 0.4 дюйма']
};
// What Intl gives each language for the weekdays and the date the builders take.
const WX_INTL = { en: ['Wed', 'Tue', 'Dec 23'], es: ['miércoles', 'martes', '23 dic'], ru: ['ср', 'вт', '23 дек.'], uk: ['ср', 'вт', '23 груд.'] };
test('Weather’s sentences, case by case, and the English dates Intl gives', () => {
  need();
  const page = read('widgets/weather/index.html'), a = page.indexOf('// #region Sentences'), b = page.indexOf('// #endregion Sentences', a);
  yes(a >= 0 && b > a, 'widgets/weather/index.html: the "Sentences" region is missing');
  let lang = 'en';
  const S = vm.compileFunction(page.slice(a, b) + '\nreturn { ON, THRU, TIER_ROW, ADVICE, onePeriod, clockText, atText, summaryText, airText, phaseText, spanText, noteText, adviceParts, simpleText };', ['apKey'], { filename: 'weather#sentences' })(h => 'ap.' + Words.format.dayPart(h, lang));
  const table = W.parse('widgets/weather/words.js', read('widgets/weather/words.js')), LANGS = ['en', 'es', 'ru', 'uk'], LOC = { en: 'en-US', es: 'es-US', ru: 'ru-RU', uk: 'uk-UA' };
  const NB = ' ', typed = s => s.replace(/(\S)·(?=\S)/g, '$1' + NB), off = [];
  LANGS.forEach((l, i) => {
    lang = l;
    const w = engine(lang, table), t = w.t, loc = LOC[lang];
    const cap = s => Words.format.capital(s, loc), lc = s => s.slice(0, 1).toLocaleLowerCase(loc) + s.slice(1);
    const [wed, tue, dec23] = WX_INTL[lang], at = (h, m = 0) => ({ h, m });
    const p = S.adviceParts('Dress for cold weather. Bring a rain jacket. Wear boots.', t) || {};
    const got = {
      clock: [0, 4, 9, 12, 15, 17, 23].map(h => S.clockText(h, h === 9 ? 5 : 0, t)).join(' | '),
      'summary 1': S.summaryText([{ sky: 'sky.mostlySunny', day: true, h: 12, m: 0 }], t, cap, lc) + ' / ' + S.summaryText([{ sky: 'sky.clear', day: false, h: 0, m: 0 }], t, cap, lc),
      'summary 2': S.summaryText([{ sky: 'sky.sunny', day: true, h: 12, m: 0 }, { sky: 'sky.cloudy', day: true, h: 13, m: 0 }], t, cap, lc),
      'summary 3': S.summaryText([{ sky: 'sky.rain', day: true, h: 12, m: 0 }, { sky: 'sky.partly', day: true, h: 15, m: 0 }, { sky: 'sky.cloudy', day: false, h: 20, m: 0 }], t, cap, lc),
      'air later': S.airText(['aq.good', 'aq.moderate'], [2, 3], t, cap, lc) + ' / ' + S.airText(['aq.good', 'aq.good', 'aq.good', 'aq.good'], [2, 3, 4, 5], t, cap, lc),
      'hero air': t('hero.airLevel', { n: 142, level: lc(t('aq.sensitive')) }),
      'next phase': [S.phaseText('moon.full', 0, 2, '', t, cap, lc), S.phaseText('moon.new', 1, 3, '', t, cap, lc), S.phaseText('moon.first', 2, 4, '', t, cap, lc), S.phaseText('moon.last', 29, 3, dec23, t, cap, lc)].join(' | '),
      span: [S.spanText({ kind: 'ongoing' }, t), S.spanText({ kind: 'from', day: wed, start: at(9) }, t), S.spanText({ kind: 'until', end: at(13) }, t), S.spanText({ kind: 'until', end: at(18) }, t),
        S.spanText({ kind: 'untilDay', day2: wed, end: at(9) }, t), S.spanText({ kind: 'toTime', day: tue, start: at(23), end: at(9) }, t), S.spanText({ kind: 'toDay', day: tue, start: at(23), day2: wed, end: at(9) }, t)].join(' | '),
      'note today': S.noteText('feelsNow', '31°', 0, 0, t) + ' ' + S.noteText('high', '40°', 14, 0, t),
      'note next': S.noteText('feels8', '18°', 8, 0, t) + ' ' + S.noteText('high', '40°', 13, 0, t),
      'note at 11': S.noteText('high', '40°', 11, 0, t) + ' ' + S.noteText('high', '40°', 23, 0, t),
      'advice lead': `“${p.lead}” | ${p.rest} | ${[p.lead + ' ' + p.rest].concat(p.extra || []).join(' ')}`,
      simple: [S.simpleText('cold', 'simple.sunny', t, cap), S.simpleText('very cold', 'simple.snowy', t, cap), S.simpleText('warm', 'simple.stormy', t, cap)].join(' | '),
      amounts: [0, 0.4, 1, 1.5, 2, 5, 21].map(v => t('unit.inch', { n: v }).replace(' ', NB)).join(' | ') + ' | ' + t('unit.cm', { n: 2.5 }),
      daylight: t('sun.ofDaylight', { daylight: t('sun.daylight', { h: 9, m: 5 }) }) + ' | ' + t('moon.lit', { n: 45 }),
      wind: t('hero.feels', { t: '0°' }) + ' · ' + t('hero.windFrom', { speed: '22' + NB + t('unit.kmh'), dir: t('dir.nw') }) + ' | ' + t('wind.gusts', { speed: '30' + NB + t('unit.mph') }) + ' | ' + t('fromDir.w'),
      compare: [t('cmp.same'), t('cmp.colder', { n: 53 }), t('cmp.todayHigh', { t: '40°' }), t('day.snow', { amount: t('unit.inch', { n: 0 }) }) + ' · ' + t('day.rain', { amount: t('unit.inch', { n: 0.4 }) })].join(' | ')
    };
    for (const [k, want] of Object.entries(WX_SENT)) if (got[k] !== typed(want[i])) off.push(`${lang} ${k}: “${sp(got[k])}”, want “${want[i]}”`);
    if (S.adviceParts('Dress for cold weather', t) !== null) off.push(`${lang}: adviceParts of advice ADVICE doesn’t match isn’t null`);
    for (let h = 0; h < 24; h++) for (const x of [S.clockText(h, 0, t), S.atText(h, 0, t)]) if (/[{}]|\.\./.test(x)) off.push(`${lang} ${h}:00: “${x}”`);
    if (w.said.length) off.push(`${lang}: ${w.said.slice(0, 3).map(s => s.join(' ')).join(' | ')}`);
  });
  // The guard: Intl's en-US, in UTC, gives exactly the English Weather built by hand before it took the window's language.
  const D = (s, o) => Words.format.date(Date.UTC(...s.split('-').map((v, j) => +v - (j === 1))), Object.assign({ timeZone: 'UTC' }, o), 'en-US');
  const wdays = Array.from({ length: 7 }, (_, j) => D(`2026-11-${22 + j}`, { weekday: 'short' }));
  const months = Array.from({ length: 12 }, (_, j) => `2026-${String(j + 1).padStart(2, '0')}-15`);
  eq(wdays, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], 'weekdays');
  eq(months.map(s => D(s, { month: 'short' })), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], 'short months');
  eq(months.map(s => D(s, { month: 'long' })), ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], 'long months');
  eq([D('2026-11-30', { weekday: 'short', month: 'short', day: 'numeric' }), D('2026-11-24', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }), D('2026-11-24', { month: 'short', day: 'numeric', year: 'numeric' })],
    ['Mon, Nov 30', 'Tue, November 24, 2026', 'Nov 24, 2026'], 'dates');
  eq(off.slice(0, 12), [], 'Weather’s sentences');
});

// ---- 16. The Calendar's sentences: line.yesterday.<day> from its table, filled with Intl's weekday in each language, for
// today Monday through Sunday. Typed here on purpose: the verb's ending follows the weekday's gender.
const CAL_YESTERDAY = {
  ru: ['Вчера было воскресенье.', 'Вчера был понедельник.', 'Вчера был вторник.', 'Вчера была среда.', 'Вчера был четверг.', 'Вчера была пятница.', 'Вчера была суббота.'],
  uk: ['Учора була неділя.', 'Учора був понеділок.', 'Учора був вівторок.', 'Учора була середа.', 'Учора був четвер.', 'Учора була п’ятниця.', 'Учора була субота.']
};
test('the Calendar’s “Yesterday was …” in Russian and Ukrainian, for each day of the week', () => {
  need();
  const table = W.parse('widgets/calendar/words.js', read('widgets/calendar/words.js')), LOC = { ru: 'ru-RU', uk: 'uk-UA' }, DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], off = [];
  for (const lang of ['ru', 'uk']) {
    const w = engine(lang, table);
    for (let i = 0; i < 7; i++) {   // today is Monday, November 30, 2026, then each day after it: yesterday is Sunday, Monday, …
      const y = new Date(2026, 10, 29 + i), answer = Words.format.date(y, { weekday: 'long' }, LOC[lang]);
      const got = w.t('line.yesterday.' + DAYS[y.getDay()], { answer });
      if (got !== CAL_YESTERDAY[lang][i]) off.push(`${lang} ${DAYS[y.getDay()]}: “${got}”, want “${CAL_YESTERDAY[lang][i]}”`);
    }
    if (w.said.length) off.push(`${lang}: ${w.said.slice(0, 3).map(s => s.join(' ')).join(' | ')}`);
  }
  eq(off, [], 'the Calendar’s sentences');
});

// ---- 17. Board Sync's times: when() from board.js, which fills {when} in its statuses and notes. {time} is in the
// device's own format, and the hour it shows is the count. The board's ui() shows English for now, so each language's
// row is read here as a window's words. [language, the device's locale, its hour cycle, today, hour, minute, the words]
const SYNC_WHEN = [
  ['en', 'en-US', '', true, 9, 41, 'at 9:41 AM'],
  ['en', 'en-US', '', false, 9, 41, 'on Nov 9 at 9:41 AM'],
  ['en', 'en-US', '', true, 11, 5, 'at 11:05 AM'],
  ['es', 'es-US', '', true, 13, 5, 'a la 1:05 p.m.'],
  ['es', 'es-US', '', true, 15, 5, 'a las 3:05 p.m.'],
  ['es', 'es-US', '', true, 11, 5, 'a las 11:05 a.m.'],
  ['es', 'es-US', 'h23', true, 13, 5, 'a las 13:05'],
  ['es', 'es-US', 'h23', true, 21, 5, 'a las 21:05'],
  ['es', 'es-US', '', false, 1, 5, 'el 9 nov a la 1:05 a.m.'],
  ['es', 'es-US', '', false, 11, 5, 'el 9 nov a las 11:05 a.m.'],
  ['ru', 'ru-RU', '', true, 21, 5, 'в 21:05'],
  ['ru', 'ru-RU', '', false, 11, 5, '9 нояб. в 11:05'],
  ['uk', 'uk-UA', 'h12', true, 11, 5, 'об 11:05 дп'],
  ['uk', 'uk-UA', 'h12', true, 23, 5, 'об 11:05 пп'],
  ['uk', 'uk-UA', '', true, 11, 5, 'об 11:05'],
  ['uk', 'uk-UA', '', true, 23, 5, 'о 23:05'],
  ['uk', 'uk-UA', '', true, 9, 5, 'о 9:05'],
  ['uk', 'uk-UA', '', false, 11, 5, '9 лист. об 11:05'],
  ['uk', 'uk-UA', '', false, 1, 5, '9 лист. о 1:05']
];
test('Board Sync’s times: the hour picks the words, so Spanish says a la 1 and Ukrainian об 11', () => {
  need();
  const board = read('board.js'), a = board.indexOf('  function when(t) {'), b = board.indexOf('\n  }\n', a);
  yes(a >= 0 && b > a, 'board.js: function when(t) is missing');
  const rows = W.parse(BW, read(BW)).board, KEYS = ['sync.when.today', 'sync.when.todayEleven', 'sync.when.day', 'sync.when.dayEleven'];
  const table = { window: Object.fromEntries(KEYS.filter(k => rows[k]).map(k => [k, rows[k]])) }, off = [];
  for (const [lang, loc, hc, today, h, m, want] of SYNC_WHEN) {
    // The device: its locale and hour cycle, for both Date's toLocale… and Intl.DateTimeFormat.
    const own = o => Object.assign({}, o, hc ? { hourCycle: hc } : {});
    class D extends Date {
      toLocaleTimeString(l, o) { return super.toLocaleTimeString(loc, own(o)); }
      toLocaleDateString(l, o) { return super.toLocaleDateString(loc, o); }
    }
    const I = Object.assign(Object.create(Intl), { DateTimeFormat: function (l, o) { return new Intl.DateTimeFormat(loc, own(o)); } });
    const w = engine(lang, table);
    const when = vm.compileFunction(board.slice(a, b + 4) + '\nreturn when;', ['ui', 'Date', 'Intl'], { filename: 'board.js#when' })((k, v) => w.t(k, v), D, I);
    const d = today ? new Date() : new Date(2026, 10, 9);
    d.setHours(h, m, 0, 0);
    const got = when(d.getTime()).replace(/[  ]/g, ' ');
    if (got !== want) off.push(`${lang} ${loc}${hc ? ' ' + hc : ''} ${today ? 'today' : 'Nov 9'} ${h}:${String(m).padStart(2, '0')}: “${got}”, want “${want}”`);
    if (w.said.length) off.push(`${lang}: ${w.said.slice(0, 3).map(s => s.join(' ')).join(' | ')}`);
  }
  eq(off, [], 'Board Sync’s times');
});

// ---- 18. One list of languages. The SDK's Words region holds it: LANGS, LOCALES, NAMES, IN_ENGLISH, and FORMS. The
// board, the app host, the emoji picker, and the tools can't load that region, so they keep copies. Every copy must
// agree with it: each list of codes, such as ['en', 'es', 'ru', 'uk'], in the shipped code, the tools, and the docs,
// each other run of codes, and each map and count below. Adding a language changes the SDK first. Then this names
// every other place (docs/TRANSLATING.md, "Adding a language").
const LANG_FILES = (() => {
  const out = ['board.js', 'board-merge.js', 'index.html', 'sw.js', 'README.md'];
  const walk = dir => { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) { if (rel !== 'sdk/pdfjs') walk(rel); } else if (/\.(js|mjs|html|json)$/.test(e.name)) out.push(rel);
  } };
  ['sdk', 'widgets', 'tools'].forEach(walk);
  return out.concat(fs.readdirSync(path.join(ROOT, 'docs')).filter(f => f.endsWith('.md')).map(f => 'docs/' + f));
})();
const CODE_LIST = /\[\s*(['"])en\1(?:\s*,\s*(['"])[a-z]{2,3}\2)+\s*\]/g;
// The maps beside the list: [file, what, its literal (group 1), what it must be]. A new copy joins this list.
const LANG_MAPS = [
  ['board.js', 'LANG_NAMES', /const LANG_NAMES = (\{[^}]*\})/, 'names'],
  ['board.js', 'LANG_LOCALES', /const LANG_LOCALES = (\{[^}]*\})/, 'locales'],
  ['sdk/app.js', 'NAMES', /var NAMES = (\{[^}]*\})/, 'names'],
  ['sdk/app.js', 'LOCALES', /var LOCALES = (\{[^}]*\})/, 'locales, no qps'],
  ['sdk/emoji/picker.js', 'LOCALES', /const LOCALES = (\{[^}]*\})/, 'locales, no qps'],
  ['sdk/emoji/picker.js', 'the dialog’s lang', /lang: (\{ en: '[^}]*\})\[/, 'codes'],   // (shorter tags than LOCALES: ru, uk)
  ['tools/words.js', 'LANG_COLS', /const LANG_COLS = (\{[^}]*\})/, 'names'],
  ['tools/emoji.js', 'SOURCE', /const SOURCE = (\{[^}]*\})/, 'codes']
];
// Any other run of three codes or more, in code, strings, comments, and the docs: every code but English, such as the
// pseudo language's ['es', 'ru', 'uk'], a run in a pattern, such as en|es|ru|uk, a list in words, such as 'en', 'es',
// 'ru', or 'uk', and keys with an empty or … value, such as { en: [], es: [], ru: [], uk: [] }. Each must be every
// language, or every one but English. (Fewer than three, such as ru|uk|qps, is a choice, not a copy.)
const CODE_TOKEN = String.raw`['"\x60]?[a-z]{2,3}['"\x60]?(?:\s*:\s*(?:\[\]|\{\}|…|''|""))?`;
const CODE_SEP = String.raw`\s*[,|]\s*(?:(?:and|or)\s+)?`;
const CODE_RUN = new RegExp(String.raw`(?<![\w-])${CODE_TOKEN}(?:${CODE_SEP}${CODE_TOKEN}){2,}(?![\w-])`, 'g');
// Counts that follow the number of languages: [file, what, the count (group 1), the count for n languages].
const LANG_COUNTS = [
  ['tools/words.js', 'a School row’s length', /row\.length !== (\d+)\)/, n => n + 1],   // (its emoji, then each language)
  ['tools/words.js', 'the School names’ count', /parts\.length !== (\d+) \|\|/, n => n],
  ['tools/words.js', 'the School names’ count when read', /if \(parts\.length === (\d+)\) add\(/, n => n],
  ['tools/words.js', 'the Sheet’s mixes', /mix < (\d+)/, n => 2 ** n],   // (each language from the file or the Sheet)
  ['sdk/emoji/picker.js', 'the search’s languages', /i < (\d+); i\+\+\) \{\s*const \[nw, tg, full, kw\] = IDX/, n => n],
  ['sdk/emoji/picker.js', 'the best match’s languages', /i < (\d+); i\+\+\) \{\s*const \[nw, , , kw\] = N\[/, n => n]
];
function langProblems(readText) {
  const sdkText = readText('sdk/board21.js'), S = W.loadRegion(sdkText), out = [];
  const L = S.LANGS, show = v => JSON.stringify(v).replace(/"/g, '\'').replace(/,/g, ', ').replace(/:/g, ': ');
  const at = (text, i) => text.slice(0, i).split('\n').length;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const only = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
  // The SDK's own record is whole: a name, a locale, and plural forms for each code.
  for (const [what, o, extra] of [['LOCALES', S.LOCALES, [S.PSEUDO]], ['NAMES', S.NAMES, []], ['IN_ENGLISH', S.IN_ENGLISH, [S.PSEUDO]], ['FORMS', S.FORMS, []]])
    if (!same(Object.keys(o).filter(k => !extra.includes(k)).sort(), L.slice().sort())) out.push(`sdk/board21.js: ${what} must have a row for each of ${show(L)}, and no other.`);
  const want = {
    names: only(S.NAMES, L),
    locales: Object.assign(only(S.LOCALES, L), S.LOCALES[S.PSEUDO] ? { [S.PSEUDO]: S.LOCALES[S.PSEUDO] } : {}),
    'locales, no qps': only(S.LOCALES, L)
  };
  const known = new Set(L.concat(S.PSEUDO || [])), rest = L.filter(l => l !== 'en');
  for (const f of LANG_FILES) {
    const text = readText(f), spans = [];
    for (const m of text.matchAll(CODE_LIST)) {
      spans.push([m.index, m.index + m[0].length]);
      const got = JSON.parse(m[0].replace(/'/g, '"'));
      if (!same(got, L)) out.push(`${f} line ${at(text, m.index)}: ${show(got)} isn’t the SDK’s list, ${show(L)}.`);
    }
    for (const m of text.matchAll(CODE_RUN)) {
      if (spans.some(([a, b]) => m.index < b && m.index + m[0].length > a)) continue;
      // (the longest stretch of codes the SDK knows, so a word such as "or" beside them is left out)
      let got = [], now = [];
      for (const t of m[0].split(new RegExp(CODE_SEP)).map(t => t.replace(/\s*:.*$/, '').replace(/['"\x60]/g, ''))) {
        now = known.has(t) ? now.concat(t) : [];
        if (now.length > got.length) got = now;
      }
      got = got.filter(c => c !== S.PSEUDO);
      if (got.length >= 3 && !same(got, L) && !same(got, rest)) out.push(`${f} line ${at(text, m.index)}: ${show(got)} isn’t ${got.includes('en') ? 'the SDK’s list, ' + show(L) : 'every language but English, ' + show(rest)}.`);
    }
  }
  for (const [f, what, re, count] of LANG_COUNTS) {
    const text = readText(f), m = re.exec(text);
    if (!m) { out.push(`${f}: ${what} isn’t there. Update tests/words.js’s LANG_COUNTS.`); continue; }
    if (+m[1] !== count(L.length)) out.push(`${f} line ${at(text, m.index)}: ${what} must be ${count(L.length)}, for ${L.length} languages.`);
  }
  for (const [f, what, re, kind] of LANG_MAPS) {
    const text = readText(f), m = re.exec(text);
    if (!m) { out.push(`${f}: ${what} isn’t there. Update tests/words.js’s LANG_MAPS.`); continue; }
    const got = vm.runInNewContext('(' + m[1] + ')'), line = at(text, m.index);
    if (kind === 'codes' ? !same(Object.keys(got), L) : !same(got, want[kind])) out.push(`${f} line ${line}: ${what} must be ${kind === 'codes' ? 'a row for each of ' + show(L) : show(want[kind])}.`);
  }
  // The Sheet's columns: each language's name, then an OK column for each but English.
  const words = readText('tools/words.js'), cols = /const COLUMNS = (\[[^\]]*\])/.exec(words);
  const colsGot = cols ? vm.runInNewContext(cols[1]).filter(c => Object.values(S.NAMES).includes(c) || /^OK /.test(c)) : null;
  const colsWant = L.map(l => S.NAMES[l]).concat(L.filter(l => l !== 'en').map(l => 'OK ' + l));
  if (!same(colsGot, colsWant)) out.push(`tools/words.js${cols ? ' line ' + at(words, cols.index) : ''}: COLUMNS must have ${show(colsWant)}.`);
  // The board's merge reads a saved language with normLang: every code but English, and nothing else.
  const board = readText('board-merge.js'), nl = /const normLang = (v => \(.*\));/.exec(board);
  const fn = nl ? vm.runInNewContext('(' + nl[1] + ')') : null;
  const takes = fn ? L.concat(['en', 'xx', '', undefined]).filter(c => fn(c) === c && c !== undefined) : null;
  if (!same(takes, L.filter(l => l !== 'en'))) out.push(`board-merge.js${nl ? ' line ' + at(board, nl.index) : ''}: normLang must take ${show(L.filter(l => l !== 'en'))}, and nothing else.`);
  return out;
}
test('one list of languages: every copy agrees with the SDK’s', () => {
  need();
  eq(langProblems(read), [], 'problems');
});
test('one list of languages: a fifth language in the SDK names every other place to change', () => {
  need();
  const SDK_FIX = read('sdk/board21.js');
  const five = SDK_FIX.replace("var LANGS = ['en', 'es', 'ru', 'uk'];", "var LANGS = ['en', 'es', 'ru', 'uk', 'pl'];")
    .replace("uk: 'uk-UA', qps: 'ru-RU' };", "uk: 'uk-UA', pl: 'pl-PL', qps: 'ru-RU' };")
    .replace("uk: 'Українська' };", "uk: 'Українська', pl: 'Polski' };")
    .replace("uk: 'Ukrainian', qps:", "uk: 'Ukrainian', pl: 'Polish', qps:")
    .replace("uk: ['one', 'few', 'many', 'other'] };", "uk: ['one', 'few', 'many', 'other'], pl: ['one', 'few', 'many', 'other'] };");
  const problems = langProblems(f => (f === 'sdk/board21.js' ? five : read(f)));
  const named = new Set(problems.map(p => p.split(/[: ]/)[0])), namedLines = new Set(problems.map(p => (/^(\S+ line \d+):/.exec(p) || [])[1]));
  const lists = LANG_FILES.filter(f => f !== 'sdk/board21.js' && [...read(f).matchAll(CODE_LIST)].length);
  const missing = lists.concat(LANG_MAPS.map(m => m[0]), ['board.js', 'board-merge.js', 'tools/words.js']).filter(f => !named.has(f));
  eq([...new Set(missing)], [], 'places not named');
  // A net apart from the check's own patterns: every line where es, ru, and uk stand side by side, in any quotes,
  // with commas or bars, is named by its file and line. (The SDK's own LANGS line holds the fifth.)
  const NET = /\bes\b\W{1,6}\bru\b\W{1,6}\buk\b/;
  const unnamed = [];
  for (const f of LANG_FILES) read(f).split('\n').forEach((line, i) => {
    if (NET.test(line) && !(f === 'sdk/board21.js' && /var LANGS = /.test(line)) && !namedLines.has(`${f} line ${i + 1}`)) unnamed.push(`${f} line ${i + 1}`);
  });
  eq(unnamed, [], 'lines with es, ru, and uk not named');
  eq(LANG_COUNTS.filter(([f, what]) => !problems.some(p => p.startsWith(f + ' line ') && p.includes(`: ${what} must be `))).map(c => c[1]), [], 'counts not named');
  yes(!problems.some(p => p.startsWith('sdk/board21.js:')), 'a whole SDK record has no problem of its own');
  const half = five.replace("uk: 'Українська', pl: 'Polski' };", "uk: 'Українська' };");
  yes(langProblems(f => (f === 'sdk/board21.js' ? half : read(f))).includes('sdk/board21.js: NAMES must have a row for each of [\'en\', \'es\', \'ru\', \'uk\', \'pl\'], and no other.'), 'a code with no name in NAMES');
});

// ---- Results ----------------------------------------------------------------------------------------------------------
for (const f of failures) console.log('FAIL ' + f);
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
