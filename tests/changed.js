/*
 * Checks tools/changed.js: what a push changed, and the suites it needs. Two made-up commits, with no git, and no
 * browser. And the issue a failed morning opens (tools/morning.js), and how a log is read. tests/quick.js runs it.
 *
 *   node tests/changed.js
 */
'use strict';
const { changed, suites, unknown, minutes } = require('../tools/changed.js');
let passed = 0, failed = 0;
const is = (got, want, what) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) passed++; else { failed++; console.log(`✗ FAIL ${what}\n    got  ${a}\n    want ${b}`); } };

const entry = (id, version, files, more = '') => `{ id: '${id}', name: '${id}', version: '${version}', files: ${JSON.stringify(files)}, win: { width: 300 }${more} }`;
const list = (...e) => `self.BOARD21_WIDGETS = [\n${e.join(',\n')}\n];`;
const DICE = ['widgets/dice/index.html', 'widgets/dice/words.js'], MINI = ['widgets/mini/index.html', 'widgets/player/links.js', 'widgets/player/live.js'], PLAYER = ['widgets/player/index.html', 'widgets/player/links.js', 'widgets/player/live.js'];
const base = {
  'widgets/registry.js': list(entry('dice', '1.0.0', DICE), entry('mini', '1.0.0', MINI), entry('player', '1.0.0', PLAYER)),
  'index.html': '<html data-build="aaa"><script src="widgets/player/links.js"></script>', 'board.js': "const BOARD_VERSION = '2026.1.1-1'; const BOARD_BUILD = 'aaa'; let x = 1;",
  'sw.js': "const VERSION = '2026.1.1-1'; const BUILD = 'aaa'; const FILES = {\n  'widgets/dice/index.html': 'a1'\n};", 'board-words.js': "self.BOARD21_WORDS_BUILD = 'aaa';", 'sdk/app.js': "const APP_VERSION = '1'; const APP_BUILD = 'aaa';",
  'widgets/dice/index.html': 'one', 'widgets/player/links.js': 'one', 'widgets/player/live.js': 'one', 'widgets/cards.js': 'one', 'README.md': 'one', 'docs/whats-new/index.html': 'one', 'tests/suites/dice.js': 'one', 'tests/lib.js': 'one', 'helper/sw.js': 'one'
};
const stamp = { 'index.html': base['index.html'].replace('aaa', 'bbb'), 'board.js': base['board.js'].replace('2026.1.1-1', '2026.1.2-1').replace('aaa', 'bbb'), 'sw.js': base['sw.js'].replace('2026.1.1-1', '2026.1.2-1').replace('aaa', 'bbb').replace('a1', 'b2'), 'board-words.js': "self.BOARD21_WORDS_BUILD = 'bbb';", 'sdk/app.js': "const APP_VERSION = '2'; const APP_BUILD = 'bbb';" };
const of = next => {
  const now = Object.assign({}, base, next);
  for (const k in now) if (now[k] === null) delete now[k];
  return changed('old', 'new', { read: (ref, f) => (ref === 'old' ? base : now)[f] ?? null, files: () => [...new Set([...Object.keys(base), ...Object.keys(now)])].filter(f => base[f] !== now[f]).sort() });
};

is(of({}), { uses: [] }, 'nothing changed');
is(of(stamp), { uses: [] }, 'a release stamp alone is no change');
is(of({ ...stamp, 'widgets/dice/index.html': 'two' }), { uses: ['widgets/dice'] }, 'a widget’s own file, stamped');
is(of({ 'board.js': stamp['board.js'].replace('x = 1', 'x = 2') }), { all: 'board.js' }, 'the board’s code, with a stamp in the same file');
is(of({ 'widgets/player/live.js': 'two' }), { uses: ['widgets/mini', 'widgets/player'] }, 'a file two widgets list');
const many = () => list(entry('dice', '1.0.0', [...DICE, 'widgets/dice/modes/coin.js', 'widgets/dice/modes/die.js', 'widgets/dice/pics/coin.webp']), entry('mini', '1.0.0', MINI), entry('player', '1.0.0', PLAYER));
base['widgets/registry.js'] = many(); base['widgets/dice/modes/coin.js'] = base['widgets/dice/pics/coin.webp'] = 'one';
is(of({ ...stamp, 'widgets/dice/modes/coin.js': 'two', 'widgets/dice/pics/coin.webp': 'two' }), { uses: ['widgets/dice/modes/coin'] }, 'one mode of a widget, and its picture');
is(of({ 'widgets/dice/modes/coin.js': 'two', 'widgets/dice/words.js': 'two' }), { uses: ['widgets/dice', 'widgets/dice/modes/coin'] }, 'a mode, and the words every mode shares');
base['widgets/registry.js'] = list(entry('dice', '1.0.0', DICE), entry('mini', '1.0.0', MINI), entry('player', '1.0.0', PLAYER)); delete base['widgets/dice/modes/coin.js']; delete base['widgets/dice/pics/coin.webp'];
is(of({ 'widgets/player/links.js': 'two' }), { all: 'widgets/player/links.js' }, 'a widget’s file the board loads too');
is(of({ 'widgets/cards.js': 'two' }), { all: 'widgets/cards.js' }, 'a file for every widget');
is(of({ 'widgets/other/index.html': 'new' }), { all: 'widgets/other/index.html' }, 'a folder the registry doesn’t have');
const reg = (...e) => ({ 'widgets/registry.js': list(...e) }), mini = entry('mini', '1.0.0', MINI), player = entry('player', '1.0.0', PLAYER);
is(of(reg(entry('dice', '1.0.1', [...DICE, 'widgets/dice/new.js']), mini, player)), { uses: ['widgets/dice'] }, 'a widget’s version and files in the registry');
is(of(reg(entry('dice', '1.0.0', DICE, ', color: "red"'), mini, player)), { all: 'widgets/registry.js' }, 'anything else in its entry');
is(of(reg(mini, entry('dice', '1.0.0', DICE), player)), { all: 'widgets/registry.js' }, 'the widgets’ order');
is(of(reg(entry('dice', '1.0.0', DICE), mini)), { all: 'widgets/registry.js' }, 'a widget taken out');
is(of({ 'widgets/registry.js': 'oops(' }), { all: 'widgets/registry.js' }, 'a registry that doesn’t run');
is(of({ 'README.md': 'two', 'docs/whats-new/index.html': 'two', 'tests/suites/dice.js': 'two', 'helper/sw.js': 'two' }), { uses: ['README.md', 'helper', 'tests/suites/dice.js'] }, 'docs, a file of suites, and the Helper');
is(of({ 'tests/lib.js': 'two' }), { all: 'tests/lib.js' }, 'what the suites share');
is(changed('old', 'new', { read: () => null, files: () => null }), { all: 'the commits' }, 'a commit that isn’t here');

