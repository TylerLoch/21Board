// Tests for tools/release.js's urgent mark (URGENT_BELOW in sw.js) and tools/pack.js. Run: node tests/release-tool.js
// (plain asserts, no dependencies; prints passed / failed counts). Each stamp is made in memory from the repo's files,
// with sw.js's VERSION set by the test. No file in the repo is written.
'use strict';
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; failures.push(name + '\n      ' + String(e && e.message || e).split('\n').join('\n      ')); }
}
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

const Release = require(path.join(ROOT, 'tools', 'release.js'));
// The files a stamp reads: the last stamp's (or the repo's), with VERSION in sw.js set to version.
const repo = f => fs.readFileSync(path.join(ROOT, f));
const files = (last, version) => f => {
  const t = last && f in last.out ? last.out[f] : null;
  if (f === 'sw.js') return Buffer.from((t === null ? repo(f).toString('utf8') : t).replace(/\bconst VERSION = '[^']*'/, `const VERSION = '${version}'`));
  return t === null ? repo(f) : Buffer.from(t);
};
const stamp = (last, version, urgent) => Release.stamp(files(last, version), { urgent });
const mark = r => (/\bconst URGENT_BELOW = '([^']*)';/.exec(r.out['sw.js']) || [])[1];

test('--urgent marks the release, and later normal stamps keep the mark', () => {
  const u = stamp(null, '2026.12.11-16', true), next = stamp(u, '2026.12.11-17'), after = stamp(next, '2026.12.12-1');
  eq([mark(u), mark(next), mark(after)], ['2026.12.11-16', '2026.12.11-16', '2026.12.11-16'], 'the mark after --urgent, then two normal stamps');
  eq([u.urgent, next.urgent, after.urgent], ['2026.12.11-16', '2026.12.11-16', '2026.12.11-16'], 'what each stamp says the mark is');
});

test('A plain stamp that renames the urgent release says so, and --urgent again moves the mark', () => {
  const u = stamp(null, '2026.12.12-1', true);
  eq([stamp(u, '2026.12.12-1').urgentWas, stamp(u, '2026.12.12-2').urgentWas], ['', '2026.12.12-1'], 'the same name, then a new one');
  const again = stamp(u, '2026.12.12-2', true);
  eq([mark(again), again.urgentWas], ['2026.12.12-2', ''], 'stamped --urgent under the new name');
  eq(stamp(stamp(u, '2026.12.12-2'), '2026.12.12-3').urgentWas, '', 'a stamp after that one');
});

test('tools/pack.js: one folder holds every file a device saves, and nothing else, and it never writes over one', () => {
  const run = to => require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'tools', 'pack.js'), to], { encoding: 'utf8' });
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'b21pack-')), to = path.join(dir, 'up');
  try {
    const r = run(to), walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.relative(to, path.join(d, e.name)).split(path.sep).join('/')]));
    eq(r.status, 0, 'packed: ' + r.stdout + r.stderr);
    const got = walk(to).sort(), stamp = Release.stampOf(repo), want = Array.from(new Set(['sw.js'].concat(Object.keys(stamp.files).map(u => (u === './' ? 'index.html' : u.endsWith('/') ? u + 'index.html' : u))))).sort();
    eq(got, want, 'the files');
    eq(got.filter(f => /^(docs|tests|tools|helper|\.)|keys|\.md$/.test(f)), [], 'nothing of the repo’s own');
    eq([run(to).status, run(path.join(ROOT, 'up')).status, run('').status], [1, 1, 1], 'a folder with files in it, one in the repo, and none');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

for (const f of failures) console.log('FAIL ' + f);
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
