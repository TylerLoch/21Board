#!/usr/bin/env node
/*
 * Stamps a release: gives the files 21Board ships one fingerprint (the "build").
 *
 *   node tools/release.js           after changing any file the app ships, and before every deploy
 *   node tools/release.js --check   exit 1 if the stamp doesn't match the files (the tests run this)
 *   node tools/release.js --urgent  stamps, and marks this release urgent (docs/RELEASING.md, "Urgent fixes")
 *
 * Why: a device must only ever run one complete version. The service worker saves an offline copy only if
 * every file it downloads has the fingerprint written here, and it takes a new copy only when sw.js itself
 * has changed. So files that changed without a new stamp never reach devices in pieces, and the tests fail
 * until the stamp is made again.
 *
 * What it writes:
 *   sw.js        BUILD   one fingerprint for sw.js and every file of the offline copy
 *                FILES   each file of the offline copy (the list sw.js builds: PRECACHE) with its own fingerprint
 *                URGENT_BELOW   with --urgent only: VERSION. A device on an older release installs this one at the first
 *                quiet moment (board.js, section 15). A normal stamp keeps it, so a board two releases behind still
 *                gets the fix fast.
 *   board.js     BOARD_VERSION (VERSION in sw.js, the release's name, which is changed by hand) and BOARD_BUILD:
 *                Settings → About shows both, and exported files carry them
 *   index.html   data-build on <html>, so board.js can tell that the page it runs in is the same build
 *   board-words.js  BOARD21_WORDS_BUILD, so board.js can tell its words are the same build too
 *   board-merge.js  BOARD21_MERGE_BUILD, the same for Board Sync's merge
 *   sdk/app.js   APP_VERSION and APP_BUILD, the same two for 21Board apps (a widget in a window of its own)
 * Then it runs each guide's build.js, which writes its dist/ and its index.html, the copy GitHub Pages serves
 * (docs/static-page.js). The Teacher Guide and the Calculator manual show the version, and the manual holds the
 * Calculator and the SDK, so a release changes them. --check leaves the guides to tests/docs.js.
 * sdk/dev/board-shell.js is one of the files, so tools/build-sdk.js is run first. An app's folder comes from the
 * registry, so node tools/apps.js --check runs first too, and nothing is stamped while one is stale.
 *
 * Both also check that no file git tracks holds a Google API key (AIza and 35 more letters): the Calendar's key lives
 * only in keys.json on the host, which git ignores (README, "Calendar"). Without git, that check is skipped.
 *
 * Both warn once the last school year in widgets/ccsd21.js ends in under 90 days, so the next one goes in on time
 * (README, "Calendar"). The warning never stops a stamp.
 *
 * No dependencies.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const sha = data => crypto.createHash('sha256').update(data).digest('hex');

// Where the stamp goes: [file, what to find (the value is the middle group)].
const SLOTS = {
  version: ['board.js', /(\bconst BOARD_VERSION = ')([^']*)(';)/],
  board: ['board.js', /(\bconst BOARD_BUILD = ')([^']*)(';)/],
  page: ['index.html', /(<html\b[^>]*\sdata-build=")([^"]*)(")/],
  words: ['board-words.js', /(\bself\.BOARD21_WORDS_BUILD = ')([^']*)(';)/],
  merge: ['board-merge.js', /(\bself\.BOARD21_MERGE_BUILD = ')([^']*)(';)/],
  appVersion: ['sdk/app.js', /(\bconst APP_VERSION = ')([^']*)(';)/],
  app: ['sdk/app.js', /(\bconst APP_BUILD = ')([^']*)(';)/],
  build: ['sw.js', /(\bconst BUILD = ')([^']*)(';)/],
  urgent: ['sw.js', /(\bconst URGENT_BELOW = ')([^']*)(';)/],
  files: ['sw.js', /(\bconst FILES = )(\{[^}]*\})(;)/]
};

// The files of the offline copy, as sw.js itself lists them (it is run here with nothing to talk to).
function offlineFiles(read) {
  const box = { addEventListener() {} };
  box.self = box;
  box.importScripts = (...files) => files.forEach(f => vm.runInContext(read(f).toString('utf8'), box, { filename: f }));
  vm.createContext(box);
  let list;
  try { list = vm.runInContext(read('sw.js').toString('utf8') + '\n;PRECACHE;', box, { filename: 'sw.js' }); } catch (e) { if (e.code === 'ENOENT') throw e; throw new Error(`sw.js (or widgets/registry.js) doesn’t run: ${e.message}`); }
  if (!Array.isArray(list) || !list.length) throw new Error('sw.js: expected PRECACHE, the list of files for offline use');
  return Array.from(list, String);
}

/*
 * read(file) returns a file's bytes (a Buffer). Returns the stamp for those files:
 *   { version, build, urgent, out: { 'sw.js', 'board.js', 'index.html', 'board-words.js', 'board-merge.js', 'sdk/app.js': the files as they should be }, changed: [...] }
 * `changed` lists the files that are not the ones the stamp in sw.js was made for. opts.urgent: mark this release
 * urgent (URGENT_BELOW). urgent is the mark the stamp leaves, '' for none. urgentWas: the mark, when it is the name
 * this plain stamp changes (the release got a new VERSION after --urgent, or is the next one), else ''.
 */
