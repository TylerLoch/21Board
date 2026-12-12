/*
 * 21Board — Node test of the docs that must keep up with the code, no browser:  node tests/docs.js
 *
 * Checks:
 *   1. docs/PRIVACY.md, "Sites 21Board contacts": every https or wss site the shipped code names is in its table, and
 *      every site in its table is still in the code. The shipped code is what a release uploads: board.js, board-words.js,
 *      index.html, sw.js, the manifest, sdk/ but its vendored PDF.js, and widgets/.
 *   2. The rule bites, on small copies in memory: a new site in the code, and a site the code dropped.
 *   3. Each guide's index.html, the copy GitHub Pages serves, is what its build.js makes from the files as they are
 *      (docs/static-page.js). The Teacher Guide and the Calculator manual show the version, and the manual holds the
 *      Calculator and the SDK, so a release that doesn't stamp them again fails here.
 * It writes no file in the repo. Check 3 builds into a folder of its own in the system's temp folder.
 */
'use strict';
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

let passed = 0, failed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; failures.push(name + '\n      ' + String(e && e.message || e).split('\n').join('\n      ')); }
}
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

// ---- The shipped code, as text: { 'board.js': '…', … }.
const TEXT = /\.(js|mjs|html|json|webmanifest|css)$/;
function walk(dir, out) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + '/' + e.name;
    if (e.isDirectory()) { if (rel !== 'sdk/pdfjs') walk(rel, out); } else if (TEXT.test(e.name)) out.push(rel);
  }
  return out;
}
function shipped() {
  const files = ['board.js', 'board-words.js', 'index.html', 'sw.js', 'manifest.webmanifest'].concat(walk('sdk', []), walk('widgets', []));
  return Object.fromEntries(files.map(f => [f, read(f)]));
}

// ---- 1. The privacy page's sites.
// Named in the code but never contacted. Each needs its reason.
const NOT_CONTACTED = {
  'www.youtube-nocookie.com': 'the Player names it in a comment, as a choice for later',
  'tylerloch.github.io': 'the widget dev window shows it as the SDK address for AI tools'
};
// In the table but not in the code.
const NOT_IN_CODE = {
  'boardapp.ccsd21.org': '21Board’s own address: the code uses relative paths'
};
const HOST = /(?:https|wss):\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi;   // (wss: Live sync's matching service, on labs)
const lineOf = (text, i) => text.slice(0, i).split('\n').length;

// The sites in the page's table: every `host` in the first cell of a table row of the section.
function tableSites(page) {
  const start = page.indexOf('## Sites 21Board contacts');
  if (start < 0) return null;
  const end = page.indexOf('\n## ', start + 3), sec = page.slice(start, end < 0 ? undefined : end);
  const sites = new Set();
  for (const row of sec.split('\n').filter(l => l.startsWith('| '))) for (const m of row.split('|')[1].matchAll(/`([a-z0-9-]+(?:\.[a-z0-9-]+)+)`/g)) sites.add(m[1]);
  return sites;
}

// Each problem in a sentence, with its file and line.
function privacyProblems(code, page) {
  const listed = tableSites(page);
  if (!listed) return ['docs/PRIVACY.md has no “Sites 21Board contacts” section.'];
  const out = [], seen = new Set();
  for (const [file, text] of Object.entries(code)) {
    for (const m of text.matchAll(HOST)) {
      const host = m[1].toLowerCase();
      seen.add(host);
      if (!listed.has(host) && !NOT_CONTACTED[host] && !out.some(p => p.includes(`“${host}”`)))
        out.push(`${file} line ${lineOf(text, m.index)} names “${host}”. Add it to docs/PRIVACY.md’s table: when 21Board contacts it, and what it sees.`);
    }
  }
  for (const host of listed) if (!seen.has(host) && !NOT_IN_CODE[host]) out.push(`docs/PRIVACY.md lists “${host}”, but the shipped code no longer names it. Take its row out.`);
  for (const host of Object.keys(NOT_CONTACTED)) if (!seen.has(host)) out.push(`tests/docs.js: NOT_CONTACTED lists “${host}”, but the shipped code no longer names it. Take it out.`);
  return out;
}

test('docs/PRIVACY.md lists every site the shipped code names, and no site it dropped', () => {
  eq(privacyProblems(shipped(), read('docs/PRIVACY.md')), [], 'problems');
});

// ---- 2. The rule bites.
test('a new site in the code, and a site the code dropped, each fail with its file and line', () => {
  const page = '# Privacy\n\n## Sites 21Board contacts\n\n| Site | When | What it sees |\n| --- | --- | --- |\n' +
    '| `boardapp.ccsd21.org` | Always | Its files. |\n| `api.weather.gov` | Weather | The place. |\n| `old.example.org` | Never | Nothing. |\n\n## Never\n';
  const code = { 'widgets/demo/index.html': '<p>\n  fetch(\'https://api.weather.gov/points\');\n  fetch(\'https://new.example.org/x\');\n  // \'https://www.youtube-nocookie.com\'\n  // \'https://tylerloch.github.io/21Board/sdk/board21.js\'\n</p>\n' };
  eq(privacyProblems(code, page), [
    'widgets/demo/index.html line 3 names “new.example.org”. Add it to docs/PRIVACY.md’s table: when 21Board contacts it, and what it sees.',
    'docs/PRIVACY.md lists “old.example.org”, but the shipped code no longer names it. Take its row out.'
  ], 'problems');
  eq(privacyProblems(code, '# Privacy\n'), ['docs/PRIVACY.md has no “Sites 21Board contacts” section.'], 'no section');
  // A site named only in a row's When or What it sees isn't listed.
  const named = page.replace('| Weather | The place. |', '| Weather, like `new.example.org` | The place. |');
  eq(privacyProblems(code, named)[0], 'widgets/demo/index.html line 3 names “new.example.org”. Add it to docs/PRIVACY.md’s table: when 21Board contacts it, and what it sees.', 'a site in a later cell');
});

// ---- 3. The guides' pages for GitHub Pages.
test('each guide’s index.html is built from the files as they are', () => {
  const STATIC = require(path.join(ROOT, 'docs', 'static-page'));
  const stale = ['teacher-guide', 'whats-new', 'calculator-manual'].map(g => [g, STATIC.stale(path.join(ROOT, 'docs', g))]).filter(([, why]) => why);
  eq(stale.map(([g, why]) => `docs/${g}: ${why}`), [], 'stale guides');
});

// ---- Results ----------------------------------------------------------------------------------------------------------
for (const f of failures) console.log('FAIL ' + f);
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
