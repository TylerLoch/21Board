// N6. tools/labs-helper.js: refuses http without --test, warns on a shared host, --check catches a hand-edited manifest,
// --test reaches http sites (D7), and --parts chrome writes the narrow manifest.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const run = (...args) => spawnSync(process.execPath, [path.join(ROOT, 'tools', 'labs-helper.js'), ...args], { encoding: 'utf8' });
const made = [];
const tmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'b21helper-')); made.push(d); return d; };
after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const read = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));

test('refuses an http origin without --test', () => {
  const r = run('--origin', 'http://board.example.org', '--base', '/', '--out', tmp());
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /https/);
});

test('writes the manifest, origin.js, and update.xml for one origin', () => {
  const d = tmp();
  const r = run('--origin', 'https://board.example.org', '--base', '/labs/', '--id', 'abcdefghijklmnopabcdefghijklmnop', '--version', '0.2.0', '--out', d);
  assert.equal(r.status, 0, r.stderr);
  const m = read(d, 'manifest.json');
  assert.equal(m.manifest_version, 3);
  assert.equal(m.version, '0.2.0');
  assert.equal(m.update_url, 'https://board.example.org/labs/extension/update.xml');
  assert.deepEqual(m.host_permissions, ['https://*/*']);
  assert.deepEqual(m.content_scripts[0].matches, ['https://board.example.org/labs/*']);
  assert.deepEqual(m.content_scripts[0].js, ['origin.js', 'cs.js']);
  assert.equal(m.content_scripts[0].all_frames, false);
  assert.ok(!m.permissions.includes('tabs'));
  assert.ok(!('externally_connectable' in m));
  assert.equal(m.storage.managed_schema, 'schema.json');
  const o = fs.readFileSync(path.join(d, 'origin.js'), 'utf8');
  assert.match(o, /"origin":"https:\/\/board\.example\.org"/);
  assert.match(o, /"base":"\/labs\/"/);
  assert.match(o, /"test":false/);
  const x = fs.readFileSync(path.join(d, 'update.xml'), 'utf8');
  assert.match(x, /appid='abcdefghijklmnopabcdefghijklmnop'/);
  assert.match(x, /codebase='https:\/\/board\.example\.org\/labs\/extension\/21board-helper\.crx'/);
  assert.match(x, /version='0\.2\.0'/);
  for (const f of ['sw.js', 'cs.js', 'links.js', 'links-main.js', 'format.js', 'store.js', 'frames.js', 'schema.json', 'status.html', 'status.js']) assert.ok(fs.existsSync(path.join(d, f)), f);
});

test('--test reaches http sites and leaves out update_url (D7)', () => {
  const d = tmp();
  const r = run('--test', '--origin', 'http://board.test:4321', '--base', '/', '--out', d);
  assert.equal(r.status, 0, r.stderr);
  const m = read(d, 'manifest.json');
  assert.equal(m.update_url, undefined);
  assert.deepEqual(m.host_permissions, ['https://*/*', 'http://*/*']);
  assert.deepEqual(m.content_scripts[0].matches, ['http://board.test:4321/*']);
  assert.deepEqual(m.content_scripts[1].matches, ['https://*/*', 'http://*/*']);
  assert.deepEqual(m.content_scripts[2].matches, ['https://*/*', 'http://*/*']);
  assert.match(fs.readFileSync(path.join(d, 'origin.js'), 'utf8'), /"test":true/);
});

test('warns on a shared host', () => {
  const r = run('--origin', 'https://someone.github.io', '--base', '/21Board/', '--out', tmp());
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout + r.stderr, /shared/i);
});

test('--check catches a hand-edited manifest', () => {
  const d = tmp();
  assert.equal(run('--origin', 'https://board.example.org', '--base', '/', '--out', d).status, 0);
  assert.equal(run('--check', '--out', d).status, 0);
  const m = read(d, 'manifest.json');
  m.permissions.push('tabs');
  fs.writeFileSync(path.join(d, 'manifest.json'), JSON.stringify(m, null, 2));
  const r = run('--check', '--out', d);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /manifest\.json/);
});

test('--check refuses a private key in the folder', () => {
  const d = tmp();
  assert.equal(run('--origin', 'https://board.example.org', '--base', '/', '--out', d).status, 0);
  fs.writeFileSync(path.join(d, 'key.pem'), 'not a real key');
  const r = run('--check', '--out', d);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\.pem/);
});

test('--parts chrome writes the narrow manifest: the board\'s address only', () => {
  const d = tmp();
  assert.equal(run('--parts', 'chrome', '--origin', 'https://board.example.org', '--base', '/', '--out', d).status, 0);
  const m = read(d, 'manifest.json');
  assert.deepEqual(m.host_permissions, ['https://board.example.org/*']);
  assert.ok(!m.permissions.includes('webNavigation'));
  assert.ok(!m.permissions.includes('declarativeNetRequestWithHostAccess'));
  assert.equal(m.content_scripts.length, 1);
  assert.deepEqual(m.content_scripts[0].js, ['origin.js', 'cs.js']);
  assert.equal(run('--check', '--out', d).status, 0, 'the narrow build checks too');
});

test('review 10: the committed extension/ is built for no real site, so it is never installed against production', () => {
  const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', '.origin'), 'utf8'));
  assert.equal(new URL(o.origin).hostname, 'board.example.org', 'rebuild with --origin https://board.example.org: ' + o.origin);
});

test('the committed extension/ checks', () => {
  const r = run('--check');
  assert.equal(r.status, 0, r.stderr);
});