function stamp(read, opts = {}) {
  const out = {};
  for (const [file] of Object.values(SLOTS)) out[file] = out[file] || read(file).toString('utf8');
  const set = (slot, value) => {
    const [file, re] = SLOTS[slot];
    if (!re.test(out[file])) throw new Error(`${file}: can’t find where the release stamp goes (${re.source})`);
    const was = re.exec(out[file])[2];
    out[file] = out[file].replace(re, (m, a, b, c) => a + value + c);
    return was;
  };
  const version = (/\bconst VERSION = '([^']+)';/.exec(out['sw.js']) || [])[1];
  if (!version) throw new Error('sw.js: can’t find VERSION');
  const list = offlineFiles(read);
  const page = url => (url === './' ? 'index.html' : url.endsWith('/') ? url + 'index.html' : url);   // (an app's address is its page)
  const bytes = url => { const f = page(url); return f in out ? Buffer.from(out[f]) : read(f); };

  // The build: every file with the stamp taken out (it can't be part of its own fingerprint).
  const was = set('version', version); set('appVersion', version);
  if (opts.urgent) set('urgent', version);
  const urgent = (SLOTS.urgent[1].exec(out['sw.js']) || [])[2] || '';
  const urgentWas = urgent && urgent === was && was !== version ? urgent : '';
  set('board', ''); set('page', ''); set('words', ''); set('merge', ''); set('app', ''); set('build', '');
  const before = set('files', '{}');
  const build = sha(['sw.js'].concat(list).map(url => `${url} ${sha(bytes(url))}\n`).join('')).slice(0, 8);

  // Each file as it will be served, stamp included: what the service worker checks its downloads against.
  set('board', build); set('page', build); set('words', build); set('merge', build); set('app', build); set('build', build);
  const files = {};
  for (const url of list) files[url] = sha(bytes(url)).slice(0, 16);
  set('files', '{\n' + list.map(url => `  '${url}': '${files[url]}'`).join(',\n') + '\n}');

  let old = {};
  try { old = vm.runInNewContext('(' + before + ')'); } catch (e) { /* no stamp yet */ }
  const changed = Array.from(new Set(list.concat(Object.keys(old)))).filter(url => old[url] !== (list.includes(url) ? sha(read(page(url))).slice(0, 16) : undefined));
  return { version, build, urgent, urgentWas, out, changed };
}

// The stamp sw.js holds: { version, files: { address: fingerprint } }.
function stampOf(read) {
  const t = read('sw.js').toString('utf8');
  return { version: /\bconst VERSION = '([^']+)';/.exec(t)[1], files: Object.assign({}, vm.runInNewContext('(' + SLOTS.files[1].exec(t)[2] + ')')) };
}

// Every file git tracks, read for a Google API key. Returns the problems (none: []), or null when git can't list them.
const KEY = /AIza[0-9A-Za-z_-]{35}/;
function keyCheck(root) {
  let list;
  try { list = require('child_process').execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); } catch (e) { return null; }
  const out = [];
  for (const f of list) {
    let text;
    try { text = fs.readFileSync(path.join(root, f), 'latin1'); } catch (e) { continue; }   // (deleted, not yet committed)
    if (text.indexOf('\0') >= 0 || !KEY.test(text)) continue;   // (a binary file, or none)
    const n = text.slice(0, text.search(KEY)).split('\n').length;
    out.push(`${f} line ${n} holds a Google API key. Take it out, and make a new key.`);
  }
  return out;
}

