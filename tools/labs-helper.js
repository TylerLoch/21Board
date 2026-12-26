#!/usr/bin/env node
/*
 * Writes the 21Board Helper's manifest.json, origin.js, and update.xml for one 21Board address, and checks them.
 *
 *   node tools/labs-helper.js --origin https://<host> --base /<path>/ [--id <extension id>] [--version 0.2.0]
 *   node tools/labs-helper.js --check                 manifest.json and origin.js are what this would write
 *   --out <dir>        write into dir (a copy of every Helper file) instead of extension/
 *   --test             an http:// origin is allowed, origin.js says test: true, no update_url, and the link and frame
 *                      help also reach http:// sites (the tests' stand-in sites)
 *   --parts chrome     the narrow Helper: Board in Chrome alone, with access to the board's address only
 *
 * The choices are kept in <dir>/.origin, one line, so --check knows what to compare. Never put a .pem in the folder:
 * the key that packs the Helper stays in the district's password vault.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'extension');
const FILES = ['format.js', 'store.js', 'frames.js', 'sw.js', 'cs.js', 'links.js', 'links-main.js', 'schema.json', 'status.html', 'status.js', 'README.md'];

function args(argv) {
  const o = { parts: 'all' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = () => argv[++i];
    if (a === '--origin') o.origin = v();
    else if (a === '--base') o.base = v();
    else if (a === '--id') o.id = v();
    else if (a === '--version') o.version = v();
    else if (a === '--out') o.out = v();
    else if (a === '--parts') o.parts = v();
    else if (a === '--test') o.test = true;
    else if (a === '--check') o.check = true;
    else fail(`Unknown option: ${a}`);
  }
  return o;
}
function fail(msg) { console.error(msg); process.exit(1); }

function settle(o) {
  let u;
  try { u = new URL(o.origin); } catch (e) { fail('--origin must be an address such as https://board.example.org'); }
  if (u.protocol !== 'https:' && !(o.test && u.protocol === 'http:')) fail('--origin must start with https:// (http:// only with --test)');
  if (u.pathname !== '/' || u.search || u.hash) fail('--origin is the scheme and host only. Put the path in --base.');
  let base = String(o.base || '/');
  if (!base.startsWith('/')) base = '/' + base;
  if (!base.endsWith('/')) base += '/';
  if (!/^\/[A-Za-z0-9._~\-/]*$/.test(base)) fail('--base may hold only letters, digits, and . _ ~ - /');
  if (o.parts !== 'all' && o.parts !== 'chrome') fail('--parts is all or chrome');
  if (o.id && !/^[a-p]{32}$/.test(o.id)) fail('--id is the 32-letter extension ID');
  const version = o.version || '0.2.0';
  if (!/^\d+(\.\d+){0,3}$/.test(version)) fail('--version is up to four numbers, such as 0.2.0');
  return { origin: u.origin, host: u.hostname, base, id: o.id || '', version, parts: o.parts, test: !!o.test };
}

function manifest(c) {
  const sites = c.test ? ['https://*/*', 'http://*/*'] : ['https://*/*'];
  const board = `${c.origin}${c.base}*`;
  const m = {
    manifest_version: 3,
    name: c.parts === 'chrome' ? '21Board Helper: Board in Chrome (experiment)' : '21Board Helper (experiment)',
    version: c.version,
    description: c.parts === 'chrome' ? 'Your 21Board on any school Chromebook.' : 'Your 21Board on any school Chromebook, and more school sites inside it.',
    minimum_chrome_version: '120'
  };
  if (!c.test) m.update_url = `${c.origin}${c.base}extension/update.xml`;
  if (c.parts === 'chrome') {
    m.permissions = ['storage', 'scripting', 'enterprise.deviceAttributes'];
    m.host_permissions = [`${c.origin}/*`];
    m.background = { service_worker: 'sw.js' };
    m.content_scripts = [{ matches: [board], js: ['origin.js', 'cs.js'], run_at: 'document_start', all_frames: false }];
  } else {
    m.permissions = ['storage', 'scripting', 'webNavigation', 'declarativeNetRequestWithHostAccess', 'enterprise.deviceAttributes'];
    m.host_permissions = sites.slice();
    m.background = { service_worker: 'sw.js' };
    m.content_scripts = [
      { matches: [board], js: ['origin.js', 'cs.js'], run_at: 'document_start', all_frames: false },
      { matches: sites.slice(), js: ['links-main.js'], world: 'MAIN', run_at: 'document_start', all_frames: true },
      { matches: sites.slice(), js: ['origin.js', 'links.js'], run_at: 'document_start', all_frames: true }
    ];
  }
  m.storage = { managed_schema: 'schema.json' };
  m.options_page = 'status.html';
  m.content_security_policy = { extension_pages: "script-src 'self'; object-src 'none'; connect-src 'none'" };
  return JSON.stringify(m, null, 2) + '\n';
}
const originJs = c => '// Written by tools/labs-helper.js. Never edited by hand.\n' +
  `self.B21 = ${JSON.stringify({ origin: c.origin, base: c.base, host: c.host, test: c.test, parts: c.parts })};\n`;