const REC = { Dice: { file: 'tests/suites/dice.js', uses: ['widgets/dice'] }, Offline: { file: 'tests/suites/offline.js', uses: ['widgets/dice', 'widgets/mini'] }, Readme: { file: 'tests/suites/board.js', uses: ['README.md'] } };
is(suites(['widgets/dice'], REC), ['Dice', 'Offline'], 'the suites that use a widget');
is(suites(['tests/suites/board.js'], REC), ['Readme'], 'the suites in a file that changed');
is(suites([], REC), [], 'none');
is(unknown(['widgets/dice', 'widgets/carrots', 'tests/suites/new.js', 'docs/ROADMAP.md'], REC), ['widgets/carrots', 'tests/suites/new.js'], 'a widget and a file of suites with no record yet. A page no suite reads isn’t one');
is(minutes(['Dice', 'New'], { Dice: 120 }), 3, 'minutes, and one for a suite with no time');

// The morning's issue (tools/morning.js).
const { report } = require('../tools/morning.js');
const job = (name, conclusion, passed, fails = []) => ({ name, conclusion, log: passed === null ? null : { summary: { passed, failed: fails.length }, fails } });
is(report([job('Quick checks', 'success', 17), job('Part 1', 'success', 500), { name: 'Morning report', conclusion: null }], 'https://x'), { ok: true }, 'a morning that passed');
const bad = report([job('Quick checks', 'success', 17), job('Part 1', 'failure', 1198, [{ suite: 'Dice', check: 'rolls *six* for @tyler' }, { suite: 'Dice', check: 'lands' }]), job('Part 2', 'cancelled', null)], 'https://x', new Map([['Dice', [1]]]));
is([bad.ok, /^2 of 1,217 checks failed this morning\./.test(bad.text), /\*\*Dice\*\* This one also failed 1 time in the last 30 days\./.test(bad.text), bad.text.includes('rolls \\*six\\* for @\u200btyler'), bad.text.includes('Stopped before the end: Part 2.'), bad.text.includes('[See the run](https://x)')], [false, true, true, true, true, true], 'a morning that failed: how many, where, and how often');

const dark = report([job('Part 1', 'success', 500), job('Part 6', 'failure', null)], 'https://x');
is([dark.ok, /^The morning test failed\./.test(dark.text), dark.text.includes('Couldn’t read what failed: Part 6.'), /before the end/.test(dark.text)], [false, true, true, false], 'a part that failed, with a log it can’t read: no guess that it stopped');

// A part's log, with a made-up gh: an older one, which has no such flag, and one that prints no terminal codes without it.
(async () => {
  const fs = require('fs'), os = require('os'), path = require('path'), { jobLog } = require('../tools/flakes.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b21-gh-')), PATH = process.env.PATH, FLAG = '--allow-escape-sequences';
  const gh = body => fs.writeFileSync(path.join(dir, 'gh'), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  try {
    process.env.PATH = dir + path.delimiter + PATH;
    gh(`case "$*" in *${FLAG}*) echo "unknown flag: ${FLAG}" >&2; exit 1;; esac; echo "log of $2"`);
    is(await jobLog('a/b', 7), 'log of repos/a/b/actions/jobs/7/logs\n', 'a log, from an older gh');
    gh(`case "$*" in *${FLAG}*) echo "log of $2";; *) echo "gh: the response contains terminal escape sequences; pass ${FLAG} to output it anyway" >&2; exit 1;; esac`);
    is(await jobLog('a/b', 7), 'log of repos/a/b/actions/jobs/7/logs\n', 'a log, from a gh that wants the flag');
    gh('echo "gh: Not Found (HTTP 404)" >&2; exit 1');
    is(await jobLog('a/b', 7), null, 'a log GitHub no longer has');
  } finally { process.env.PATH = PATH; fs.unlinkSync(path.join(dir, 'gh')); fs.rmdirSync(dir); }
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