// The warning once the last school year in widgets/ccsd21.js ends in under 90 days, or has ended. Else null, as when the
// file can't be read. text is the file. today is a Date, read as its own day.
function calendarWarning(text, today) {
  let last = null;
  try { const box = { self: {} }; vm.runInNewContext(String(text), box); const b = box.self.B21CCSD21; last = b[b.length - 1].lastDay; } catch (e) { return null; }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(last || '');
  if (!m) return null;
  const end = Date.UTC(+m[1], +m[2] - 1, +m[3]), n = Math.round((end - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5);
  if (n >= 90) return null;
  const day = new Date(end).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' });
  const when = n > 1 ? `ends in ${n} days, on ${day}` : n === 1 ? `ends tomorrow, ${day}` : n === 0 ? `ends today, ${day}` : `ended on ${day}`;
  return `The district calendar ${when}. Add the next school year to widgets/ccsd21.js. See README, Calendar.`;
}

module.exports = { stamp, stampOf, offlineFiles, keyCheck, calendarWarning, SLOTS };

if (require.main === module) {
  const ROOT = path.join(__dirname, '..');
  const check = process.argv.includes('--check'), urgent = process.argv.includes('--urgent');
  const read = file => fs.readFileSync(path.join(ROOT, file));
  if (!check) {
    require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-sdk.js')], { stdio: 'inherit' });
    // (An app's folder is written from the registry: a stale one stops the stamp.)
    const apps = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'apps.js'), '--check'], { encoding: 'utf8' });
    if (apps.status !== 0) { process.stderr.write(apps.stdout + apps.stderr); console.error('The release wasn’t stamped.'); process.exit(1); }
  }
  let r;
  try { r = stamp(read, { urgent }); } catch (e) { console.error('The release can’t be stamped: ' + (e.code === 'ENOENT' ? `${path.relative(ROOT, e.path)} is listed for offline use but doesn’t exist` : e.message)); process.exit(1); }
  const warn = calendarWarning(fs.existsSync(path.join(ROOT, 'widgets/ccsd21.js')) ? read('widgets/ccsd21.js') : '', new Date());
  if (warn) console.warn('Warning: ' + warn);
  const keys = keyCheck(ROOT);
  if (keys === null) console.log('Can’t list tracked files. Key check skipped.');
  else if (keys.length) { for (const k of keys) console.error(k); process.exit(1); }
  const stale = Object.keys(r.out).filter(f => r.out[f] !== read(f).toString('utf8'));
  if (check) {
    if (stale.length) {
      console.error('The release stamp doesn’t match the files' + (r.changed.length ? ' (changed since it was made: ' + r.changed.filter(u => u !== './').join(', ') + ')' : ' (sw.js changed since it was made)') + '.\nRun `node tools/release.js`.');
      process.exit(1);
    }
    console.log(`release stamp is up to date: ${r.version} (${r.build})`);
  } else {
    for (const f of stale) fs.writeFileSync(path.join(ROOT, f), r.out[f]);
    console.log(stale.length ? `stamped ${r.version} (${r.build}): wrote ${stale.join(', ')}` : `already stamped: ${r.version} (${r.build})`);
    if (r.urgent) console.log(`Urgent for boards on a release before ${r.urgent}.`);
    if (r.urgentWas) console.log(`The last stamp marked ${r.urgentWas} urgent. If this is still that release, stamp it with --urgent again.`);
    const built = [];
    for (const g of ['docs/teacher-guide', 'docs/whats-new', 'docs/calculator-manual']) {
      if (!fs.existsSync(path.join(ROOT, g, 'build.js'))) continue;
      const index = path.join(ROOT, g, 'index.html'), was = fs.existsSync(index) ? fs.readFileSync(index, 'utf8') : null;
      const b = require('child_process').spawnSync(process.execPath, [path.join(ROOT, g, 'build.js')], { encoding: 'utf8' });
      const said = String(b.stderr || b.stdout).trim(), why = (/^\w*Error\b.*$/m.exec(said) || [said.split('\n')[0]])[0];
      if (b.status !== 0) { console.error(`${g}/build.js failed, so its index.html is stale: ${why}`); process.exitCode = 1; }
      else if (fs.readFileSync(index, 'utf8') !== was) built.push(`${g}/index.html`);
    }
    if (built.length) console.log(`built again: ${built.join(', ')}. Commit them with the release.`);
  }
}