const updateXml = c => `<?xml version='1.0' encoding='UTF-8'?>
<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>
  <app appid='${c.id}'>
    <updatecheck codebase='${c.origin}${c.base}extension/21board-helper.crx' version='${c.version}' />
  </app>
</gupdate>
`;

function problems(dir, c) {
  const out = [];
  const want = { 'manifest.json': manifest(c), 'origin.js': originJs(c) };
  for (const [f, text] of Object.entries(want)) {
    let have = null;
    try { have = fs.readFileSync(path.join(dir, f), 'utf8'); } catch (e) { /* missing */ }
    if (have !== text) out.push(`${f} isn't what tools/labs-helper.js writes for ${c.origin}${c.base}. Write it again.`);
  }
  const m = JSON.parse(want['manifest.json']);
  const named = [m.background.service_worker, m.storage.managed_schema, m.options_page].concat(...m.content_scripts.map(s => s.js));
  for (const f of new Set(named)) if (f !== 'origin.js' && !fs.existsSync(path.join(dir, f))) out.push(`${f} is missing.`);
  try { JSON.parse(fs.readFileSync(path.join(dir, 'schema.json'), 'utf8')); } catch (e) { out.push('schema.json doesn’t parse.'); }
  for (const f of fs.readdirSync(dir)) if (/\.pem$/i.test(f)) out.push(`${f}: never keep a .pem in the Helper's folder.`);
  return out;
}

const o = args(process.argv.slice(2));
const dir = path.resolve(o.out || SRC);
if (o.check) {
  let c;
  try { c = JSON.parse(fs.readFileSync(path.join(dir, '.origin'), 'utf8')); } catch (e) { fail(`No ${path.join(dir, '.origin')}. Run tools/labs-helper.js with --origin first.`); }
  const p = problems(dir, settle(c));
  if (p.length) fail(p.join('\n'));
  console.log(`The Helper in ${path.relative(ROOT, dir) || '.'} checks out for ${c.origin}${c.base}.`);
  process.exit(0);
}
if (!o.origin) fail('Give --origin, or --check.');
const c = settle(o);
fs.mkdirSync(dir, { recursive: true });
if (dir !== SRC) for (const f of FILES) fs.copyFileSync(path.join(SRC, f), path.join(dir, f));
fs.writeFileSync(path.join(dir, 'manifest.json'), manifest(c));
fs.writeFileSync(path.join(dir, 'origin.js'), originJs(c));
if (c.id && !c.test) fs.writeFileSync(path.join(dir, 'update.xml'), updateXml(c));
fs.writeFileSync(path.join(dir, '.origin'), JSON.stringify({ origin: c.origin, base: c.base, id: c.id, version: c.version, parts: c.parts, test: c.test }) + '\n');
if (/(^|\.)(github\.io|pages\.dev|netlify\.app|vercel\.app)$/.test(c.host)) console.warn(`${c.host} is a shared host. Give 21Board a host of its own. No other pages on it, on any port or on http, and no sites under it.`);
const p = problems(dir, c);
if (p.length) fail(p.join('\n'));
console.log(`Wrote the Helper for ${c.origin}${c.base} in ${path.relative(ROOT, dir) || '.'}.`);
