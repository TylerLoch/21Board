#!/usr/bin/env node
/*
 * What a commit changed since another one, for the tests: which widgets, and which pages of the docs. Then GitHub runs
 * only the suites that use them (tests/uses.json), not all of them.
 *
 *   node tools/changed.js <old> [<new>]   prints the changes between two commits (HEAD without a second one), the suites
 *                                         they need, and how long those take
 *
 * A widget's own files change that widget: its folder, but not a file the board or the SDK loads too, and its version and
 * list of files in widgets/registry.js. A widget with a modes folder can have one mode changed alone, by modes/<key>.js
 * and pics/<key>.webp. A file another widget lists as well changes both. A page of the docs, and a file
 * of suites, stand for themselves. A release stamp, by itself, is no change. Anything else, such as board.js or
 * tests/lib.js, is everything.
 *
 * As a module: changed(old, new, git) gives { all: '<file>' } when a file means everything, or { uses: ['widgets/dice',
 * 'README.md', …] }. suites(uses, records) gives the titles that need to run, of the ones with a record, and
 * minutes(titles, times) how long they take. unknown(uses, records) gives what changed that no record names yet. A suite
 * with no record always runs, so those can't be skipped. No dependencies.
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const { SLOTS } = require('./release.js');
const REGISTRY = 'widgets/registry.js';
const LOADERS = ['index.html', 'board.js', 'sw.js', 'board-words.js', 'board-merge.js', 'sdk/board21.js', 'sdk/app.js', 'sdk/board21-dev.js'];   // a widget's file named in one of these is the board's too
// No suite reads these. The quick checks still do.
const UNREAD = /^(docs\/(whats-new|releases)\/|tests\/safari\/|tests\/(calc-engine|calendar-engine|mini-browser-engine|words|waits|docs|release-tool|changed)\.js$|\.github\/workflows\/(prune-branches|vendor)\.yml$|\.gitignore$|tests\/(timings|uses|waits)\.json$|tools\/(changed|ci-tested|ci-wait|flakes|morning)\.js$)/;
const DOCS = /^(docs\/|[A-Z]+(\.md)?$)/;

// Reads a repository: a commit's file, and the files that differ between two.
const GIT = {
  run(...a) { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 }); return r.status === 0 ? r.stdout : null; },
  read(ref, file) { return this.run('show', `${ref}:${file}`); },
  files(a, b) { const out = this.run('diff-tree', '-r', '--name-only', '--no-renames', a, b); return out === null ? null : out.split('\n').filter(Boolean); }
};

// A file with the release's stamp and name taken out.
function plain(file, text) {
  if (text === null) return null;
  for (const [f, find] of Object.values(SLOTS)) if (f === file) text = text.replace(find, '$1$3');
  return file === 'sw.js' ? text.replace(/(\bconst VERSION = ')[^']*(';)/, '$1$2') : text;
}
const STAMPED = new Set(Object.values(SLOTS).map(([f]) => f));

function registry(text) {
  const box = { console: { warn() {}, error() {} } }; box.self = box;
  try { vm.runInNewContext(text, box, { timeout: 5000 }); } catch (e) { return null; }
  return Array.isArray(box.BOARD21_WIDGETS) ? new Map(box.BOARD21_WIDGETS.map(w => [w.id, JSON.parse(JSON.stringify(w))])) : null;
}
// The widgets whose version or files changed, or null when anything else in the registry did.
function entries(a, b) {
  const was = registry(a), is = registry(b), out = [];
  if (!was || !is || [...was.keys()].join() !== [...is.keys()].join()) return null;
  const rest = w => JSON.stringify(Object.assign({}, w, { version: '', files: '' }));
  for (const [id, w] of is) { const o = was.get(id); if (rest(o) !== rest(w)) return null; if (JSON.stringify([o.version, o.files]) !== JSON.stringify([w.version, w.files])) out.push('widgets/' + id); }
  return out;
}

function changed(a, b, git = GIT) {
  const files = git.files(a, b);
  if (!files) return { all: 'the commits' };
  const uses = new Set(), reg = git.read(b, REGISTRY), list = reg === null ? null : registry(reg);
  if (!list) return { all: REGISTRY };
  const loads = LOADERS.map(f => plain(f, git.read(b, f)) || '').join('\n');
  for (const f of files) {
    if (UNREAD.test(f)) continue;
    if (STAMPED.has(f) && plain(f, git.read(a, f)) === plain(f, git.read(b, f))) continue;
    if (DOCS.test(f)) { uses.add(f); continue; }
    if (f.startsWith('helper/')) { uses.add('helper'); continue; }
    if (/^tests\/suites\/[\w-]+\.js$/.test(f)) { uses.add(f); continue; }
    if (f === REGISTRY) { const w = entries(git.read(a, f) || '', reg); if (!w) return { all: f }; w.forEach(x => uses.add(x)); continue; }
    const m = /^widgets\/([\w-]+)\//.exec(f);
    if (!m || !list.has(m[1]) || loads.includes(f)) return { all: f };
    const mode = /^widgets\/[\w-]+\/(?:modes|pics)\/([\w-]+)\.\w+$/.exec(f);
    if (mode && (list.get(m[1]).files || []).includes(`widgets/${m[1]}/modes/${mode[1]}.js`)) { uses.add(`widgets/${m[1]}/modes/${mode[1]}`); continue; }
    uses.add('widgets/' + m[1]);
    for (const [id, w] of list) if ((w.files || []).includes(f)) uses.add('widgets/' + id);
  }
  return { uses: [...uses].sort() };
}

// records: { title: { file, uses: [...] } }, as tests/uses.json has them.
const suites = (uses, records) => Object.keys(records).filter(t => uses.includes(records[t].file) || records[t].uses.some(u => uses.includes(u)));
// What changed that no record names, though a suite may use it: a widget, or a file of suites, newer than the records.
const unknown = (uses, records) => uses.filter(u => /^(widgets\/|tests\/suites\/|helper$)/.test(u) && !Object.values(records).some(r => r.file === u || r.uses.includes(u)));
const minutes = (titles, times) => titles.reduce((n, t) => n + (Number(times[t]) || 60), 0) / 60;

module.exports = { changed, suites, unknown, minutes, registry, entries };

if (require.main === module) {
  const [a, b = 'HEAD'] = process.argv.slice(2);
  if (!a || a.startsWith('-')) { console.error('node tools/changed.js <old commit> [<new commit>]'); process.exit(2); }
  const c = changed(a, b), json = f => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8')); } catch (e) { return {}; } };
  if (c.all) { console.log(`Everything runs: ${c.all} changed.`); process.exit(0); }
  console.log(c.uses.length ? 'Changed: ' + c.uses.join(', ') : 'Nothing a suite uses changed.');
  const run = suites(c.uses, json('uses.json')), more = unknown(c.uses, json('uses.json'));
  for (const t of run) console.log('  ' + t);
  console.log(`${run.length} ${run.length === 1 ? 'suite' : 'suites'}, ${Math.round(minutes(run, json('timings.json')))} minutes in all`);
  if (more.length) console.log(`And every suite with no record in tests/uses.json yet, since ${more.join(' and ')} is new to it.`);
}
