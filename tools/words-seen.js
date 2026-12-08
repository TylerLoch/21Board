#!/usr/bin/env node
/*
 * Compares two runs of the text recorder, suite by suite.
 *
 *   node tools/words-seen.js <before> <after>                    each folder holds a run's words-seen files
 *   node tools/words-seen.js <before> <after> --ignore <file>    leaves out strings that come and go by timing
 *
 * A run is WORDS_RECORD=1 node tests/run.js, which writes tests/output/words-seen/. Copy the folder away before the
 * next run. A GitHub run started with words_record keeps each part's folder as words-seen-part-N. Download them all
 * into one folder and pass that. Files are read from every folder inside it.
 *
 *   gh api repos/{owner}/{repo}/actions/workflows/tests.yml/dispatches -f ref=<branch> -f 'inputs[words_record]=true'
 *   gh run download <run id> -p 'words-seen-*' -D <folder>
 *
 * For each suite in both runs, it prints the strings added (+) and removed (-). Exit 0 when nothing changed, 1 when
 * something did. Suites only one run has are listed, and don't count as a change.
 *
 * The ignore file has one string a line, written as the board shows it or as the recorder saved it. A line between
 * slashes, such as /^Saved .* ago$/, is a pattern. Lines starting with // are notes.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const at = args.indexOf('--ignore');
const ignoreFile = at >= 0 ? args[at + 1] : null;
const dirs = args.filter((a, i) => !a.startsWith('--') && !(at >= 0 && i === at + 1));
if (dirs.length !== 2 || (at >= 0 && !ignoreFile)) {
  console.error('Usage: node tools/words-seen.js <before> <after> [--ignore <file>]');
  process.exit(2);
}

// The recorder's normalizing: spaces collapsed, numbers and hashes as #.
const norm = s => s.replace(/\s+/g, ' ').trim().replace(/\b(?=[a-f]*\d)[\da-f]{6,}\b/g, '#').replace(/\d(?:[\d,.]*\d)?/g, '#');

// Every suite in a folder and the folders inside it: title → its strings.
function readRun(dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) { console.error(`${dir} isn’t a folder.`); process.exit(2); }
  const run = new Map();
  const walk = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f);
      else if (e.name.endsWith('.txt')) {
        const lines = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean);
        if (!lines.length || !lines[0].startsWith('# ')) continue;
        const title = lines[0].slice(2);
        if (run.has(title)) console.error(`Two files hold “${title}”. Using ${f}.`);
        run.set(title, new Set(lines.slice(1)));
      }
    }
  };
  walk(dir);
  return run;
}

const ignored = { strings: new Set(), patterns: [] };
if (ignoreFile) {
  for (const raw of fs.readFileSync(ignoreFile, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const re = /^\/(.+)\/([a-z]*)$/.exec(line);
    if (re) ignored.patterns.push(new RegExp(re[1], re[2]));
    else ignored.strings.add(norm(line));
  }
}
const keep = s => !ignored.strings.has(s) && !ignored.patterns.some(re => re.test(s));

const before = readRun(dirs[0]), after = readRun(dirs[1]);
let added = 0, removed = 0, changed = 0, same = 0;
for (const [title, was] of before) {
  const now = after.get(title);
  if (!now) continue;
  const plus = [...now].filter(s => !was.has(s) && keep(s)).sort();
  const minus = [...was].filter(s => !now.has(s) && keep(s)).sort();
  if (!plus.length && !minus.length) { same++; continue; }
  changed++; added += plus.length; removed += minus.length;
  console.log('\n' + title);
  for (const s of minus) console.log('  - ' + s);
  for (const s of plus) console.log('  + ' + s);
}
const onlyBefore = [...before.keys()].filter(t => !after.has(t)), onlyAfter = [...after.keys()].filter(t => !before.has(t));
const list = (label, ts) => { if (ts.length) console.log(`\n${label}:\n` + ts.map(t => '  ' + t).join('\n')); };
list(`Only in ${dirs[0]}`, onlyBefore);
list(`Only in ${dirs[1]}`, onlyAfter);
const suites = n => `${n} suite${n === 1 ? '' : 's'}`;
console.log(changed
  ? `\n${added} added and ${removed} removed in ${suites(changed)}. ${suites(same)} the same.`
  : `\nNo change in ${suites(same)}.`);
process.exit(changed ? 1 : 0);
