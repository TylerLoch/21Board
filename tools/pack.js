#!/usr/bin/env node
/*
 * Puts the files to upload for a release in one folder: every file a device saves, and sw.js. Nothing else goes on the
 * server with a release. README.md, "Deploying", says what stays there.
 *
 *   node tools/pack.js <folder>      a new or an empty folder, outside the repo
 *
 * It stops when the release stamp is stale, or when a tracked file holds a key. Then it reads each copy back and checks
 * it against the stamp, as a device does. GitHub runs it on every push to main and keeps the folder as a download on the
 * run's page (.github/workflows/tests.yml). No dependencies.
 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { offlineFiles, stampOf } = require('./release.js');

const ROOT = path.resolve(__dirname, '..');
const stop = msg => { console.error(msg); process.exit(1); };

// The files, by the names they have on the server. (An address that ends in / is its folder's page.)
const page = url => (url === './' ? 'index.html' : url.endsWith('/') ? url + 'index.html' : url);
const filesIn = read => Array.from(new Set(['sw.js'].concat(offlineFiles(read).map(page))));

if (require.main === module) {
  const to = process.argv[2] && path.resolve(process.argv[2]);
  if (!to || process.argv[3] || /^-/.test(process.argv[2])) stop('Name one folder: node tools/pack.js <folder>');
  if ((to + path.sep).startsWith(ROOT + path.sep)) stop('Name a folder outside the repo.');
  if (fs.existsSync(to) && (!fs.statSync(to).isDirectory() || fs.readdirSync(to).length)) stop(`${to} isn’t empty. Name a new folder.`);
  const check = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'release.js'), '--check'], { encoding: 'utf8' });
  if (check.status !== 0) stop((check.stdout + check.stderr).trim());

  const read = f => fs.readFileSync(path.join(ROOT, f)), { version, files } = stampOf(read), list = filesIn(read);
  let bytes = 0;
  for (const f of list) { fs.mkdirSync(path.dirname(path.join(to, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(to, f)); bytes += fs.statSync(path.join(to, f)).size; }
  const bad = Object.keys(files).filter(url => crypto.createHash('sha256').update(fs.readFileSync(path.join(to, page(url)))).digest('hex').slice(0, 16) !== files[url]);
  if (bad.length) stop(`Not copied right: ${bad.join(', ')}. Delete ${to} and try again.`);
  console.log(`21Board ${version} is in ${to}: ${list.length} files, ${(bytes / 1048576).toFixed(1)} MB.\nUpload everything in it. On the server, keep keys.json, helper/21board-helper.crx, and helper/update.xml.`);
}
module.exports = { filesIn };
