#!/usr/bin/env node
/*
 * Writes each 21Board app's folder, widgets/<id>/app/, from widgets/registry.js. Never edit those folders by hand:
 * change the registry and run this again.
 *
 *   node tools/apps.js            every app's page, manifest, and icons (the icons need Playwright)
 *   node tools/apps.js --no-png   the pages and manifests only
 *   node tools/apps.js --check    writes nothing and needs nothing: exit 1, with one line per problem, when an app's
 *                                 folder isn't what the registry gives (node tools/release.js runs this first)
 *
 * An app is a registry entry with `app` and no `external`: one widget in a window of its own, which sdk/app.js runs
 * over the same SDK messages as the board. Its icon is its Widget Picker tile: the registry icon, white, on its color.
 * sw.js lists the same files (APP_FILES), so a new app needs the stamp too.
 *
 * Required as a module (tests/suites/apps.js), it writes nothing and runs nothing. No dependencies but Playwright, for
 * the icons.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
// An app folder's files. sw.js lists the same six (APP_FILES), after the folder's own address.
const FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
// The icons: [file, shape, size]. 'circle': round, as ChromeOS draws apps. 'full': edge to edge, for a maskable icon
// (Android and ChromeOS crop it) and the iPad's, which rounds its own corners.
const PNGS = [['icon-192.png', 'circle', 192], ['icon-512.png', 'circle', 512], ['icon-maskable-512.png', 'full', 512], ['apple-touch-icon.png', 'full', 180]];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nameOf = w => (w.app && typeof w.app.name === 'string' && w.app.name) || w.name;

// The registry's apps, from its text (run with nothing to reach).
function apps(registryText) {
  const box = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
  vm.runInContext('var self = this;', box);
  vm.runInContext(registryText, box, { filename: 'widgets/registry.js', timeout: 1000 });
  return Array.from(box.BOARD21_WIDGETS || []).filter(w => w && w.app && !w.external && /^[a-z0-9][a-z0-9-]{0,63}$/.test(w.id || ''));
}

// The icon: the registry's 24 × 24 stroke icon, white on the widget's color. Either shape keeps the picture inside the
// middle 80%, a maskable icon's safe zone.
function iconSVG(w, shape, size) {
  const inner = String(w.icon || '').replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const k = shape === 'circle' ? 0.56 : 0.5;   // (the picture's share of the icon)
  const s = size * k / 24, o = (size - size * k) / 2;
  const bg = shape === 'circle' ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${esc(w.color)}"/>` : `<rect width="${size}" height="${size}" fill="${esc(w.color)}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${bg}` +
    `<g transform="translate(${o} ${o}) scale(${s})" fill="none" stroke="#fff" color="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}

// The host page. Its body is empty: sdk/app.js builds it. Every address is relative, so it works only at its own
// address, with the slash.
function page(w) {
  const name = esc(nameOf(w));
  return `<!DOCTYPE html>
<!-- Written by tools/apps.js from widgets/registry.js. Don't edit: run \`node tools/apps.js\`. -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>${name}</title>
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="icon" href="icon-192.png" type="image/png">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${name}">
  <meta name="theme-color" content="#eff6ff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#22324a" media="(prefers-color-scheme: dark)">
  <script src="../../../widgets/registry.js"></script>
  <script src="../../../sdk/app.js" data-widget="${esc(w.id)}"></script>
  <script src="../../../sdk/app-words.js"></script>
</head>
<body></body>
</html>
`;
}

function manifest(w) {
  return JSON.stringify({
    // Its own id, apart from the board's and each other's. Never change it once released: an installed app keeps the
    // id it was installed with.
    id: '21board-' + w.id,
    name: nameOf(w),
    short_name: nameOf(w),
    description: w.description || '',
    start_url: './',
    scope: './',
    // Its name ⌄ in the window's own title bar (Window Controls Overlay: Chromebooks, and Chrome on computers). Where
    // that's off, a plain app window.
    display_override: ['window-controls-overlay', 'standalone'],
    display: 'standalone',
    orientation: 'any',
    // The title bar's faint tint until sdk/app.js sets it.
    theme_color: '#eff6ff',
    background_color: '#ffffff',
    categories: ['education', 'productivity'],
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ],
    // Opening the app again brings its window forward. A second window opens only if its address is opened twice.
    launch_handler: { client_mode: 'focus-existing' }
  }, null, 2) + '\n';
}

// A PNG's size, from its header, or null.
function pngSize(buf) {
  if (!buf || buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47 || buf.toString('latin1', 12, 16) !== 'IHDR') return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

// Every problem with the app folders, one line each (none: []). files: { 'path': text, or null for none }, in place of
// the disk, as tools/words.js's reader takes them.
function check({ root = ROOT, files = {} } = {}) {
  const own = rel => Object.prototype.hasOwnProperty.call(files, rel);
  const has = rel => (own(rel) ? files[rel] != null : fs.existsSync(path.join(root, rel)));
  const text = rel => (own(rel) ? String(files[rel]) : fs.readFileSync(path.join(root, rel), 'utf8'));
  const bytes = rel => (own(rel) ? Buffer.from(String(files[rel]), 'latin1') : fs.readFileSync(path.join(root, rel)));
  // The files in every widgets/<id>/app/ folder, on disk and in files.
  const folders = new Map();
  const add = rel => { const m = /^widgets\/([^/]+)\/app\/(.+)$/.exec(rel); if (!m) return; if (!folders.has(m[1])) folders.set(m[1], new Set()); folders.get(m[1]).add(m[2]); };
  let ids = [];
  try { ids = fs.readdirSync(path.join(root, 'widgets'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch (e) { /* (none) */ }
  for (const id of ids) {
    const dir = path.join(root, 'widgets', id, 'app');
    if (!fs.existsSync(dir)) continue;
    const walk = (d, pre) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(path.join(d, e.name), pre + e.name + '/'); else add(`widgets/${id}/app/${pre}${e.name}`); } };
    walk(dir, '');
    if (!folders.has(id)) folders.set(id, new Set());
  }
  for (const rel of Object.keys(files)) if (files[rel] != null) add(rel);
  for (const [id, set] of folders) for (const f of Array.from(set)) if (!has(`widgets/${id}/app/${f}`)) set.delete(f);

  const problems = [];
  let list;
  try { list = apps(text('widgets/registry.js')); } catch (e) { return ['widgets/registry.js doesn’t run: ' + e.message]; }
  const appIds = new Set(list.map(w => w.id));
  for (const w of list) {
    const dir = `widgets/${w.id}/app/`;
    for (const [f, want] of [['index.html', page(w)], ['manifest.webmanifest', manifest(w)]]) {
      if (!has(dir + f)) problems.push(`${dir + f} is missing.`);
      else if (text(dir + f) !== want) problems.push(`${dir + f} isn’t what the registry gives.`);
    }
    for (const [f, , size] of PNGS) {
      if (!has(dir + f)) { problems.push(`${dir + f} is missing.`); continue; }
      const got = pngSize(bytes(dir + f));
      if (!got || got[0] !== size || got[1] !== size) problems.push(`${dir + f} isn’t a ${size} × ${size} PNG.`);
    }
    for (const f of folders.get(w.id) || []) if (!FILES.includes(f)) problems.push(`${dir + f} isn’t one of an app’s files.`);
  }
  for (const [id, set] of folders) if (!appIds.has(id) && set.size) problems.push(`widgets/${id}/app/ is there, but ${id} isn’t an app in the registry.`);
  return problems;
}

module.exports = { FILES, PNGS, apps, page, manifest, iconSVG, check };

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--check')) {
    const problems = check();
    if (problems.length) { for (const p of problems) console.log(p); console.log('Run node tools/apps.js.'); process.exit(1); }
    console.log('Every app’s folder is the registry’s.');
    return;
  }
  const list = apps(fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8'));
  for (const w of list) {
    const dir = path.join(ROOT, 'widgets', w.id, 'app');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(w));
    fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), manifest(w));
    console.log(`widgets/${w.id}/app/`);
  }
  if (args.includes('--no-png')) return;
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('No Playwright here, so the icons weren’t drawn. Run it again where Playwright is.'); process.exit(1); }
  const browser = await chromium.launch();
  try {
    const pg = await browser.newPage();
    for (const w of list) for (const [file, shape, size] of PNGS) {
      await pg.setViewportSize({ width: size, height: size });
      await pg.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${iconSVG(w, shape, size)}`);
      await pg.screenshot({ path: path.join(ROOT, 'widgets', w.id, 'app', file), omitBackground: true });
    }
  } finally { await browser.close(); }
  console.log(`Drew ${list.length * PNGS.length} icons.`);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
