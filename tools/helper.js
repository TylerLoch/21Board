#!/usr/bin/env node
/*
 * Builds the 21Board Helper (helper/), a Chrome extension, for 21Board's addresses: manifest.json, origin.js, schema.json,
 * and each part's rules. helper/README.md says what the Helper does.
 *
 *   node tools/helper.js             writes them again for the addresses and version they have, after a change to a part
 *   node tools/helper.js --check     exit 1 if one is stale (tests/quick.js runs it)
 *   --origin https://<host>          21Board's address
 *   --base /<path>/                  the folder 21Board is in there. / if left out
 *   --also https://<host>/<path>/    another 21Board it works with too, such as one for trying things. Can repeat. With
 *                                    --origin and no --also, there's only the one
 *   --version 1.0.0                  the Helper's own version
 *   --key <file.pem>                 the key that packs it: says the extension's ID, and writes update.xml. Never copied
 *   --out <folder>                   writes a whole copy there, and leaves helper/ alone
 *   --store                          a copy for the Chrome Web Store: zip what's inside it. Needs --out
 *   --unpacked                       a copy to try with Load unpacked: always the same ID, and nothing that only an
 *                                    install by IT gets. Needs --out
 *   --test                           a test build: http addresses work too, and its name says so. Needs --out
 *
 * Never put a .pem in the folder. The key that packs the Helper stays in the district's password vault.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'helper'), NAME = '21Board Helper', ABOUT = "For 21Board, CCSD21's smartboard app.";
const Rules = require('../helper/sites/rules.js');

// Chrome gives this one only to an extension IT installs.
const MANAGED = 'enterprise.deviceAttributes';
// The public half of a key made for this, never used to pack. It gives every --unpacked copy the same ID, so two devices
// share Chrome Sync.
const UNPACKED = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4AJoRVtckWnWRaFQL5DKYjIH/GcVN2kFWgIZS2teKLOwyNbHqOcS5XE2HXKXUiazIiHIe4CJaXlIjoVCjg6lRpoksN6p+LuHhnabuQfvN6w4RhqWw3mWqc+TakGULdIDVdEBUQRY12iod/hkryASJppOKT42SFK43gkAALC4A0N8xstTWGttVV+4yMLcp42K72rvt2lFN5d7SGGtMG+hkSoiXv5BkRRx+WIzMpFBXQDXpuBoPPLIorVOcL+m/MffH8zkWrH06vHmpL4D5hZWw6KKWM7/5SIH9dHCDd6ySafxV3F7KHDXo7JCLHDBwnTULOyTsZYq7tfPtmt77NZNDQIDAQAB';
const FILES = ['sw.js'].concat([16, 32, 48, 128].map(n => `icons/${n}.png`));   // (the Helper's own, beside the parts')
// The parts, one row each, in files of its own. helper/sw.js loads each one's background script. scripts: into 21Board's
// own pages. rules: a file for Chrome's declarativeNetRequest. settings: IT's, for schema.json. page: its status page.
const PARTS = [{
  name: 'sites',
  about: 'Websites that refuse a window open in 21Board.',
  files: ['sites/rules.js', 'sites/background.js', 'sites/early.js', 'sites/page.js', 'sites/frame.js', 'sites/follow.js', 'sites/again.js', 'sites/widget.js'],
  permissions: ['declarativeNetRequestWithHostAccess', 'scripting', 'storage', 'webNavigation'],
  scripts: c => [{ matches: c.boards.flatMap(b => [`${b.origin}${b.base}widgets/mini-browser/*`, `${b.origin}${b.base}widgets/youtube-player/*`]), js: ['origin.js', 'sites/widget.js'], run_at: 'document_start', all_frames: true }],
  rules: c => Rules.make(c).built(),
  settings: {
    on: { title: 'Open websites that refuse a window', description: 'Mini Browser opens websites that refuse to show in a window, and knows where each one is. Off, it works as it does without the Helper. Default: on.', type: 'boolean' },
    neverSites: { title: 'Websites never helped', description: 'Hosts, such as example.org. Each covers its subdomains. They open only if they allow it themselves. Default: none.', type: 'array', items: { type: 'string' } }
  }
}, {
  name: 'chrome',
  about: 'Your board opens on any school Chromebook.',
  files: ['chrome/format.js', 'chrome/store.js', 'chrome/background.js', 'chrome/bridge.js', 'chrome/status.html', 'chrome/status.js'],
  permissions: ['storage', 'scripting', MANAGED],
  scripts: c => [{ matches: c.boards.map(b => `${b.origin}${b.base}*`), js: ['origin.js', 'chrome/bridge.js'], run_at: 'document_start', all_frames: false }],
  page: 'chrome/status.html',
  settings: {
    boardInChrome: { title: 'Board in Chrome', description: 'Keeps each teacher\'s board in Chrome Sync, without pictures, so it opens on any school Chromebook they sign in to. Off pauses it and deletes nothing. Default: on.', type: 'boolean' },
    clearBoardInChrome: { title: 'Delete the copies in Chrome', description: 'Deletes every board copy the Helper keeps in Chrome Sync, and pauses Board in Chrome while it is on. Set it a day before you remove the Helper. Default: off.', type: 'boolean' }
  }
}];

const fail = msg => { console.error(msg); process.exit(1); };
const read = f => fs.readFileSync(f, 'utf8');
const json = o => JSON.stringify(o, null, 2) + '\n';

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (/^--(check|test|unpacked|store)$/.test(a)) o[a.slice(2)] = true;
    else if (a === '--also' && argv[i + 1] !== undefined) (o.also = o.also || []).push(argv[++i]);
    else if (/^--(origin|base|version|key|out)$/.test(a) && argv[i + 1] !== undefined) o[a.slice(2)] = argv[++i];
    else fail(`tools/helper.js has no ${a}, or it needs a value.`);
  }
  return o;
}
// What the files in a folder were written for.
function had(dir) {
  try { const box = { self: {} }; vm.runInNewContext(read(path.join(dir, 'origin.js')), box); return Object.assign({ version: JSON.parse(read(path.join(dir, 'manifest.json'))).version }, { boards: JSON.parse(JSON.stringify(box.self.B21.boards)), test: box.self.B21.test }); } catch (e) { return {}; }
}
// keep: the name its copy of the board goes under in Chrome Sync (helper/chrome/store.js). The first one's has none.
function board(origin, path, test, keep) {
  let u;
  try { u = new URL(origin); } catch (e) { fail('Give --origin, such as https://board.example.org'); }
  if (u.protocol !== 'https:' && !(test && u.protocol === 'http:')) fail('An address starts with https://. Only a --test build takes http://.');
  const base = ('/' + (path || '') + '/').replace(/\/+/g, '/');
  if (!/^\/[\w.~\-/]*$/.test(base)) fail('--base is a path, such as /21Board/');
  if (u.hostname.length > 40) fail('An address has a host of 40 characters at most, so a chunk of a board fits in Chrome Sync.');
  return { origin: u.origin, host: u.hostname, base, keep: keep ? u.hostname + ':' : '' };
}
function settle(was, o) {
  const test = !!(o.test === undefined ? was.test : o.test);
  let boards = was.boards || [];
  if (o.origin) {
    if (!/^[a-z]+:\/\/[^/?#]+\/?$/i.test(o.origin)) fail('--origin is the scheme and the host. The path goes in --base.');
    boards = [board(o.origin, o.base, test, false)];
  } else if (o.base) fail('--base goes with --origin.');
  if (o.also) boards = boards.slice(0, 1).concat(o.also.map(a => { let u; try { u = new URL(a); } catch (e) { fail('--also is a whole address, such as https://board.example.org/21Board/'); } return board(u.origin, u.pathname, test, true); }));
  if (!boards.length) fail('Give --origin, such as https://board.example.org');
  if (new Set(boards.map(b => b.host)).size < boards.length) fail('Each address needs a host of its own.');
  const version = o.version || was.version || '';
  if (!/^\d+(\.\d+){0,3}$/.test(version)) fail('--version is up to four numbers, such as 1.0.0');
  return { boards, test, unpacked: !!o.unpacked, store: !!o.store, version };
}
function build(c) {
  // (21Board's own name on http, for the rule that turns it into https.)
  const all = c.test ? ['https://*/*', 'http://*/*'] : ['https://*/*'].concat(c.boards.map(b => `http://*.${b.host}/*`));
  const by = c.test || c.unpacked || c.store, page = PARTS.map(p => p.page).find(Boolean);
  const m = { manifest_version: 3, name: c.test ? `${NAME} (test build)` : c.unpacked ? `${NAME} (unpacked)` : NAME, version: c.version, description: [ABOUT].concat(PARTS.map(p => p.about)).join(' '), minimum_chrome_version: '141', icons: Object.fromEntries(FILES.filter(f => /^icons\//.test(f)).map(f => [f.match(/\d+/)[0], f])) };
  if (c.unpacked) m.key = UNPACKED;
  if (!by) m.update_url = `${c.boards[0].origin}${c.boards[0].base}helper/update.xml`;
  return Object.assign({
    'manifest.json': json(Object.assign(m, {
      permissions: Array.from(new Set(PARTS.flatMap(p => p.permissions))).filter(p => !by || p !== MANAGED).sort(),
      host_permissions: all,
      background: { service_worker: 'sw.js' },
      content_scripts: PARTS.flatMap(p => p.scripts(c)),
      declarative_net_request: { rule_resources: PARTS.filter(p => p.rules).map(p => ({ id: p.name, enabled: true, path: `${p.name}/rules.json` })) },
      storage: { managed_schema: 'schema.json' },
      options_page: page,
      content_security_policy: { extension_pages: "script-src 'self'; object-src 'none'; connect-src 'none'" }
    })),
    'origin.js': `// Written by tools/helper.js. Never edited by hand.\nself.B21 = ${JSON.stringify({ boards: c.boards, test: c.test })};\n`,
    'schema.json': json({ type: 'object', properties: Object.assign({}, ...PARTS.map(p => p.settings)) })
  }, ...PARTS.filter(p => p.rules).map(p => ({ [`${p.name}/rules.json`]: json(p.rules(c)) })));
}
// Chrome makes an extension's ID from its key: the first 32 digits of the public half's SHA-256, as the letters a to p.
function idOf(key) {
  try { return crypto.createHash('sha256').update(crypto.createPublicKey(read(key)).export({ type: 'spki', format: 'der' })).digest('hex').slice(0, 32).replace(/./g, d => 'abcdefghijklmnop'[parseInt(d, 16)]); } catch (e) { fail('--key is the .pem file that packs the Helper'); }
}
const updateXml = (c, id) => `<?xml version='1.0' encoding='UTF-8'?>
<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>
  <app appid='${id}'>
    <updatecheck codebase='${c.boards[0].origin}${c.boards[0].base}helper/21board-helper.crx' version='${c.version}' />
  </app>
</gupdate>
`;
function problems(dir, c) {
  const out = [];
  for (const [f, text] of Object.entries(build(c))) if (!fs.existsSync(path.join(dir, f)) || read(path.join(dir, f)) !== text) out.push(`helper/${f} is stale. Run node tools/helper.js.`);
  for (const f of FILES.concat(...PARTS.map(p => p.files))) if (!fs.existsSync(path.join(dir, f))) out.push(`helper/${f} is missing.`);
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [e.name]));
  for (const f of walk(dir)) if (/\.pem$/i.test(f)) out.push(`${f}: a key never goes in the Helper’s folder.`);
  return out;
}

const o = args(process.argv.slice(2)), dir = o.out ? path.resolve(o.out) : SRC, was = had(o.check ? dir : SRC);
if (o.test && !o.out && !o.check) fail('A test build needs --out, so helper/ stays the real one.');
if ((o.unpacked || o.store) && !o.out) fail('--unpacked and --store need --out, so helper/ stays the real one.');
if (o.key && !o.out) fail('--key needs --out, so update.xml stays out of helper/.');
const c = settle(was, o), id = o.key && idOf(o.key);
if (!o.check) {
  if (dir !== SRC) for (const f of FILES.concat(...PARTS.map(p => p.files))) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(path.join(SRC, f), path.join(dir, f)); }
  for (const [f, text] of Object.entries(build(c))) fs.writeFileSync(path.join(dir, f), text);
  if (id) fs.writeFileSync(path.join(dir, 'update.xml'), updateXml(c, id));
}
const bad = problems(dir, c);
if (bad.length) fail(bad.join('\n'));
console.log(`The Helper ${c.version} ${o.check ? 'checks out' : 'is built'} for ${c.boards.map(b => b.origin + b.base).join(' and ')}${id ? `\nIts ID is ${id}` : ''}`);
