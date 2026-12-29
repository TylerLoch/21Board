/*
 * What every suite shares: ok(), skip(), the page helpers, the fixtures, and the stand-in sites.
 * tests/run.js loads it, and each file in tests/suites/ takes the names it uses.
 */
'use strict';
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'output') + path.sep;
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.21board': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.icc': 'application/vnd.iccprofile', '.pdf': 'application/pdf' };

let fails = 0, passes = 0, skips = 0, SUITE = '';
// On GitHub, each failure is also an annotation, so it shows on the run's page.
const ghEscape = (x, prop) => {
  const s = String(x).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return prop ? s.replace(/:/g, '%3A').replace(/,/g, '%2C') : s;
};
// Only failures print, unless --verbose: a suite's checks pass by the hundred, and someone has to read the output.
const VERBOSE = process.argv.includes('--verbose');
// tests/run.js runs each suite in a store of its own. A check that comes after its suite ended was left waiting. If it
// fails, it fails in the suite running then, and names its own. A suite stopped for running too long has failed
// already, so its late checks don't count.
const RUNNING = new (require('async_hooks').AsyncLocalStorage)();
const lateFrom = () => { const s = RUNNING.getStore(); return s && s.done ? s : null; };
const ok = (cond, msg) => {
  const late = lateFrom();
  if (late && (late.stopped || cond)) return;
  if (late) msg = `late, after “${late.title}” ended: ${msg}`;
  if (cond) passes++; else fails++;
  if (!cond || VERBOSE) console.log((cond ? '  ✓ ' : '  ✗ FAIL ') + msg);
  if (!cond && process.env.GITHUB_ACTIONS) console.log(`::error title=${ghEscape(SUITE, true)}::${ghEscape(msg)}`);
};
// A check that can't run on this machine, such as one that needs Xvfb. It's counted apart. GitHub has all a suite
// needs, so there a skip fails.
const skip = why => {
  const late = lateFrom();
  if (late && late.stopped) return;
  if (process.env.GITHUB_ACTIONS) return ok(false, 'skipped: ' + why);
  if (late) why = `late, after “${late.title}” ended: ${why}`;
  skips++;
  console.log('  - skipped: ' + why);
};
let BASE;

// Most suites test window behavior on a board that is simply the screen at 100% (Settings →
// Board shape: Fill, size 100%), so window px are screen px. The 16:9 board has its own suite.
async function freeBoard(page) {
  await endWelcome(page);
  await page.evaluate(() => { window.__board21.setBoardShape('free'); window.__board21.setBoardScale(1); });
  await page.waitForTimeout(100);
}

// Settings, opened from the ▦ in that corner (left or right), with a path of groups open, each inside the one before
// it, such as ['about', 'code-license']. Settings starts with every group closed, and a control inside one can't be
// tapped until it is open. A group opens beside the column its row is in, one at a time: a group at the same level as
// an open one replaces it. The groups: 'saved' (This page → Windows), 'bg' (Appearance → Background), 'advanced', and
// the like. Settings already open on that side stays open, with what's open in it. After the last tap, it waits for
// that group's column to show and stop moving.
async function openSettings(p, groups = [], side = 'left') {
  if (!await p.locator(`#settings.open.${side}`).count()) {
    if (!await p.locator(`#panel.open.${side}`).count()) await p.click(`.picker-btn.${side}`);
    await p.click('.panel.open [data-ctl="settings"]');
    await p.waitForSelector('#settings.open');
  }
  const path = [].concat(groups);
  for (const g of path) {
    const b = p.locator(`#settings [data-act="group"][data-val="${g}"]`);
    if (await b.getAttribute('aria-expanded') !== 'true') await b.click();
  }
  if (path.length) await p.waitForFunction(g => { const d = document.getElementById('grp-' + g);
    return !!d && !d.hidden && d.getClientRects().length > 0 && !document.getElementById('settings').getAnimations({ subtree: true })
      .some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity); }, path[path.length - 1]);
}
// Settings and its columns, once nothing in them moves (a column sliding out or in, or fading in).
const settingsStill = p => p.waitForFunction(() => !document.getElementById('settings').getAnimations({ subtree: true })
  .some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime !== Infinity));

// Settings › Appearance › Theme ('light', 'dark' or 'system'), chosen as a teacher does, and Settings closed again.
async function setTheme(p, theme) {
  await openSettings(p);
  await p.click(`#settings [data-act="theme"][data-val="${theme}"]`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
}

// Lock, as a teacher does: Lock in the Widget Picker, then 'all' (Lock everything) or 'widgets' (Widgets still work).
// The notice that follows is closed with Escape, unless keep.
async function lockBoard(p, mode = 'widgets', side = 'left', keep = false) {
  if (!await p.locator(`#panel.open.${side}`).count()) await p.click(`.picker-btn.${side}`);
  await p.click('#panel.open [data-ctl="lock"]');
  await p.locator('#modal.open .btn', { hasText: mode === 'all' ? 'Lock everything' : 'Widgets still work' }).click();
  await p.waitForTimeout(300);
  if (!keep && await p.locator('.lock-notice:not(.out)').count()) {
    await p.keyboard.press('Escape');
    await p.waitForSelector('.lock-notice', { state: 'detached', timeout: 1000 });
  }
}
// Unlock from the keyboard: Enter on a padlock, then Unlock. (Holding one for 2 seconds is the Lock suites'.)
async function unlockBoard(p) {
  await p.locator('.lock-pad:not([hidden])').first().focus(); await p.keyboard.press('Enter');
  await p.locator('#modal.open .btn', { hasText: /^Unlock$/ }).click(); await p.waitForTimeout(300);
}

// Settings → Advanced → Clock in the corner, chosen as a teacher does ('on', 'off' or 'auto'), and Settings closed again.
// Auto, the default, shows the clock only in full screen: a test of what sits beside or under the clock turns it On.
async function setCornerClock(p, mode = 'on', side = 'left') {
  await openSettings(p, ['advanced'], side);
  await p.click(`#settings [data-act="clock"][data-val="${mode}"]`); await p.waitForTimeout(200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
}

// Renames the page shown, as a teacher does (‹ Page › → Rename this page…: Settings has no name field).
async function renamePage(p, name) {
  await p.evaluate(() => { window.__board21.pages.rename(); });
  await p.waitForSelector('#modal.open input'); await p.fill('#modal.open input', name);
  await p.click('#modal.open .btn.primary'); await p.waitForTimeout(250);
}

// Notes shows its text (with tappable links) until tapped; tap it, then type. A window just opened is waited for. Notes
// shows its text once the board has sent the note, and anything typed before then is lost.
async function fillNote(f, text) {
  await f.locator('#view:not(:empty), #t').filter({ visible: true }).first().waitFor();
  const v = f.locator('#view'); if (await v.isVisible()) await v.click();
  await f.locator('#t').fill(text);
}

// Pages for the widget dev window tests: a widget as an AI tool would make it, and stand-ins for how AI previews
// show it (fetch the code, then document.write it or open it as a blob: URL) on another origin than the page.
const DEV_WIDGET = sdk => `<!DOCTYPE html><html lang="en"><head><script src="${sdk}"></script>
<script type="application/json" id="board21-widget">{"id":"counter","name":"Counter","version":"1.0.0","window":{"width":320,"height":240,"minWidth":200,"minHeight":150,"aspectRatio":"4:3"}}</script>
<meta charset="utf-8"><title>Counter</title><style>html,body{margin:0;height:100%}body{display:grid;place-items:center;font:700 30vmin/1 system-ui;background:var(--b21-bg);color:var(--b21-text)}</style></head>
<body><div id="n">0</div><script>
window.__runs = (window.__runs || 0) + 1;
let st = { count: 0 };
Board21.ready().then(ctx => { st = Object.assign(st, ctx.data); document.getElementById('n').textContent = st.count;
  Board21.menu.set([{ id: 'add', label: 'Add one' }, { separator: true }, { label: 'Color', swatches: [{ id: 'red', label: 'Red', color: '#dc2626' }, { id: 'bad', label: 'Bad', color: 'red' }] }]); });
Board21.on('data', d => { st = Object.assign({ count: 0 }, d); document.getElementById('n').textContent = st.count; });
Board21.on('menu', id => { if (id === 'add') { st.count++; document.getElementById('n').textContent = st.count; Board21.save(st); } });
setTimeout(() => { throw new Error('boom from the widget'); }, 400);
</script></body></html>`;
// Every visit to /__dev/away.html: a page an uploaded widget tries to take its window to (on another site).
const AWAY = [];
const DEV_ROUTES = {
  '/__dev/away.html': q => { AWAY.push(q.toString()); return `<!doctype html><body>away<script>parent.postMessage({ b21: 1, type: 'hello' }, '*');</script>`; },
  // A page of this site that isn't the board: a Live sync suite takes a device there to leave the board and keep its
  // storage. Not counted in AWAY, which the Developer mode suite checks after the Live sync suites in its part.
  '/__dev/elsewhere.html': () => '<!doctype html><body>elsewhere',
  '/__dev/widget.html': () => DEV_WIDGET(BASE + 'sdk/board21.js'),
  '/__dev/late.html': () => DEV_WIDGET(BASE + 'sdk/board21.js').replace(/<script src="[^"]*board21\.js"><\/script>/, '').replace('<body>', `<body><script src="${BASE}sdk/board21.js"></script>`),
  '/__dev/quirks.html': () => DEV_WIDGET(BASE + 'sdk/board21.js').replace('<!DOCTYPE html>', ''),
  '/__dev/console.html': () => `<!DOCTYPE html><html><head><script src="${BASE}sdk/board21.js"></script><script>window.__seen = []; const o = console.error; console.error = function () { window.__seen.push(Array.from(arguments).join(' ')); return o.apply(console, arguments); }; Board21.ready().then(() => setTimeout(() => console.error('after ready'), 50));</script></head><body>console</body></html>`,
  '/__dev/shim-write.html': () => `<!doctype html><script>fetch('widget.html').then(r => r.text()).then(h => { document.open(); document.write(h); document.close(); });</script>`,
  '/__dev/shim-blob.html': () => `<!doctype html><script>fetch('widget.html').then(r => r.text()).then(h => location.replace(URL.createObjectURL(new Blob([h], { type: 'text/html' }))));</script>`,
  // A widget's page in a frame named as the board names one. Opened at localhost, it's another site's page around it.
  '/__dev/framed.html': () => `<!doctype html><iframe name="b21-board:notes:1" src="${BASE}widgets/notes/index.html" width="500" height="400"></iframe>`,
  // The page around the preview, on another origin (localhost vs 127.0.0.1), like gemini.google.com around its preview.
  '/__dev/top.html': q => `<!doctype html><body style="margin:0"><iframe src="${BASE.replace('127.0.0.1', 'localhost')}__dev/${q.get('s')}" sandbox="allow-scripts${q.get('opaque') ? '' : ' allow-same-origin'}" style="width:760px;height:560px;border:0"></iframe>`
};

// Board Sync tests (a shared Google Drive folder). Each "device" is its own browser profile; the folder each one picks is a
// folder in that browser's private file system, and deliver() brings chosen files from one device's folder to another's,
// as Google Drive would, leaving everything else there alone. (Wrapped in a plain object: this headless browser closes
// the page when it reads a saved folder handle back from IndexedDB, so the stand-in can't be saved and stays linked
// until the page closes. Real Chrome keeps the handle. After a reload, a test links the folder again.)
// A test can make the folder misbehave through window.__drive: {perm: 'prompt' | 'denied' (what Chrome answers
// when asked whether the folder may be used; asking for it from a tap then gives `grant`, if set), gone: true (the
// folder can't be found), readOnly: true (files can't be written), full: true (writing fails: no room), unreadable:
// [names of files that are listed but can't be read yet], noContent: {name: ms} (files whose size and date can be
// read, the date that long ago, but whose content can't yet), hang: [names] (reading them never settles), stamp:
// {name: {size, lastModified}} (the size and date a file shows, whatever its content: see deliver's sameStamp), slow:
// ms (the folder takes that long to list), failWrite: [names] (writing one fails once, as when the device sleeps),
// badDirs: [names] (folders that can't be opened or listed just now), denyWrite: [names] (writing them is refused, as
// Google Drive refuses someone who can only view the folder; window.__denied counts the tries)}. window.__writes: the
// name of each file 21Board writes, in order; window.__wrote: {name, bytes} for each, the bytes it wrote.
// The picker gives the folder named by window.__drive.pick: a path in the private file system, 'My Drive' or
// 'My Drive/21Board' (made if it isn't there; '21Board' when not set). pickFails: the name of the error the picker
// throws instead ('AbortError': the teacher cancelled). readOnly also stops new folders being made in it. mkdirFails:
// the name of the error that making a folder throws (one that isn't there yet), such as 'QuotaExceededError'.
// window.__picks: for each time the picker opened, whether it was from a tap (Chrome opens it only then).
const DRIVE_PICK = () => {
  const F = () => window.__drive || {};
  window.showDirectoryPicker = async () => {
    window.__picks = (window.__picks || []).concat([!!(navigator.userActivation && navigator.userActivation.isActive)]);
    if (F().pickFails) throw new DOMException('The user aborted a request.', F().pickFails);
    let real = await navigator.storage.getDirectory();
    for (const n of (F().pick || '21Board').split('/')) real = await real.getDirectoryHandle(n, { create: true });
    const gone = () => { if (F().gone) throw new DOMException('A requested file or directory could not be found at the time an operation was processed.', 'NotFoundError'); };
    const unread = () => { throw new DOMException('The requested file could not be read.', 'NotReadableError'); };
    const file = fh => ({ kind: 'file', name: fh.name,
      getFile: async () => {
        if ((F().hang || []).includes(fh.name)) return new Promise(() => {});
        if ((F().unreadable || []).includes(fh.name)) unread();
        const f = await fh.getFile(), age = (F().noContent || {})[fh.name], st = (F().stamp || {})[fh.name];
        if (st) return { size: st.size, lastModified: st.lastModified, text: () => f.text(), arrayBuffer: () => f.arrayBuffer(), slice: (a, b) => f.slice(a, b) };
        return age === undefined ? f : { size: f.size, lastModified: f.lastModified - age, text: async () => unread(), slice: () => ({ text: async () => unread() }) };
      },
      createWritable: async () => {
        if ((F().denyWrite || []).includes(fh.name)) { window.__denied = (window.__denied || 0) + 1; throw new DOMException('The request is not allowed by the user agent or the platform in the current context.', 'NotAllowedError'); }
        if (F().readOnly) throw new DOMException('An attempt was made to modify an object where modifications are not allowed.', 'NoModificationAllowedError');
        if (F().full) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
        if ((F().failWrite || []).includes(fh.name)) { window.__drive.failWrite = F().failWrite.filter(n => n !== fh.name); throw new DOMException('The device went to sleep.', 'AbortError'); }
        (window.__writes || (window.__writes = [])).push(fh.name);
        const w = await fh.createWritable(), e = { name: fh.name, bytes: 0 }, write = w.write.bind(w);
        (window.__wrote || (window.__wrote = [])).push(e);
        w.write = d => { e.bytes += typeof d === 'string' ? new TextEncoder().encode(d).length : d instanceof Blob ? d.size : (d && d.byteLength) || 0; return write(d); };
        return w;
      } });
    const bad = n => { if ((F().badDirs || []).includes(n)) throw new DOMException('The folder couldn’t be read just now.', 'NotReadableError'); };
    const dir = d => ({
      kind: 'directory', name: d.name, __d: d,
      isSameEntry: async o => !!(o && o.__d) && d.isSameEntry(o.__d),
      queryPermission: async () => F().perm || 'granted',
      requestPermission: async () => { if (F().perm && F().grant) window.__drive.perm = F().grant; return F().perm || 'granted'; },
      getFileHandle: async (n, o) => { gone(); return file(await d.getFileHandle(n, o)); },
      getDirectoryHandle: async (n, o) => {
        gone(); bad(n);
        if (o && o.create && F().readOnly) { try { return dir(await d.getDirectoryHandle(n)); } catch (e) { throw new DOMException('An attempt was made to modify an object where modifications are not allowed.', 'NoModificationAllowedError'); } }
        if (o && o.create && F().mkdirFails) { try { return dir(await d.getDirectoryHandle(n)); } catch (e) { throw new DOMException('The folder couldn’t be made.', F().mkdirFails); } }
        return dir(await d.getDirectoryHandle(n, o));
      },
      removeEntry: (n, o) => d.removeEntry(n, o),
      entries: async function* () { gone(); bad(d.name); if (F().slow) await new Promise(r => setTimeout(r, F().slow)); for await (const [n, h] of d.entries()) yield [n, h.kind === 'file' ? file(h) : dir(h)]; }
    });
    return dir(real);
  };
};
// Each device's own clock: Date.now() and new Date() shifted by localStorage 'test-clock' (ms), which a test changes
// with setClock, also during a test (a clock changed mid-session, or days passing for a device away).
const CLOCK = () => {
  const real = Date.now.bind(Date), D = Date;
  const off = () => { try { return +localStorage.getItem('test-clock') || 0; } catch (e) { return 0; } };
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(real() + off()); } static now() { return real() + off(); } };
};
const setClock = (p, ms) => p.evaluate(ms => localStorage.setItem('test-clock', String(ms)), ms);
async function driveDevice(browser) { const c = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await c.addInitScript(DRIVE_PICK); await c.addInitScript(CLOCK); const p = await c.newPage(); return { c, p }; }
// The files in a folder of a device's private file system, at a path such as '21Board/Board history': {name: its text},
// or its bytes in base64 (b64). The folder is made if it isn't there (make), or else the answer is null.
// While the page writes a file, Chrome lists a swap file beside it, name.crswap, and the file keeps what it had until the
// write ends. A new file is empty until then. The swap file is left out: it is gone once the write ends, and reading it
// then throws NotFoundError. A file that can't be read for a moment is read again. One removed meanwhile is left out.
const readDir = (p, at, { b64 = false, make = true } = {}) => p.evaluate(async ([at, b64, make]) => {
  let d = await navigator.storage.getDirectory();
  try { for (const n of at.split('/')) d = await d.getDirectoryHandle(n, { create: make }); } catch (e) { if (make) throw e; return null; }
  const out = {};
  for await (const [n, h] of d.entries()) {
    if (h.kind !== 'file' || n.endsWith('.crswap')) continue;
    for (let i = 0; ; i++) {
      try {
        const f = await h.getFile();
        if (!b64) out[n] = await f.text();
        else {
          const b = new Uint8Array(await f.arrayBuffer());
          let s = '';
          for (let j = 0; j < b.length; j += 0x8000) s += String.fromCharCode.apply(null, b.subarray(j, j + 0x8000));
          out[n] = btoa(s);
        }
        break;
      } catch (e) { if (e.name === 'NotFoundError') break; if (i > 8) throw e; await new Promise(r => setTimeout(r, 100)); }
    }
  }
  return out;
}, [at, b64, make]);
const readFolder = p => readDir(p, '21Board');
// One file's text in a device's folder (null: not there), and a file written there (an older revision arriving, say).
const fileText = async (p, name) => (await readFolder(p))[name] ?? null;
const putText = (p, name, text) => p.evaluate(async ([name, text]) => {
  const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board', { create: true });
  if (text === null) { try { await d.removeEntry(name); } catch (e) { /* not there */ } return; }
  const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(text); await w.close();
}, [name, text]);
// The "Photos" subfolder of the shared folder (or "Photos (1)"…): {name: its bytes, in base64} (null: there is none).
const readPhotos = (p, sub = 'Photos') => readDir(p, `21Board/${sub}`, { b64: true, make: false });
// Photos added to the other device's Photos (files it has stay; files that differ are written).
const addPhotos = (p, files, sub = 'Photos') => p.evaluate(async ([files, sub]) => {
  const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board', { create: true })).getDirectoryHandle(sub, { create: true });
  for (const [n, b64] of Object.entries(files)) { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); }
}, [files || {}, sub]);
// The name of a device's own file in the folder (link:sync.file), and its device key.
const ownFile = p => p.evaluate(() => (window.__board21.link.sync || {}).file || null);
// Google Drive bringing files from one device's folder to another's: by default from's own device file (and its photos),
// anything else in to's folder left alone. Order is up to the test (out-of-order delivery is just another order).
// files: these names instead. as: under another name (a conflict copy, "… (1).21board"). cut: only that share of the
// bytes (half-delivered). mix: the first half of the new file with the second half of the one there. photos: false: not
// yet. removed: names removed in from's folder, removed in to's too. sameStamp: new content, with the size and date the
// file there had.
const deliver = async (from, to, opts = {}) => {
  const src = await readFolder(from), names = opts.files || [await ownFile(from)].filter(Boolean);
  for (const name of names) {
    let text = src[name];
    if (text === undefined) continue;
    const target = opts.as || name, old = await fileText(to, target);
    if (opts.cut) text = text.slice(0, Math.floor(text.length * opts.cut));
    if (opts.mix) { const half = Math.floor(text.length / 2); text = text.slice(0, half) + (old || '').slice(half); }
    const seen = opts.sameStamp && old !== null ? await to.evaluate(async n => { const f = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board')).getFileHandle(n)).getFile(); return { size: f.size, lastModified: f.lastModified }; }, target) : null;
    await putText(to, target, text);
    if (seen) await to.evaluate(([n, st]) => { window.__drive = Object.assign({}, window.__drive, { stamp: Object.assign({}, (window.__drive || {}).stamp, { [n]: st }) }); }, [target, seen]);
  }
  for (const n of opts.removed || []) await putText(to, n, null);
  if (opts.photos !== false) { const ph = await readPhotos(from); if (ph) await addPhotos(to, ph); }
};
// A second "Photos (1)" folder beside "Photos", with the photos moved into it (Google Drive made it on a device that
// made "Photos" before the other device's arrived). to: another folder to move them to.
const dupFolder = (p, name = 'Photos', to = name + ' (1)') => p.evaluate(async ([name, to]) => {
  const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board', { create: true });
  const a = await root.getDirectoryHandle(name, { create: true }), b = await root.getDirectoryHandle(to, { create: true });
  for await (const [n, h] of a.entries()) { if (h.kind !== 'file') continue; const w = await (await b.getFileHandle(n, { create: true })).createWritable(); await w.write(await (await h.getFile()).arrayBuffer()); await w.close(); await a.removeEntry(n); }
}, [name, to]);
// Puts files and folders in a folder of the private file system (a path, as __drive.pick has it): {name: text},
// or {name: {}} for a folder (its own {name: …} inside it). Returns every name in the folder afterwards.
const seedFolder = (p, at, items = {}) => p.evaluate(async ([at, items]) => {
  let d = await navigator.storage.getDirectory();
  for (const n of at.split('/')) d = await d.getDirectoryHandle(n, { create: true });
  const put = async (d, items) => {
    for (const [n, v] of Object.entries(items)) {
      if (typeof v === 'string') { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(v); await w.close(); }
      else await put(await d.getDirectoryHandle(n, { create: true }), v);
    }
  };
  await put(d, items);
  const names = [];
  for await (const [n] of d.entries()) names.push(n);
  return names.sort();
}, [at, items]);
// Board Sync, from Settings (open): Set up…, the first step's tile (first: 'new', Make a 21Board folder; 'have', Already
// have a folder), Choose folder… (the folder __drive.pick names), the last step, then Done.
const setUpSync = async (p, first = 'new') => {
  await p.click('#settings [data-act="link-setup"]');
  await setupStep(p, 'start');
  await p.locator('#sync-setup .ss-tile', { hasText: first === 'have' ? 'Already have a folder' : 'Make a 21Board folder' }).click();
  await p.locator('#sync-setup .ss-foot .btn', { hasText: 'Choose folder…' }).click();
  await setupStep(p, 'done');
  await p.locator('#sync-setup .ss-foot .btn', { hasText: 'Done' }).click();
  await p.waitForTimeout(300);
};
// Set-up (board.js SetupUI) on a step: 'start', 'pick', 'picking', 'q', 'look' or 'done'. And all the words it shows.
const setupStep = (p, step, ms = 20000) => p.waitForSelector(`#sync-setup.open[data-step="${step}"]`, { timeout: ms });
const setupSaid = async p => (await p.locator('#sync-setup.open').count()) ? (await p.locator('#sync-setup .ss-card').innerText()).replace(/\s+/g, ' ').trim() : '';
// Short waits for Board Sync (Link.waits), and a device named label, linked to its folder without the dialogs (as
// Settings › Board Sync › Set up… does once the folder is picked). Resolves once the first round is done.
const SHORT = { quiet: 300, max: 1500, gap: 600, retry: 1500, idle: 2500, arrive: 2500, hold: 2500, reread: 600, read: 3000, round: 8000, toast: 1000, busy: 800, focus: 2000 };
const syncWaits = (p, w = {}) => p.evaluate(w => Object.assign(window.__board21.link.waits, w), Object.assign({}, SHORT, w));
const nameDevice = (p, label) => p.evaluate(label => { const l = window.__board21.link; l.saveState({ device: Object.assign({}, l.device(), { label }) }); }, label);
const linkFolder = async (p, label, w) => {
  if (label) await nameDevice(p, label);
  await syncWaits(p, w);
  return p.evaluate(async () => {
    const l = window.__board21.link, got = await l.choose();
    // (Until the first round is done: a take shows the folder's board first, then the next round removes this device's first page.)
    for (let i = 0; i < 300 && (l.running || l.timers.full || window.__board21.pages.busy || (l.sync && l.sync.mode && l.sync.mode !== 'wait')); i++) await new Promise(r => setTimeout(r, 50));
    return got;
  });
};
// Runs a full round now (a look at the folder that found something), and waits for it.
const syncNow = p => p.evaluate(async () => { const l = window.__board21.link; await l.round('full'); for (let i = 0; i < 300 && (l.running || l.timers.full || l.timers.send); i++) await new Promise(r => setTimeout(r, 50)); });
// The board a device shows, to compare devices: pages by uid (not deleted), each with its name, look, size and photo, and
// its windows by wid (stored, or widgetId@createdAt) with their place (at scale 1, rounded), open, content and settings.
// Never the device's own page ids, window numbers or stacking.
const shownBoard = p => p.evaluate(async () => {
  const recs = await window.__board21.store.getAll(), by = new Map(recs.map(r => [r.key, r])), st = (by.get('settings') || {}).value || {};
  const gone = new Set((st.deletedBoards || []).map(Number)), out = {};
  for (const r of recs) {
    const m = /^board:(\d+)$/.exec(r.key);
    if (!m || gone.has(+m[1]) || !r.value) continue;
    const b = +m[1], v = r.value, sc = v.scale || 0.8, bg = (by.get(`media:${b}:background`) || {}).value;
    const page = out[v.uid] = { name: v.name, color: (v.background || {}).color || null, scale: sc, shape: v.shape || '16:9', photo: bg ? `${bg.addedAt}-${bg.bytes}` : null, wins: {} };
    for (const x of recs) {
      const k = /^inst:(\d+):([^:]+):(\d+)$/.exec(x.key);
      if (!k || +k[1] !== b || !x.value) continue;
      const i = x.value, wid = i.wid || `${k[2]}@${i.createdAt}`, R = i.rect || {}, d = (by.get(`data:${b}:${k[2]}:${k[3]}`) || {}).value, c = (by.get(`conf:${b}:${k[2]}:${k[3]}`) || {}).value;
      page.wins[wid] = { widgetId: k[2], open: !!i.open, rect: [R.x * sc, R.y * sc, R.w * sc].map(Math.round).join(','), data: d === undefined ? null : d, conf: c === undefined ? null : c };
    }
  }
  return out;
});
const sorted = v => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])])) : v;
const sameBoards = async (...ps) => { const all = (await Promise.all(ps.map(shownBoard))).map(b => JSON.stringify(sorted(b))); return all.every(b => b === all[0]); };
// Every text typed (in Notes) is in some window of the board.
const notesText = async p => Object.values(await shownBoard(p)).flatMap(pg => Object.values(pg.wins).map(w => (w.data && w.data.text) || '')).join('\n');
// The ledger lost (the database thrown away under an open board; Erase does it on purpose).
const loseLedger = p => p.evaluate(() => window.__board21.store.tx('readwrite', s => { s.delete(IDBKeyRange.bound('link:mine-', 'link:mine-\uffff')); s.delete('link:sync'); }));
// Types in a Notes window (by its ikey), as a teacher does, then leaves it and waits until it is no longer busy (Link.waits.busy). (A
// round landing between the tap and the typing can show the note's text again: tried again then.)
const typeNote = async (p, ik, text) => {
  const f = p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
  // (a teacher starts typing a moment after a merge changed the note, not within Link.waits.race: a save that soon
  // counts as one made without the merge, see scenario 48)
  await p.evaluate(async ik => { const W = window.__board21, r = W.raced.recent.get(`data:${W.state.boardId}:${ik}`); if (r && r.until > performance.now()) await new Promise(res => setTimeout(res, r.until - performance.now() + 50)); }, ik);
  for (let i = 0; ; i++) {
    try { if (await f.locator('#view').isVisible()) await f.locator('#view').click({ timeout: 3000 }); await f.locator('#t').fill(text, { timeout: 3000 }); break; }
    catch (e) { if (i > 3) throw e; await p.waitForTimeout(400); }
  }
  await p.evaluate(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') a.blur(); });   // (a window with the keyboard stays busy longer: Link.waits.focus)
  await p.waitForTimeout(1000);
};
// A Notes window with this text on the page shown (returns its ikey).
const addNote = async (p, text) => {
  const ik = await p.evaluate(async () => { const before = new Set(window.__board21.state.insts.keys()); window.__board21.openWidget('notes'); await new Promise(r => setTimeout(r, 900)); return Array.from(window.__board21.state.insts.keys()).find(k => !before.has(k)); });
  if (text !== undefined) await fillNote(p.frameLocator(`.win[data-ikey="${ik}"] iframe`), text);
  await p.waitForTimeout(300);
  return ik;
};
const noteOf = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#t').inputValue();
// A window of this widget on the page shown (returns its ikey).
// It waits for the window's fonts too (fontsIn), unless { fonts: false }.
const addWin = async (p, id, { fonts = true } = {}) => {
  const ik = await p.evaluate(async id => { const before = new Set(window.__board21.state.insts.keys()); window.__board21.openWidget(id); await new Promise(r => setTimeout(r, 900)); return Array.from(window.__board21.state.insts.keys()).find(k => !before.has(k)); }, id);
  if (fonts && ik) {
    const el = await p.$(`.win[data-ikey="${ik}"] iframe`), f = el && await el.contentFrame();
    if (f && new URL(f.url(), p.url()).origin === new URL(p.url()).origin) await fontsIn(f);
  }
  return ik;
};
// The windows a device has (on pages not deleted), from its records: {uid, b, wid, ikey, widgetId, open, z, copyOf, data, rect}.
const winList = p => p.evaluate(async () => {
  const recs = await window.__board21.store.getAll(), by = new Map(recs.map(r => [r.key, r])), st = (by.get('settings') || {}).value || {};
  const gone = new Set((st.deletedBoards || []).map(Number)), out = [];
  for (const r of recs) {
    const k = /^inst:(\d+):([^:]+):(\d+)$/.exec(r.key), bd = k && by.get('board:' + k[1]);
    if (!k || gone.has(+k[1]) || !r.value || !bd) continue;
    const d = by.get(`data:${k[1]}:${k[2]}:${k[3]}`);
    out.push({ uid: bd.value.uid, b: +k[1], wid: r.value.wid, ikey: `${k[2]}:${k[3]}`, widgetId: k[2], open: !!r.value.open, z: r.value.z, copyOf: r.value.copyOf || null, data: d ? d.value : null, rect: r.value.rect });
  }
  return out;
});
const copiesOf = async p => (await winList(p)).filter(x => x.copyOf);
// The window with this wid on the page shown: its ikey there (window numbers differ between devices).
const ikOf = (p, wid) => p.evaluate(wid => { for (const [k, i] of window.__board21.state.insts) if (i.wid === wid) return k; return null; }, wid);
// Content saved for a window on the page shown, as its widget saves it (Writer); then it is no longer busy.
const saveData = async (p, ik, value) => { await p.evaluate(([ik, v]) => { const B = window.__board21; return B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', v); }, [ik, value]); await p.waitForTimeout(1000); };
// A device for the Board Sync suites: its own browser profile, named label, with short waits; page errors go to errors.
const syncDev = async (browser, label, errors, w) => { const d = await driveDevice(browser); d.p.on('pageerror', e => errors.push(label + ': ' + e.message)); await d.p.goto(BASE); await boardUp(d.p); await nameDevice(d.p, label); await syncWaits(d.p, w); return d; };
// Every device's file to every other device, with a round on each, twice (so everything has gone both ways).
const exchange = async (...ds) => { for (let k = 0; k < 2; k++) for (const a of ds) { for (const b of ds) if (a !== b) await deliver(b.p, a.p); await syncNow(a.p); } };
// The device file of a device (its sync block, parsed), as it is in its own folder.
const ownJSON = async p => { const n = await ownFile(p); const t = n && await fileText(p, n); return t ? JSON.parse(t) : null; };
// Every toast text a device shows from now on, also those updated in place or gone again (heard() reads them).
const hear = p => p.evaluate(() => { window.__heard = []; const t = document.getElementById('toasts'); new MutationObserver(() => { for (const s of t.querySelectorAll('.toast span')) if (window.__heard[window.__heard.length - 1] !== s.textContent && !window.__heard.includes(s.textContent)) window.__heard.push(s.textContent); }).observe(t, { childList: true, subtree: true, characterData: true }); });
const heard = p => p.evaluate(() => window.__heard || []);
// Waits (up to ms) until fn, run here, answers true; false if it never does.
const eventually = async (fn, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 150))) if (await fn().catch(() => false)) return true; return false; };
// The "Board history" subfolder of the shared folder.
const readHistory = p => readDir(p, '21Board/Board history');
const writeHistory = (p, files) => p.evaluate(async files => {
  const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('21Board', { create: true })).getDirectoryHandle('Board history', { create: true });
  for (const [n, t] of Object.entries(files)) { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }
}, files);
// The notes about the files as 2026.11.18-12 wrote them: "About this folder.txt", and "About these files.txt" in "Board history".
const OLD_NOTE = ['21Board keeps your board here for Board Sync. Your devices share it through Google Drive.', '',
  'Each device keeps its own copy of the whole board here, named after the device, such as', '"21Board (laptop) [k3j9].21board". 21Board combines them, so every device shows the same',
  'board. Each file is a full backup. Open one with Import in 21Board.', '',
  '- To add a device, open 21Board on it, go to Settings > Board Sync > Set up and pick this', '  folder. Everyone who uses this folder shares one board.',
  '- To work on a board with a co-teacher, share this folder with them as an Editor. They add a', '  shortcut to it in their My Drive, then pick it when they set up Board Sync.',
  '- Don’t edit, rename or move these files. 21Board deletes an unlinked device’s file two', '  months later.',
  '- The "Photos" folder holds the background photos, one copy of each. The board files only', '  name them. To give someone a board, use Export in 21Board.',
  '- The "Board history" folder holds earlier versions of your pages, about one an hour. Open one', '  from 21Board > Settings > Board history, or with Import.',
  '- These files can include student names and class photos. Share this folder only with people', '  who should see them.', ''].join('\r\n');
const OLD_HIST_NOTE = ['Earlier versions of your 21Board boards, to go back to after a big change or a device reset.', '',
  '- To go back, open 21Board > Settings > Board history and look under "In your Google Drive', '  folder" at the bottom. Or open a file with Import.',
  '- 21Board keeps about one copy an hour, then one a day, then one a week, and removes the rest.', '  Files whose names end in "saved" are ones you saved. 21Board never removes them.',
  '- These copies leave out the background photo.', '- They can include student names. Share this folder only with people who should see them.', ''].join('\r\n');

// Storage failures, for the "When storage fails" suite. The ones that must be in place before board.js starts
// are switched on through localStorage: {open: n (the first n tries fail) | 'blocked' | 'hang', read: n | 'all',
// readKey: a record that can't be read, or a list of them}. Saves fail while window.__failPut is 'quota', 'disk' or 'unnamed', or
// for one record only ('key:<record key>'); reads fail in one tab only while its window.__failRead is set.
const STORAGE_FAULTS = () => {
  const cfg = () => { try { return JSON.parse(localStorage.getItem('test-faults') || '{}'); } catch (e) { return {}; } };
  const F = IDBFactory.prototype, O = IDBObjectStore.prototype;
  const raw = window.__idbRaw = { open: F.open, getAll: O.getAll, getAllKeys: O.getAllKeys, get: O.get, put: O.put };
  let opens = 0, reads = 0;
  F.open = function (name) {
    const c = cfg();
    if (name === '21Board' && c.open) {
      if (c.open === 'blocked') throw new DOMException('The user denied permission to access the database.', 'UnknownError');
      if (c.open === 'hang') return {};   // a request that never answers
      if (++opens <= c.open) throw new DOMException('Internal error opening backing store for indexedDB.open.', 'UnknownError');
    }
    return raw.open.apply(this, arguments);
  };
  const reading = s => s.name === 'records' && s.transaction.mode === 'readonly';   // (the page reading its board)
  O.getAll = function () { const r = raw.getAll.apply(this, arguments), c = cfg(); if (reading(this) && (c.read === 'all' || window.__failRead || c.readKey || reads++ < c.read)) this.transaction.abort(); return r; };
  O.getAllKeys = function () { const r = raw.getAllKeys.apply(this, arguments); if (reading(this) && (cfg().read === 'all' || window.__failRead)) this.transaction.abort(); return r; };
  O.get = function (key) { const r = raw.get.apply(this, arguments), c = cfg(); if (reading(this) && (c.read === 'all' || window.__failRead || [].concat(c.readKey).includes(key))) this.transaction.abort(); return r; };
  O.put = function (rec) {
    const f = this.name === 'records' && window.__failPut;
    if (f && f.startsWith('key:') && rec.key !== f.slice(4)) return raw.put.apply(this, arguments);
    if (f === 'quota') throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    if (f === 'disk') throw new DOMException('Failed to write blobs (IOError)', 'DataError');
    if (f) throw new Error('');
    return raw.put.apply(this, arguments);
  };
};
// Every stored record of the board, read straight from IndexedDB (past the faults and the page's own code).
const storedRecords = page => page.evaluate(() => new Promise((res, rej) => {
  const o = window.__idbRaw.open.call(indexedDB, '21Board');
  o.onerror = () => rej(o.error);
  o.onsuccess = () => { const q = window.__idbRaw.getAll.call(o.result.transaction('records').objectStore('records')); q.onsuccess = () => { o.result.close(); res(Object.fromEntries(q.result.map(r => [r.key, r.value]))); }; q.onerror = () => rej(q.error); };
}));

// Releases of 21Board at their own addresses (BASE + '__site/<name>/'), for the update tests: the repo's files
// with some of them changed, stamped by tools/release.js as a real release is. deploy() under the same name
// again is the next release on that server. Options: version (VERSION in sw.js); change {file: text => text};
// stamp: false (the changed files go up over the release that is there, with no new stamp: the mistake the
// stamp is there to catch); sw (another sw.js altogether: the one from before builds). Each site also has
// asked (every file requested) and fault {file: res => ...}: answer it and return true, or wait and return
// nothing (the file is then served as usual).
const release = require(path.join(ROOT, 'tools', 'release.js'));
// The words a built-in widget shows in a window's language, from its words.js through the SDK's own engine:
// wordsOf('timer', 'ru').t('minus'), and .table, the file's table. A check compares a page with these, so it holds no
// words of its own and a reviewer's edit to a words file never breaks it. A widget whose page loads the picture cards
// (widgets/cards.js) gets their words too.
const wordsTool = require(path.join(ROOT, 'tools', 'words.js'));
const wordsOf = (id, lang) => {
  const file = `widgets/${id}/words.js`, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const w = wordsTool.loadRegion(read('sdk/board21.js')).create({ lang: () => lang }), table = wordsTool.parse(file, read(file));
  w.add(table);
  if (wordsTool.parseCards && /<script src="\.\.\/cards\.js"><\/script>/.test(read(`widgets/${id}/index.html`))) w.add(wordsTool.parseCards('widgets/cards.js', read('widgets/cards.js')));
  return Object.assign(w, { table });
};
// The picture cards (widgets/cards.js), as the file lists them: { key, word, pic, group, min, only, en, es, ru, uk }.
const pictureCards = () => wordsTool.cards('widgets/cards.js', fs.readFileSync(path.join(ROOT, 'widgets', 'cards.js'), 'utf8'));
// Does the release stamp in sw.js, board.js and index.html match the files? (A device saves its offline copy only if it does.)
const stamped = () => { try { require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools', 'release.js'), '--check'], { stdio: 'pipe' }); return true; } catch (e) { return false; } };
const STAMPED = 'the release stamp matches the files (after changing a file the app ships: node tools/release.js)';
const SITES = {};
function deploy(name, { version, change = {}, stamp = true, sw } = {}) {
  const was = SITES[name] || { files: {}, asked: [], fault: {} };
  const read = f => {
    let t = (!stamp && was.files[f]) || fs.readFileSync(path.join(ROOT, f));
    if (f === 'sw.js' && version) t = Buffer.from(String(t).replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`));
    return change[f] ? Buffer.from(change[f](String(t))) : t;
  };
  const files = stamp ? {} : Object.assign({}, was.files);
  for (const f of Object.keys(change)) files[f] = read(f);
  let build = was.build;
  if (stamp) { const r = release.stamp(read); for (const f in r.out) files[f] = Buffer.from(r.out[f]); build = r.build; }
  if (sw) files['sw.js'] = Buffer.from(sw);
  return (SITES[name] = { files, build, asked: was.asked, fault: was.fault });
}
// The update timings (board.js section 15, window.__board21.updateWaits), set in every tab of a context as the board
// starts: ctx.addInitScript(UPDATE_WAITS, { old: 0 }) counts every tab as open 3 days or more, so a new version says so
// as soon as it downloads. sessionStorage["test-waits"] (JSON) adds to them in one tab, from its next start.
const UPDATE_WAITS = w => {
  if (window.top !== window) return;
  try { Object.assign(w, JSON.parse(sessionStorage.getItem('test-waits') || '{}')); } catch (e) { /* none */ }
  let b;
  Object.defineProperty(window, '__board21', { configurable: true, enumerable: true, get: () => b, set: v => { b = v; if (v && v.updateWaits) Object.assign(v.updateWaits, w); } });
};
// A release that can be told apart: its board.js, page, Chance widget and SDK each carry its name.
const marked = v => ({
  'board.js': t => `window.__rel = '${v}';\n` + t.replace(/^window\.__rel = '[^']*';\n/, ''),
  'index.html': t => t.replace(/<body[^>]*>/, `<body data-rel="${v}">`),
  'widgets/dice/index.html': t => t.replace(/<head>(<meta name="rel"[^>]*>)?/, `<head><meta name="rel" content="${v}">`),
  'sdk/board21.js': t => t.replace(/\nwindow\.__sdkRel = '[^']*';\n$/, '') + `\nwindow.__sdkRel = '${v}';\n`
});
// Which release each part of a tab is from: "script page widget sdk" (the last two from its open Chance window).
const parts = async page => {
  const top = await page.evaluate(() => [window.__rel, document.body.dataset.rel]);
  const dice = page.frameLocator('.win[data-ikey="dice:1"] iframe').locator('html');
  const inside = await page.locator('.win[data-ikey="dice:1"]').count() ? await dice.evaluate(() => [(document.querySelector('meta[name="rel"]') || {}).content, window.__sdkRel]) : [];
  return top.concat(inside).join(' ');
};
const updateCheck = page => page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true, () => false));
// The board is up, and its fonts have loaded (fontsIn), unless { fonts: false }. A fresh test board is a brand-new
// device, which opens with the welcome (board.js Welcome): boardUp ends it (endWelcome), as a device from before it
// never shows it. The suites that test the welcome pass { welcome: true }.
const boardUp = async (page, { fonts = true, welcome = false } = {}) => {
  await page.waitForFunction(() => window.__board21 && window.__board21.store.loaded && !document.getElementById('startup'), null, { timeout: 20000 });
  if (!welcome) await endWelcome(page);
  if (fonts) await fontsIn(page);
};
// The welcome on a brand-new board, ended as if the teacher had chosen (no keyboard moves). Nothing if it isn't up.
const endWelcome = page => page.evaluate(() => { const W = window.__board21 && window.__board21.welcome; if (W && W.on) W.done('skip'); });
// A page or frame's fonts loaded, for at most 2 s. Polled from Node, so it still works under page.clock.
const fontsIn = f => f.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 2000, polling: 100 }).catch(() => {});

// The Video Player suites never reach YouTube, Google Drive, Google Slides, or Vimeo: their sites answer with a stand-in page
// (stubVideos) that notes each address asked for (yt.hits) and keeps the Referer the site would see (window.__ref in its
// frame). YouTube's oEmbed and Vimeo's, where the widget asks for a video's title, answer as theirs do (JSON, the asking
// site allowed), from yt.titles (YouTube's, by id) and yt.vimeo (Vimeo's, by its number, or "number/hash" for an
// unlisted video): a video's title, or { status } (404: a private or removed video), { abort: true } (no connection to
// it, as when a school's filter blocks it), { hang: true } (no answer), { json } or { body } (an answer of another
// shape); any video not in it gets 404. Each request is noted in yt.asked: { source, id, url, cookie, origin, referer }.
const VID = 'dQw4w9WgXcQ', VID2 = 'aqz-KE-bpKQ';
const YT_TITLES = { [VID]: 'Rick Astley - Never Gonna Give You Up (Official Music Video)', [VID2]: 'Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film',
  'M7lc1UVf-VE': 'YouTube Developers Live: Embedded Web Player Customization',
  // (a teacher's week of videos, for the History of five)
  'w4tErCyc1e0': 'The Water Cycle for Kids: Evaporation, Condensation and Precipitation', 'mU1t1pl1c8n': 'Multiplication Song: The 3 Times Table',
  'pLaNtsGr0w5': 'How Do Plants Grow? | Science for Kids', 'S0larSyst3m': 'The Solar System Song | Planets for Kids', 'r3adAl0udPd': 'Read Aloud: A Rainy Day at the Pond',
  'fR4ct10nsK1': 'Fractions for Kids | Halves, Thirds and Quarters' };
// Their labels in the History (a long title shortened at a word, with …; a start time after it).
const YT_LABEL = { [VID]: 'Rick Astley - Never Gonna Give You Up…', [VID2]: 'Big Buck Bunny 60fps 4K - Official Blender…', 'M7lc1UVf-VE': 'YouTube Developers Live: Embedded Web Player…',
  'w4tErCyc1e0': 'The Water Cycle for Kids: Evaporation…', 'mU1t1pl1c8n': 'Multiplication Song: The 3 Times Table', 'pLaNtsGr0w5': 'How Do Plants Grow? | Science for Kids',
  'S0larSyst3m': 'The Solar System Song | Planets for Kids', 'r3adAl0udPd': 'Read Aloud: A Rainy Day at the Pond', 'fR4ct10nsK1': 'Fractions for Kids | Halves, Thirds and Quarters' };
const OEMBED = id => `https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}&format=json`;
// The address YouTube's frame gets: more is a start time, such as '&start=90'; cc the window's language while Show
// captions is on (as it is at first), or '' with it off.
const EMBED = (id, more = '', cc = 'en') => `https://www.youtube.com/embed/${id}?rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(new URL(BASE).origin)}${more}${cc ? '&cc_load_policy=1&cc_lang_pref=' + cc : ''}`;
// What YouTube's Share › Embed gives for a video, and for a playlist ("videoseries" is no video's id).
const EMBED_CODE = `<iframe width="560" height="315" src="https://www.youtube.com/embed/${VID}?si=AbCdEf123" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
const PLAYLIST_EMBED = 'https://www.youtube.com/embed/videoseries?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG';
// Google Drive and Vimeo: files and videos for the Video Player suites (made-up ids of the right shapes: a Drive file's
// 33 characters today and 28 for an older one, with a resource key; Vimeo's numbers, and an unlisted video's hash).
const D1 = '1Fq7nZ0yXc9vB8mN2lK3jH4gF5dS6aP7o', D2 = '0B9xY8wV7uT6sR5qP4oN3mL2kJ1i', RK = '0-AbCdEfGhIjKlMnOpQrStUv';
const V1 = '76979871', V2 = '1084537', VH = '8272103f6e';
const VIMEO_TITLES = { [V1]: 'The New Vimeo Player (You Know, For Videos)', [`${V2}/${VH}`]: 'Big Buck Bunny, Our Class Copy',
  '148751763': 'Volcanoes 101 | National Geographic Education', '22439234': 'The Mountain' };
const DRIVE_EMBED = (id, key) => `https://drive.google.com/file/d/${id}/preview${key ? '?resourcekey=' + key : ''}`;
// (Vimeo's: cc as EMBED's, before any start time.)
const VIMEO_EMBED = (id, hash, start, cc = 'en') => `https://player.vimeo.com/video/${id}?${hash ? 'h=' + hash + '&' : ''}dnt=1&title=0&byline=0&portrait=0${cc ? '&texttrack=' + cc : ''}${start ? '#t=' + start + 's' : ''}`;
const VIMEO_OEMBED = (id, hash) => `https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + id + (hash ? '/' + hash : ''))}`;
// Where Open in Google Drive and Open in Vimeo go.
const DRIVE_OPEN = (id, key) => `https://drive.google.com/file/d/${id}/view${key ? '?resourcekey=' + key : ''}`;
const VIMEO_OPEN = (id, hash, start) => `https://vimeo.com/${id}${hash ? '/' + hash : ''}${start ? '#t=' + start + 's' : ''}`;
// A Drive file's label in the History (Drive gives no title without signing in): "Google Drive" and its id's end.
const DRIVE_LABEL = id => `Google Drive ${id.slice(-6)}`;
// Google Slides for the Player suites: made-up deck ids of 44 characters (S1, S2, and SE, whose own id starts with "e"),
// and a published one (SP: "2PACX-1v" and 78 more).
const S1 = '1qR7xYc2kLmN0pR5sT8vWzA3bD6eF9gJ4K-_uOiEaBcd', S2 = '1Zp4QwErTyUiOp_aSdFgHjKlZxCvBnM-12345q7Lm9Xs', SE = 'eW3rT5yU7iO9pA1sD3fG5hJ7kL9zX1cV3bN5mQ7wE9rT';
const SP = '2PACX-1vRk3xVq9mT1bW5nY8cH2jL6pD0fG4sZ7aE3uK9oI1wQ5rT8yU2vB6nM0xC4zL7hJ1gF5dS9aP3qW6eR';
// The address a deck's frame gets, with the window's settings; where Open in Google Slides goes; its History label.
// (The toolbar is on unless toolbar is false.)
const SLIDES_EMBED = (id, { published, slide, advance, loop, seconds = 5, toolbar = true } = {}) =>
  `https://docs.google.com/presentation/d/${published ? 'e/' : ''}${id}/embed?start=${!!advance}&loop=${!!loop}&delayms=${seconds * 1000}${toolbar ? '' : '&rm=minimal'}${slide ? '&slide=' + slide : ''}`;
const SLIDES_OPEN = (id, { published, slide } = {}) => published ? `https://docs.google.com/presentation/d/e/${id}/pub${slide ? '?slide=' + slide : ''}`
  : `https://docs.google.com/presentation/d/${id}/edit${slide ? '#slide=' + slide : ''}`;
const SLIDES_LABEL = id => `Google Slides ${id.slice(-6)}`;
// What Google Slides' File › Share › Publish to web › Embed gives.
const SLIDES_CODE = `<iframe src="https://docs.google.com/presentation/d/e/${SP}/embed?start=false&amp;loop=false&amp;delayms=3000" frameborder="0" width="960" height="569" allowfullscreen="true" mozallowfullscreen="true" webkitallowfullscreen="true"></iframe>`;
// What the Player says to text that isn't a link it can show (empty: Show with nothing in the link box).
const VMSG = { empty: 'Paste a link first.', none: 'Can’t show that link. Copy a YouTube, Drive, Vimeo, or Slides link.', folder: 'That’s a folder. Copy a link to one file.', list: 'That’s a list of videos. Copy a link to one.',
  presentations: 'That’s a list. Copy a link to one presentation.', cut: 'That link is cut off. Copy all of it.', short: 'That’s a short link. Open it, then copy the full link.',
  form: 'That’s the form’s editing link. Copy its link from Send.', drawing: 'That’s a published drawing. Copy its link from Share.' };
// The tab's live player frames from any of the four sites.
const vidFrames = p => p.frames().filter(f => /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|drive\.google\.com\/file\/d\/|player\.vimeo\.com\/video\/|docs\.google\.com\/presentation\/)/.test(f.url()));
// What Drive's "Embed item…" and Vimeo's Share › Embed give.
const DRIVE_CODE = `<iframe src="https://drive.google.com/file/d/${D1}/preview" width="640" height="480" allow="autoplay"></iframe>`;
const VIMEO_CODE = `<div style="padding:56.25% 0 0 0;position:relative;"><iframe src="https://player.vimeo.com/video/${V2}?h=${VH}&amp;badge=0&amp;autopause=0&amp;player_id=0&amp;app_id=58479" frameborder="0" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" referrerpolicy="strict-origin-when-cross-origin" style="position:absolute;top:0;left:0;width:100%;height:100%;" title="Big Buck Bunny"></iframe></div><script src="https://player.vimeo.com/api/player.js"></script>`;
// Google Slides' stand-in: one white 16:9 slide, as big as fits, centered on black, reading "Slide 1", with Google's
// toolbar under it when its address has no rm=minimal: a dark bar 36 px tall, as Google's is in a frame at least 286 px
// wide, with ‹ (back), the slide number, › (next), and ⋮, each 28 px tall, 4 px down, from 10 px in, where Google puts
// them. A click on the slide or ArrowRight goes to the next slide, ArrowLeft back; a click on the bar does nothing. It
// keeps window.__ref (the Referer), __clicks (on the slide), __keys, __slide, __box() (the slide's box and the page's
// size), and __arrows() (the four buttons' boxes, null with no bar), for the tests to read.
const SLIDES_BAR = 36;
const SLIDES_STAND_IN = `<!doctype html><meta charset="utf-8"><title>Google Slides stand-in</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}#s{position:absolute;display:flex;align-items:center;justify-content:center;background:#fff;color:#000;font:700 32px system-ui}
#bar{position:absolute;left:0;right:0;bottom:0;height:${SLIDES_BAR}px;background:#202124}#bar>*{position:absolute;top:4px;height:28px;width:28px;padding:0;border:0;background:#3c4043;color:#fff;font:14px system-ui}</style>
<body><div id="s">Slide 1</div><div id="bar" hidden><button id="prev" style="left:10px">‹</button><span id="page" style="left:44px;width:44px;line-height:28px">1</span><button id="next" style="left:94px">›</button><button id="more" style="left:126px">⋮</button></div><script>
window.__ref = document.referrer; window.__clicks = 0; window.__keys = 0; window.__slide = 1;
const s = document.getElementById('s'), barEl = document.getElementById('bar'), bar = !/[?&]rm=minimal(&|$)/.test(location.search);
barEl.hidden = !bar;
function fit() { const W = innerWidth, H = innerHeight - (bar ? ${SLIDES_BAR} : 0), w = Math.min(W, H * 16 / 9), h = w * 9 / 16;
  Object.assign(s.style, { left: (W - w) / 2 + 'px', top: (H - h) / 2 + 'px', width: w + 'px', height: h + 'px' }); }
fit(); addEventListener('resize', fit);
const box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
window.__box = () => Object.assign(box(s), { iw: innerWidth, ih: innerHeight, bar });
window.__arrows = () => bar ? { prev: box(document.getElementById('prev')), page: box(document.getElementById('page')), next: box(document.getElementById('next')), more: box(document.getElementById('more')) } : null;
const go = d => { window.__slide = Math.max(1, window.__slide + d); s.textContent = 'Slide ' + window.__slide; document.getElementById('page').textContent = window.__slide; };
addEventListener('click', e => { if (barEl.contains(e.target)) return; window.__clicks++; go(1); });
addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { window.__keys++; go(e.key === 'ArrowRight' ? 1 : -1); } });
</script></body>`;
async function stubVideos(ctx) {
  const yt = { hits: [], asked: [], titles: Object.assign({}, YT_TITLES), vimeo: Object.assign({}, VIMEO_TITLES), embeds: () => yt.hits.filter(u => /\/embed\//.test(u)).length,
    oembeds: id => yt.asked.filter(a => !id || a.id === id).length, loads: re => yt.hits.filter(u => re.test(u)).length };
  const standIn = name => `<!doctype html><title>${name} stand-in</title><body style="margin:0;background:#000;color:#fff;font:16px system-ui">${name} stand-in<script>window.__ref = document.referrer;</script></body>`;
  // A title from yt.titles or yt.vimeo, answered as oEmbed does.
  const answer = async (r, source, id, t) => {
    const h = await r.request().allHeaders(), url = r.request().url();
    yt.asked.push({ source, id, url, cookie: h.cookie || '', origin: h.origin || '', referer: h.referer || '' });
    const cors = { 'access-control-allow-origin': h.origin || '*', vary: 'Origin' };
    if (t && t.hang) return;   // (no answer: the widget stops waiting by itself)
    if (t && t.abort) return r.abort('connectionrefused').catch(() => {});
    if (t && t.delay) await new Promise(res => setTimeout(res, t.delay));
    const json = typeof t === 'string' ? (source === 'vimeo' ? { type: 'video', version: '1.0', provider_name: 'Vimeo', provider_url: 'https://vimeo.com/', title: t, author_name: 'A teacher', video_id: +id.split('/')[0], width: 640, height: 360 }
      : { title: t, author_name: 'A channel', type: 'video', version: '1.0', provider_name: 'YouTube', provider_url: 'https://www.youtube.com/', height: 113, width: 200 }) : t && 'json' in t ? t.json : undefined;
    if (json !== undefined) return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(json) }).catch(() => {});
    return r.fulfill({ status: t && t.status || (t && t.body ? 200 : 404), headers: cors, contentType: 'text/html', body: t && t.body || 'Not Found' }).catch(() => {});
  };
  await ctx.route(/^https?:\/\/([^/?#]*\.)?(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com)(:\d+)?([/?#]|$)/i, async r => {
    const url = r.request().url();
    yt.hits.push(url);
    const o = /^https:\/\/www\.youtube\.com\/oembed\?(.*)$/.exec(url);
    if (o) { const w = /[?&]v=([^&#]*)/.exec(new URLSearchParams(o[1]).get('url') || ''), id = w ? w[1] : ''; return answer(r, 'youtube', id, yt.titles[id]); }
    return r.fulfill({ status: 200, contentType: 'text/html', body: standIn('YouTube') });
  });
  await ctx.route(/^https?:\/\/([^/?#]*\.)?(drive|docs)\.google\.com(:\d+)?([/?#]|$)/i, async r => {
    const url = r.request().url();
    yt.hits.push(url);
    return r.fulfill({ status: 200, contentType: 'text/html', body: /^https?:\/\/docs\.google\.com\/presentation\//i.test(url) ? SLIDES_STAND_IN : standIn('Google Drive') });
  });
  await ctx.route(/^https?:\/\/([^/?#]*\.)?(vimeo\.com|vimeocdn\.com)(:\d+)?([/?#]|$)/i, async r => {
    const url = r.request().url();
    yt.hits.push(url);
    const o = /^https:\/\/vimeo\.com\/api\/oembed\.json\?(.*)$/.exec(url);
    if (o) { const w = /^https:\/\/vimeo\.com\/(\d+)(?:\/([0-9a-f]+))?$/.exec(new URLSearchParams(o[1]).get('url') || ''), id = w ? w[1] + (w[2] ? '/' + w[2] : '') : ''; return answer(r, 'vimeo', id, yt.vimeo[id]); }
    return r.fulfill({ status: 200, contentType: 'text/html', body: standIn('Vimeo') });
  });
  return yt;
}
const ytWin = (p, ik = 'youtube-player:1') => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
// What a Video Player window shows: the link box, the player (its frame's src), the offline message, the link typed,
// the error under it, Cancel.
const ytLook = (p, ik = 'youtube-player:1') => ytWin(p, ik).locator('html').evaluate(() => {
  const $ = id => document.getElementById(id), f = document.querySelector('iframe');
  return { ask: !$('ask').hidden, player: !$('player').hidden, offline: !$('offline').hidden, src: f ? f.src : null, frames: document.querySelectorAll('iframe').length,
    link: $('link').value, err: $('err').hidden ? '' : $('err').textContent, cancel: !$('cancel').hidden, text: $('offline').hidden ? '' : $('offline').innerText.replace(/\s+/g, ' ').trim() };
});
// The tab's live YouTube frames (one removed from its page is gone from this list).
const ytFrames = p => p.frames().filter(f => /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(f.url()));
const ytMenu = (p, ik = 'youtube-player:1') => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return w ? w.menuItems.map(i => i.separator ? '—' : i.label).join(' | ') : null; }, ik);
const ytData = (p, ik = 'youtube-player:1') => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
// A widget item in the window menu, chosen as a teacher does; a link given to an empty Player as a teacher does: typed
// in the link box and shown where the box shows (after the clipboard was refused), else pasted on the window (Ctrl+V).
const ytChoose = async (p, label, ik = 'youtube-player:1') => { await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.locator('#menu [data-act="widget"]', { hasText: label }).click(); await p.waitForTimeout(400); };
const ytShow = async (p, text, ik = 'youtube-player:1') => {
  const f = ytWin(p, ik);
  if (await f.locator('#link').isVisible().catch(() => false)) { await f.locator('#link').fill(text); await f.locator('#go').click(); }
  else await sendFiles(p, ik, 'paste', [], { text });
  await p.waitForTimeout(500);
};
// The link box with Show, as a teacher meets it where the browser won't let Paste link read the clipboard: Paste link,
// refused. True once it shows.
const ytBox = async (p, ik = 'youtube-player:1') => {
  const f = ytWin(p, ik);
  if (await f.locator('#link').isVisible().catch(() => false)) return true;
  await f.locator('html').evaluate(() => { const no = () => Promise.reject(new DOMException('Read permission denied.', 'NotAllowedError')); navigator.clipboard.read = no; navigator.clipboard.readText = no; });
  await f.locator('#paste').click();
  return f.locator('#link').waitFor({ timeout: 3000 }).then(() => true, () => false);
};
// The window menu's History: its labels, newest first, the checked one marked "✓ " (null: no History in the menu).
const ytHistory = (p, ik = 'youtube-player:1') => p.evaluate(ik => {
  const w = window.__board21.state.wins.get(ik), i = w ? w.menuItems.findIndex(x => x.heading && x.label === 'History') : -1;
  return i < 0 ? null : w.menuItems.slice(i + 1).map(x => (x.checked ? '✓ ' : '') + x.label);
}, ik);
// A History item tapped as a teacher does, by its label (false, and the menu closed again, if there is none).
const ytPick = async (p, label, ik = 'youtube-player:1') => {
  await p.click(`.win[data-ikey="${ik}"] .win-label`);
  const b = p.locator('#menu').getByRole('menuitemcheckbox', { name: label, exact: true });
  if (!await b.count()) { await p.click(`.win[data-ikey="${ik}"] .win-label`); return false; }
  await b.click(); await p.waitForTimeout(400); return true;
};
// Pictures in the Player (widgets/youtube-player): its window's frame, what it shows (the empty window with Paste link
// and Select file…, and a message; or the picture, where it is drawn in the window, and the colors behind and around
// it), its picture and settings as saved, its window menu ("✓ " before a checked item), and a file opened in it as a
// teacher does (Select file…'s file input), waiting until the window has taken it or said why not.
const picWin = (p, ik = 'youtube-player:1') => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
const picLook = (p, ik = 'youtube-player:1') => picWin(p, ik).locator('html').evaluate(() => {
  const $ = id => document.getElementById(id), shown = id => !!$(id) && !$(id).hidden && getComputedStyle($(id)).display !== 'none';
  const img = $('img'), r = img ? img.getBoundingClientRect() : { x: 0, y: 0, width: 0, height: 0 }, text = id => (shown(id) ? $(id).textContent.trim() : '');
  return { ask: shown('ask'), pic: shown('pic'), err: shown('err') ? $('err').textContent : '', paste: text('paste'), select: text('select'),
    src: img ? img.getAttribute('src') || '' : '', alt: img ? img.alt : '', nw: img ? img.naturalWidth : 0, nh: img ? img.naturalHeight : 0,
    box: { x: r.x, y: r.y, w: r.width, h: r.height }, vw: innerWidth, vh: innerHeight,
    behind: img ? getComputedStyle(img).backgroundColor : '', around: getComputedStyle(document.body).backgroundColor,
    font: getComputedStyle(document.body).fontFamily, buttonFont: $('select') ? getComputedStyle($('select')).fontFamily : '' };
}).catch(() => ({}));
// Video files in the Player: what its window shows for one (the video, with its big Play while it waits; or, when it
// can't play it yet, its name and Play, or a message and Select file…), and the file it saved ({ name, size, w, h }, or
// null).
const vfLook = (p, ik = 'youtube-player:1') => picWin(p, ik).locator('html').evaluate(() => {
  const $ = id => document.getElementById(id), shown = id => !!$(id) && !$(id).hidden && getComputedStyle($(id)).display !== 'none', v = $('video');
  return { vid: shown('vid'), state: shown('fstate'), ask: shown('ask'), name: shown('fname') ? $('fname').textContent : '', msg: shown('fmsg') ? $('fmsg').textContent : '',
    play: shown('fplay'), select: shown('fselect'), big: shown('bigplay'), src: v ? v.currentSrc || v.getAttribute('src') || '' : '', paused: v ? v.paused : true,
    t: v ? v.currentTime : 0, vw: v ? v.videoWidth : 0, vh: v ? v.videoHeight : 0, loop: v ? v.loop : false, err: shown('err') ? $('err').textContent : '' };
}).catch(() => ({}));
const vfData = (p, ik = 'youtube-player:1') => p.evaluate(ik => { const d = window.__board21.state.data.get(ik); return d && d.file ? d.file : null; }, ik);
// Select file… where the browser has file handles (Chromebooks, Chrome, Edge), answered as the device's chooser would
// (an init script): the file named by localStorage test-pick, from the origin's private files (putFile, dropFile). Each
// call's options go to top.__picks. Chrome asks again to view a file after a reload: test-perm 'prompt' makes
// queryPermission say so, and requestPermission answers test-grant ('granted' at first).
const PICKER = () => {
  if (typeof FileSystemHandle !== 'function') return;
  window.showOpenFilePicker = async opts => {
    (top.__picks = top.__picks || []).push(JSON.stringify(opts || {}));
    const name = localStorage.getItem('test-pick');
    if (!name) throw new DOMException('The user aborted a request.', 'AbortError');
    localStorage.removeItem('test-pick');
    return [await (await navigator.storage.getDirectory()).getFileHandle(name)];
  };
  const q = FileSystemHandle.prototype.queryPermission;
  FileSystemHandle.prototype.queryPermission = function (o) { return localStorage.getItem('test-perm') ? Promise.resolve(localStorage.getItem('test-perm')) : q.call(this, o); };
  FileSystemHandle.prototype.requestPermission = function () { const g = localStorage.getItem('test-grant') || 'granted'; if (g === 'granted') localStorage.removeItem('test-perm'); return Promise.resolve(g); };
};
const putFile = (p, name, buf) => p.evaluate(async ([name, b64]) => { const h = await (await navigator.storage.getDirectory()).getFileHandle(name, { create: true }), w = await h.createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); }, [name, buf.toString('base64')]);
const dropFile = (p, name) => p.evaluate(name => navigator.storage.getDirectory().then(d => d.removeEntry(name)), name);
// A device with a profile of its own, for what an off-the-record context can't do: Chromium there can't read a file
// handle back from IndexedDB. Its storage is kept, as Chrome keeps an installed 21Board's (navigator.storage.persist).
// Set up as the run's contexts are (no save dialog, no weather sites). { ctx, page, close }.
const ownProfile = async (o = {}) => {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'b21-profile-'));
  const ctx = await chromium.launchPersistentContext(dir, Object.assign({ viewport: { width: 1366, height: 768 }, args: ['--font-render-hinting=full'] }, o));
  await ctx.addInitScript(() => { window.showSaveFilePicker = undefined; });
  await ctx.addInitScript(MENU_PICKS);
  await ctx.route(WX_HOSTS, r => r.abort('internetdisconnected').catch(() => {}));
  const page = ctx.pages()[0] || await ctx.newPage();
  await (await ctx.newCDPSession(page)).send('Browser.grantPermissions', { origin: new URL(BASE).origin, permissions: ['durableStorage'] });   // (while its session lasts)
  return { ctx, page, close: async () => { await ctx.close().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true }); } };
};
// (the picture the window saved, { src, w, h, name, bytes }, or null: no picture)
const picData = (p, ik = 'youtube-player:1') => p.evaluate(ik => { const d = window.__board21.state.data.get(ik); return d && d.picture ? d.picture : null; }, ik);
const picConf = (p, ik = 'youtube-player:1') => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
const picMenu = (p, ik = 'youtube-player:1') => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return w ? w.menuItems.map(i => i.separator ? '—' : (i.checked ? '✓ ' : '') + i.label).join(' | ') : null; }, ik);
const picOpen = async (p, file, ik = 'youtube-player:1', want) => {
  const before = JSON.stringify(await picData(p, ik));
  await picWin(p, ik).locator('#file').setInputFiles(file);
  await eventually(async () => { const l = await picLook(p, ik); return want ? l.err === want : l.err || (JSON.stringify(await picData(p, ik)) !== before && l.pic && l.nw > 0); }, 10000);
  await p.waitForTimeout(300);
};
// A file for setInputFiles (or, with dropFiles and pasteFiles, for a drop or a paste made in the page).
const picFile = (name, buffer, mimeType = '') => ({ name, mimeType, buffer });
const FIXTURE = n => fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n));
// PDFs in the Player. makePdf: a real PDF of exactly size bytes (0: as small as it comes), pages of w × h points, each
// reading its label and its number, padded with a stream nothing uses (as a scan's pictures would be). pdfLook: what a
// window shows for one (the page, its count, toolbar, and names; or, for one kept on its device, its name and Show, or a
// message and Select file…). pdfData: what the window saved, its src as its length (src: -1, none).
const makePdf = (size, label, { w = 612, h = 792, pages = 1 } = {}) => {
  const text = i => `BT /F1 48 Tf 72 ${Math.max(60, h - 120)} Td (${label}${pages > 1 ? ' ' + (i + 1) : ''}) Tj ET`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${Array.from({ length: pages }, (_, i) => `${4 + 2 * i} 0 R`).join(' ')}] /Count ${pages} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  for (let i = 0; i < pages; i++) objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${5 + 2 * i} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`, `<< /Length ${text(i).length} >>\nstream\n${text(i)}\nendstream`);
  const build = n => {
    const pad = Buffer.alloc(Math.max(0, n), 0x41), all = objs.map(o => Buffer.from(o)).concat([Buffer.concat([Buffer.from(`<< /Length ${pad.length} >>\nstream\n`), pad, Buffer.from('\nendstream')])]);
    const parts = [Buffer.from('%PDF-1.4\n')], offs = [];
    let len = parts[0].length;
    all.forEach((o, i) => { offs.push(len); const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from('\nendobj\n')]); parts.push(b); len += b.length; });
    parts.push(Buffer.from(`xref\n0 ${all.length + 1}\n0000000000 65535 f \n${offs.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${all.length + 1} /Root 1 0 R >>\nstartxref\n${len}\n%%EOF\n`));
    return Buffer.concat(parts);
  };
  let n = size ? size - build(0).length : 0, b = build(n);
  for (let k = 0; size && k < 4 && b.length !== size; k++) { n += size - b.length; b = build(n); }   // (the Length's digits)
  return b;
};
const pdfLook = (p, ik = 'youtube-player:1') => picWin(p, ik).locator('html').evaluate(() => {
  const $ = id => document.getElementById(id), on = id => !!$(id) && !$(id).hidden && getComputedStyle($(id)).display !== 'none', text = id => (on(id) ? $(id).textContent : '');
  const box = id => { const r = $(id) ? $(id).getBoundingClientRect() : { x: 0, y: 0, width: 0, height: 0 }; return { x: r.x, y: r.y, w: r.width, h: r.height }; }, pg = $('pg');
  return { pdf: on('pdfv'), ask: on('ask'), state: on('fstate'), err: text('err'), count: text('pcount'), msg: on('pgmsg') ? $('pgmsg').textContent : '', fmsg: text('fmsg'), fname: text('fname'),
    fplay: on('fplay'), fselect: on('fselect'), bar: on('pbar'), prevOff: !!$('pprev') && $('pprev').disabled, nextOff: !!$('pnext') && $('pnext').disabled,
    alt: pg ? pg.getAttribute('aria-label') || '' : '', name: on('pdfv') ? $('pdfv').getAttribute('aria-label') || '' : '', drawn: !!pg && on('pg') && pg.width > 1,
    px: pg ? pg.width * pg.height : 0, page: box('pg'), area: box('pgarea'), vw: innerWidth, vh: innerHeight, filter: pg ? getComputedStyle(pg).filter : '' };
}).catch(() => ({}));
const pdfData = (p, ik = 'youtube-player:1') => p.evaluate(ik => { const d = window.__board21.state.data.get(ik); return d && d.pdf ? Object.assign({}, d.pdf, { src: typeof d.pdf.src === 'string' ? d.pdf.src.length : -1 }) : null; }, ik);
// The Players on the page shown: { ik, open } in order.
const picWins = p => p.evaluate(() => Array.from(window.__board21.state.insts.entries()).filter(([k]) => k.startsWith('youtube-player:')).map(([k, i]) => ({ ik: k, open: !!i.open })).sort((a, b) => +a.ik.split(':')[1] - +b.ik.split(':')[1]));
// A picture drawn in the page with a canvas: w × h, as type, returned as a Buffer. noise: random bits in each color (so
// it doesn't compress); alpha: its top-left quarter transparent; round: its corners rounded, clear outside, by this
// radius; margin: a clear border this wide; q: the encoder's quality.
const drawPic = async (p, w, h, type = 'image/png', o = {}) => Buffer.from(await p.evaluate(async ([w, h, type, o]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: !!o.noise }), grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#2563eb'); grad.addColorStop(0.5, '#fde68a'); grad.addColorStop(1, '#f97316');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = '#111827'; g.font = `${Math.max(8, Math.round(h / 5))}px sans-serif`; g.fillText('21Board', w / 10, h / 2);
  if (o.noise) {
    const d = g.getImageData(0, 0, w, h), a = d.data;
    let s = 12345;
    for (let i = 0; i < a.length; i += 4) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; a[i] ^= s & o.noise; a[i + 1] ^= (s >>> 8) & o.noise; a[i + 2] ^= (s >>> 16) & o.noise; }
    g.putImageData(d, 0, 0);
  }
  if (o.alpha) g.clearRect(0, 0, w / 2, h / 2);
  if (o.round || o.margin) {
    g.globalCompositeOperation = 'destination-in'; g.beginPath();
    if (o.round) g.roundRect(0, 0, w, h, o.round); else g.rect(o.margin, o.margin, w - 2 * o.margin, h - 2 * o.margin);
    g.fill(); g.globalCompositeOperation = 'source-over';
  }
  const blob = await new Promise(r => c.toBlob(r, type, o.q));
  const b = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}, [w, h, type, o]), 'base64');
// The Player's messages about a picture, word for word (Picture's, as they were).
const PMSG = {
  type: 'Can’t show that file. Choose a picture, a video, or a PDF.',
  svgBroken: 'That SVG couldn’t be drawn. Save it as a PNG first.',
  svgBig: 'That SVG is over 5 MB. Save it as a PNG first.',
  heic: 'Can’t show a HEIC photo. Save it as a JPEG first.',
  big: 'That file is over 25 MB. Choose a smaller one.',
  pixels: 'That picture is too large. Choose a smaller one.',
  anim: 'That animation is over 5 MB. Choose a smaller one.',
  broken: 'Couldn’t open that picture. Try another one.',
  empty: 'Nothing to paste. Copy a link or a picture first.',
  blocked: 'Pasting is blocked. Allow the clipboard for 21Board.'
};
// A GIF or WebP made bigger with filler that browsers skip (a GIF comment; a WebP chunk of its own): the same pictures,
// in a file as big as wanted.
const padGif = (buf, n) => {
  const parts = [buf.subarray(0, buf.length - 1), Buffer.from([0x21, 0xfe])];
  for (let left = n; left > 0; left -= 255) { const k = Math.min(255, left); parts.push(Buffer.from([k]), Buffer.alloc(k, 0x41)); }
  parts.push(Buffer.from([0, 0x3b]));
  return Buffer.concat(parts);
};
const padWebp = (buf, n) => {
  n += n & 1;
  const h = Buffer.alloc(8); h.write('JUNK', 0, 'ascii'); h.writeUInt32LE(n, 4);
  const out = Buffer.concat([buf, h, Buffer.alloc(n)]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
};
// A PNG that says it is w × h (its header), with almost nothing in it.
const pngChunk = (type, data) => { const zlib = require('zlib'), len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([len, td, crc]); };
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngHeader = (w, h) => {
  const zlib = require('zlib');
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([PNG_SIG, pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(Buffer.alloc(64))), pngChunk('IEND', Buffer.alloc(0))]);
};
// An animated PNG (APNG) of two frames, w × h, gray then noise (noise in the first too: a file that doesn't compress).
const apng = (w, h, noise) => {
  const zlib = require('zlib');
  let s = 99;
  const frame = rnd => { const rows = []; for (let y = 0; y < h; y++) { const r = Buffer.alloc(1 + w * 3, 0x80); r[0] = 0; if (rnd) for (let i = 1; i < r.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; r[i] = s >>> 24; } rows.push(r); } return zlib.deflateSync(Buffer.concat(rows), { level: 1 }); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const actl = Buffer.alloc(8); actl.writeUInt32BE(2, 0);
  const fctl = seq => { const b = Buffer.alloc(26); b.writeUInt32BE(seq, 0); b.writeUInt32BE(w, 4); b.writeUInt32BE(h, 8); b.writeUInt16BE(1, 20); b.writeUInt16BE(2, 22); return b; };
  const seq2 = Buffer.alloc(4); seq2.writeUInt32BE(2);
  return Buffer.concat([PNG_SIG, pngChunk('IHDR', ihdr), pngChunk('acTL', actl), pngChunk('fcTL', fctl(0)), pngChunk('IDAT', frame(noise)), pngChunk('fcTL', fctl(1)), pngChunk('fdAT', Buffer.concat([seq2, frame(true)])), pngChunk('IEND', Buffer.alloc(0))]);
};
// The alpha of one pixel (x, y) of a picture given as a data: URL, decoded in page p.
const alphaAt = (p, src, x, y) => p.evaluate(async ([src, x, y]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(x, y, 1, 1).data[3]; }, [src, x, y]);
// A window's frame on page p, by its name: 'b21-board:<ikey>', or 'b21-board:<ikey>;<language>' in another language.
const frameNamed = (p, ikey) => p.frames().find(f => { const n = f.name(); return n === 'b21-board:' + ikey || n.startsWith('b21-board:' + ikey + ';'); }) || null;
// The Task Timer: something run in its frame, its first tick done, and a schedule (Reading, Writing, and Clean up unless
// given, each [emoji, name, minutes, color, card's key]), as its window saves it.
const ttIn = async (p, ik, fn, arg) => { const fr = frameNamed(p, ik); if (!fr) throw new Error(`no frame for ${ik}`); return fr.evaluate(fn, arg); };
const ttUp = (p, ik) => eventually(() => ttIn(p, ik, () => typeof lastTickSecs !== 'undefined' && lastTickSecs !== null));   // (its first tick has run)
const TT_RWC = [['📚', 'Reading', 20, '#ff5e57'], ['✏️', 'Writing', 15, '#ffc048'], ['🧹', 'Clean up', 5, '#0be881']];
const ttPlan = (tasks = TT_RWC, o = {}) => {
  const t = tasks.map(([emoji, name, minutes, color, card]) => Object.assign({ emoji, name: `${emoji} ${name}`, minutes, color }, card ? { card } : {})), i = o.activeIndex || 0;
  return Object.assign({ totalMode: 'sum', totalMinutes: 60, tasks: t, activeIndex: 0, secondsLeft: t.length ? t[i].minutes * 60 : 0, running: false, endsAt: null, alarm: false }, o);
};
// Running activity i, with ms left.
const ttRun = (ms, i = 0, tasks = TT_RWC, o = {}) => ttPlan(tasks, Object.assign({ activeIndex: i, running: true, endsAt: Date.now() + ms, secondsLeft: Math.ceil(ms / 1000) }, o));
// A built-in widget's page as one file, its words.js put inside it, as a widget uploaded in Developer mode must be (a
// sealed upload can't load another file): tests/output/<id>-one-file.html. Returns its path.
const oneFile = id => {
  const read = f => fs.readFileSync(path.join(ROOT, 'widgets', id, f), 'utf8'), tag = '<script src="words.js"></script>', src = read('index.html');
  if (!src.includes(tag)) throw new Error(`widgets/${id}/index.html has no ${tag}`);
  const out = OUT + id + '-one-file.html';
  // A widget that uses the shared picture cards (widgets/cards.js) or picture code (widgets/pictures.js) carries them
  // inside the one file too.
  const shared = f => [`<script src="../${f}"></script>`, () => '<script>\n' + fs.readFileSync(path.join(ROOT, 'widgets', f), 'utf8') + '</script>'];
  const one = src.replace(tag, () => '<script>\n' + read('words.js') + '</script>')
    .replace(...shared('cards.js')).replace(...shared('pictures.js'));
  fs.writeFileSync(out, one);
  return out;
};
// A window's language, chosen as a teacher does: its menu's Language, then the language. Resolves true once the window has
// started again in it (its frame named b21-board:<ikey>;<code>, or b21-board:<ikey> for English) and its widget is up.
async function setLanguage(p, ik, code) {
  await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForSelector('#menu.open');
  if (!(await p.locator('#menu [data-act="lang"]').count())) { await p.keyboard.press('Escape'); return false; }
  await p.click('#menu [data-act="lang"]'); await p.waitForSelector('#menu-sub.open');
  await p.click(`#menu-sub [data-id="${code}"]`);
  const name = 'b21-board:' + ik + (code === 'en' ? '' : ';' + code);
  return eventually(async () => { const f = frameNamed(p, ik); return !!f && f.name() === name && await p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik); }, 15000);
}
// The sweep, in a window shown in another language (ik on page p): what it shows that it shouldn't, as a list. English
// left over (a Latin word of two letters or more the pseudo-language audit finds, but those allowed, such as iPad), a
// word missing or shown in English instead, and with cut: true anything cut off.
const leftovers = async (p, ik, { allow = [], cut = false } = {}) => {
  const a = await frameNamed(p, ik).evaluate(() => ({ audit: Board21.__audit(), words: Board21.__words() }));
  const latin = s => (s.replace(/^(aria-label|title|placeholder|alt): /, '').match(/[A-Za-zÀ-ɏ]{2,}/g) || []).filter(w => !allow.includes(w));
  return [...a.audit.missed.filter(m => latin(m).length).map(m => 'English: ' + m), ...a.words.missing.map(k => 'missing: ' + k),
    ...a.words.fallback.map(k => 'in English: ' + k), ...(cut ? a.audit.cut.map(c => 'cut: ' + c) : [])];
};
// Settings › Classroom › Default widget language, chosen as a teacher does: the card for code, then Settings closed.
// New windows start in it. Resolves true once the board has saved it.
async function defaultLanguage(p, code) {
  await openSettings(p, ['widget-language']);
  await p.click(`#settings [data-act="widget-language"][data-val="${code}"]`);
  const done = await eventually(() => p.evaluate(code => window.__board21.state.settings.widgetLanguage === code, code));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  return done;
}
// A paste or a drop made in a page or a window's frame (where: a Page, or a window's ikey on page p): a DataTransfer
// holding these files (and text), sent as a ClipboardEvent to the element with focus, or as a DragEvent (dragover,
// then drop) to the element at x, y. Returns whether the page's own code took it (preventDefault).
const sendFiles = async (p, where, kind, files, o = {}) => {
  const target = typeof where === 'string' ? frameNamed(p, where) : p;
  return target.evaluate(([kind, files, o]) => {
    const dt = new DataTransfer();
    for (const f of files) dt.items.add(new File([Uint8Array.from(atob(f.b64), c => c.charCodeAt(0))], f.name, { type: f.type }));
    if (o.text) dt.setData('text/plain', o.text);
    if (kind === 'paste') {
      const e = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      (document.activeElement || document.body).dispatchEvent(e);
      return e.defaultPrevented;
    }
    const at = document.elementFromPoint(o.x || 1, o.y || 1) || document.body;
    at.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: o.x || 1, clientY: o.y || 1 }));
    const e = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: o.x || 1, clientY: o.y || 1 });
    at.dispatchEvent(e);
    return e.defaultPrevented;
  }, [kind, files.map(f => ({ name: f.name, type: f.mimeType, b64: f.buffer.toString('base64') })), o]);
};
// A picture, or text, put on the clipboard as Chrome's Copy image (and Copy) does. (The context grants the clipboard.)
const copyPic = (p, buf) => p.evaluate(async b64 => { const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/png' }); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); }, buf.toString('base64'));
const copyText = (p, t) => p.evaluate(t => navigator.clipboard.writeText(t), t);
// The content area of a window, from its saved place: { w, h, max }.
const contentOf = (p, ik) => p.evaluate(ik => { const i = window.__board21.state.insts.get(ik), r = i.rect; return { w: r.w, h: r.h - 40, max: !!i.maximized }; }, ik);
// Contrast ratio of two CSS colors ('rgb(…)'), as WCAG counts it.
const contrast = (a, b) => {
  const lum = c => { const [r, g, bl] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// Colors for the accent tests: '#rrggbb' to 'rgb(…)' and back, two mixed as board.js mixes them (t: the share of b),
// and a color's HSL hue (degrees), saturation and lightness (0 to 1).
const rgbOf = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
const hexOf = c => (/^#/.test(c) ? c.trim().toLowerCase() : '#' + c.match(/[\d.]+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''));
const mixOf = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map(sh => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t).toString(16).padStart(2, '0')).join(''); };
const hslOf = hex => {
  const n = parseInt(hexOf(hex).slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const h = !d ? 0 : 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4);
  return { h, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l };
};
const hueGap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// Chance (widgets/dice), for every frame: AudioContext as a stand-in that keeps each oscillator (its frequency, when
// it starts and stops, and when that was asked) and each filter, in window.__audio.
const CH_AUDIO = () => {
  const log = window.__audio = { oscs: [], filters: [], made: 0 };
  const param = v => ({ value: v, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = o => Object.assign({ connect(n) { return n; }, disconnect() {} }, o);
  class FakeAudio {
    constructor() { log.made++; this.t0 = performance.now(); this.state = 'running'; this.sampleRate = 48000; this.destination = node({}); }
    get currentTime() { return (performance.now() - this.t0) / 1000; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createGain() { return node({ gain: param(1) }); }
    createBiquadFilter() { const f = node({ type: 'lowpass', frequency: param(350), Q: param(1), gain: param(0) }); log.filters.push(f); return f; }
    createOscillator() { const o = node({ type: 'sine', frequency: param(440), start(t) { o.at = performance.now(); o.t = t || 0; o.f = o.frequency.value; log.oscs.push(o); }, stop(t) { o.end = t; } }); return o; }
    createBufferSource() { return node({ buffer: null, start() {}, stop() {} }); }
    createBuffer(c, n, r) { const d = new Float32Array(n); return { getChannelData: () => d, length: n, sampleRate: r, numberOfChannels: c }; }
  }
  window.AudioContext = FakeAudio; window.webkitAudioContext = FakeAudio;
};
// Chance, for every frame: counts the moments its window shows a coin or die in the air (named Flipping or Rolling), in
// window.__air.
const CH_WATCH = () => {
  if (!/\/widgets\/dice\//.test(location.pathname)) return;
  window.__air = 0;
  setInterval(() => { if (document.querySelector('.coin[aria-label="Flipping"], .die[aria-label="Rolling"]')) window.__air++; }, 25);
};
// Zones' windows (2026.11.20-1): the frame, what it shows, what the board saved, its menu, and an item
// chosen from it as a teacher does.
const ZC = {
  K: 'zones-check-in:1',
  zf: (p, k = ZC.K) => p.frameLocator(`.win[data-ikey="${k}"] iframe`),
  connected: (p, k = ZC.K, ms) => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, k), ms),
  saved: (p, k = ZC.K) => p.evaluate(k => window.__board21.state.data.get(k) || null, k),
  conf: (p, k = ZC.K) => p.evaluate(k => window.__board21.state.conf.get(k) || null, k),
  look: async (p, k = ZC.K) => {
    const x = await ZC.zf(p, k).locator('html').evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const Z = ['blue', 'green', 'yellow', 'red'], card = z => document.querySelector(`.zone[data-z="${z}"]`);
      return {
        view: ['main', 'ideas', 'edit'].find(v => document.getElementById(v).classList.contains('on')) || '',
        counts: Z.map(z => +card(z).querySelector('.count').textContent),
        shown: Z.map(z => vis(card(z).querySelector('.count'))),
        minus: Z.map(z => { const m = card(z).querySelector('.minus'); return { disabled: m.disabled, shown: vis(m) }; }),
        status: document.getElementById('status').textContent,
        bar: { zones: Z.map(z => parseFloat(document.querySelector(`#bar i[data-z="${z}"]`).style.width) || 0), all: parseFloat(document.querySelector('#bar i.all').style.width) || 0 },
        undoButton: [...document.querySelectorAll('button, [role="button"]')].filter(b => /undo/i.test([b.textContent, b.getAttribute('aria-label'), b.title, b.id, b.className].join(' '))).map(b => b.outerHTML.slice(0, 80)).join(' ')
      };
    });
    x.title = await p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.subtitle : null; }, k);
    return x;
  },
  menuOf: (p, k = ZC.K) => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked === true ? '✓ ' : i.checked === false ? '☐ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ') : ''; }, k),
  choose: async (p, label, k = ZC.K) => {
    await p.click(`.win[data-ikey="${k}"] .win-label`);
    await p.locator('#menu [data-act="widget"]').filter({ hasText: new RegExp('^\\s*' + label + '\\s*$') }).first().click();
    await p.waitForTimeout(450);
  },
  // What is wrong with a Zones window as drawn now: text under 14 px, a zone’s name or a feeling cut off, a count or
  // face over the colored top or the feelings, and (corners: filling the board) anything under the board’s corner buttons
  // or padlocks.
  problems: async (page, where, corners, K = ZC.K) => {
    const f = await ZC.zf(page, K).locator('html').evaluate(() => {
      const out = [], vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const e = n.parentElement;
        if (!n.textContent.trim() || !e || e.closest('.sr, template, .float') || !e.closest('.view.on') || !vis(e)) continue;
        const fs = parseFloat(getComputedStyle(e).fontSize);
        if (fs < 13.95) out.push(`“${n.textContent.trim().slice(0, 16)}” at ${fs.toFixed(1)} px`);
      }
      for (const z of document.querySelectorAll('.zone')) {
        const id = z.dataset.z, tap = z.querySelector('.tap').getBoundingClientRect(), head = z.querySelector('.head').getBoundingClientRect(), name = z.querySelector('.name');
        // (To the fraction of a pixel: a name a quarter of a pixel too long already ends in “…”.)
        const nr = document.createRange(); nr.selectNodeContents(name); const nb = nr.getBoundingClientRect();
        if (nb.width > name.getBoundingClientRect().width + 0.01) out.push(`${id}: its name is cut`);
        const tools =[...z.querySelectorAll('.tools .chip, .tools .pill')].filter(vis).map(e => e.getBoundingClientRect());
        if (tools.some(t => t.left < nb.right - 0.5 && t.right > nb.left + 0.5)) out.push(`${id}: its name runs under “−” or Ideas`);
        if (nb.right > tap.right + 0.5 || nb.left < tap.left - 0.5) out.push(`${id}: its name runs out of the card`);
        const fl = z.querySelector('.feelings'), flOn = vis(fl), flr = fl.getBoundingClientRect();
        if (flOn) for (const c of fl.querySelectorAll('.feel')) {
          if (!vis(c)) continue;
          const r = c.getBoundingClientRect();
          if (r.top < flr.top - 0.5 || r.bottom > flr.bottom + 0.5 || r.left < Math.max(flr.left, tap.left) - 0.5 || r.right > Math.min(flr.right, tap.right) + 0.5) out.push(`${id}: “${c.textContent}” is cut off`);
        }
        const below = flOn ? flr.top : tap.bottom;
        const cnt = z.querySelector('.count'), face = z.querySelector('.face');
        for (const [what, e, k] of [['count', cnt, 0.12], ['face', face, 0.02]]) {
          if (!vis(e)) continue;
          const r = e.getBoundingClientRect(), slack = parseFloat(getComputedStyle(e).fontSize) * k;
          if (r.top + slack < head.bottom - 0.5) out.push(`${id}: its ${what} is over the colored top`);
          if (r.bottom - slack > below + 0.5) out.push(`${id}: its ${what} is over the feelings`);
          if (r.left < tap.left - 0.5 || r.right > tap.right + 0.5) out.push(`${id}: its ${what} runs out of the card`);
        }
      }
      // What the board's buttons must not cover: the cards, their buttons, the status line and the bar.
      const parts = [...document.querySelectorAll('.view.on .tap, .view.on .tools .chip, .view.on .tools .pill, .view.on #status, .view.on .bar')].filter(vis)
        .map(e => { const r = e.getBoundingClientRect(); return { name: e.id || e.className.split(' ')[0] + (e.closest('.zone') ? ' ' + e.closest('.zone').dataset.z : ''), x: r.left, y: r.top, w: r.width, h: r.height }; });
      return { out, parts, iw: innerWidth, ih: innerHeight, theme: document.documentElement.getAttribute('data-b21-theme') };
    });
    const top = await page.evaluate(k => {
      const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
      const r = document.querySelector(`.win[data-ikey="${k}"] iframe`).getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, marks: [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad')].filter(vis).map(e => { const b = e.getBoundingClientRect(); return { name: e.className.split(' ').slice(0, 2).join('.'), x: b.left, y: b.top, w: b.width, h: b.height }; }) };
    }, K);
    const sx = top.w / f.iw, sy = top.h / f.ih;
    const under = [];
    for (const m of corners ? top.marks : []) for (const q of f.parts) {
      const x = top.x + q.x * sx, y = top.y + q.y * sy, w = q.w * sx, h = q.h * sy;
      if (Math.min(m.x + m.w, x + w) - Math.max(m.x, x) > 0.5 && Math.min(m.y + m.h, y + h) - Math.max(m.y, y) > 0.5) under.push(`${q.name} under ${m.name}`);
    }
    return { where, list: f.out.concat(under), marks: top.marks.length, theme: f.theme, size: `${f.iw} × ${f.ih}` };
  },
  // How the four cards sit (2026.11.20-3): 'row' (side by side, Blue to Red, their tops and bottoms matching), '2x2',
  // 'column' or 'other'. old: what the rules before one row give for the zones' size (a row only when very wide, or
  // wide and short; a column when very tall; else two by two). For each card, where its face, count and feelings are.
  // shows: how many "−", Ideas and feeling words show (ideasWord: the word "Ideas" itself, not just the bulb). w and h:
  // the size the board gives the window's content.
  // The check-in line and its bar (2026.11.23-3): summary (the part of the view that holds them), status (the line), words
  // (the line's text itself) and bar, each as drawn, or null when hidden. iw and ih: the window's content in its own px.
  // filled and corners: whether it fills the board, and the corners the board tells it of. marks: the board's ▦, clock
  // and padlocks over the screen, in the window's own px, and whether each is over the window's content (over).
  // (2026.11.24-4) oneRow: the one-row class. rule, area, fine and want: below.
  arrange: async (page, K = ZC.K) => {
    const x = await ZC.zf(page, K).locator('html').evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const shown = e => e && vis(e) ? box(e) : null;
      const near = (a, b) => Math.abs(a - b) <= 1;
      const cards = ['blue', 'green', 'yellow', 'red'].map(z => {
        const n = document.querySelector(`.zone[data-z="${z}"]`), q = s => n.querySelector(s), fs = e => parseFloat(getComputedStyle(e).fontSize);
        return { z, card: box(q('.tap')), face: box(q('.face')), faceFs: fs(q('.face')), count: vis(q('.count')) ? box(q('.count')) : null, countFs: fs(q('.count')),
          feel: [...n.querySelectorAll('.feel')].filter(vis).map(box) };
      });
      const c = cards.map(k => k.card);
      const shape = c.every(k => near(k.t, c[0].t) && near(k.b, c[0].b)) && c.every((k, i) => !i || k.l >= c[i - 1].r - 1) ? 'row'
        : near(c[0].t, c[1].t) && near(c[2].t, c[3].t) && c[2].t >= c[0].b - 1 && near(c[0].l, c[2].l) && near(c[1].l, c[3].l) && c[1].l >= c[0].r - 1 ? '2x2'
        : c.every(k => near(k.l, c[0].l)) && c.every((k, i) => !i || k.t >= c[i - 1].b - 1) ? 'column' : 'other';
      const zs = document.querySelector('#main .zones'), zr = zs.getBoundingClientRect(), a = zr.width / zr.height;
      const old = a > 3.2 || (a > 2.2 && zr.width >= 800 && zr.height < 310) ? 'row' : a < 0.7 ? 'column' : '2x2';
      // (2026.11.24-4) A row whenever each card can be at least 190 px wide and the cards' area is at least as wide as it
      // is tall: rule. area: the cards' area, in whole px.
      // (Review fix) rule reads the area to the fraction of a pixel, as the cards are drawn (fine). A window that doesn't
      // fill the board gets its layout from its size, not from where it sits: its area as if the board's buttons in its
      // bottom corners weren't over it (their strip, less the pad it has anyway).
      const gap = parseFloat(getComputedStyle(document.getElementById('grid')).columnGap) || 0, area = { w: zs.clientWidth, h: zs.clientHeight }, fine = { w: zr.width, h: zr.height };
      const cw = (window.Board21 && Board21.context && Board21.context.window) || {}, cc = !cw.maximized && cw.corners, low = cc && (cc.left || cc.right) ? cc.height : 0;
      const shows = Object.fromEntries([['minus', '.tools .minus'], ['ideas', '.tools .idea-btn'], ['words', '.feel b'], ['ideasWord', '.pill b']].map(([n, s]) => [n, [...document.querySelectorAll('#main ' + s)].filter(vis).length]));
      return { shape, old, reach: document.body.classList.contains('reach'), oneRow: document.body.classList.contains('one-row'), area, fine,
        rule: (fine.w - 3 * gap) / 4 >= 190 && fine.w >= fine.h + Math.max(0, low - gap),
        cards, shows, gap: parseFloat(getComputedStyle(document.getElementById('grid')).rowGap),
        summary: shown(document.querySelector('#main .summary')), status: shown(document.getElementById('status')), bar: shown(document.getElementById('bar')), iw: innerWidth, ih: innerHeight,
        words: (() => { const e = document.getElementById('status'); if (!vis(e) || !e.textContent.trim()) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; })() };
    });
    Object.assign(x, await page.evaluate(([k, iw, ih]) => {
      const w = window.__board21.state.wins.get(k), i = w ? w.info() : {};
      const f = document.querySelector(`.win[data-ikey="${k}"] iframe`).getBoundingClientRect(), sx = f.width / iw, sy = f.height / ih;
      const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
      const marks = [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad')].filter(vis).map(e => {
        const b = e.getBoundingClientRect();
        return { name: e.classList[0], l: (b.left - f.left) / sx, t: (b.top - f.top) / sy, r: (b.right - f.left) / sx, b: (b.bottom - f.top) / sy,
          over: b.left < f.right && b.right > f.left && b.top < f.bottom && b.bottom > f.top };   // (over the window's content)
      });
      return { w: i.width || 0, h: i.height || 0, filled: !!i.maximized, corners: i.corners || null, marks };
    }, [K, x.iw, x.ih]));
    // want: the layout wanted (2026.11.24-4). A row where the rule says, or filling the board at least 850 × 480 px. Else
    // the rules before: a row when very wide, or wide and short, a column when very tall, else two by two.
    x.want = x.rule || (x.filled && x.w >= 850 && x.h >= 480) ? 'row' : x.old;
    return x;
  },
  // Where the check-in line and its bar sit (2026.11.23-3), from arrange: what is wrong. Above the cards, the line, then
  // the bar, then the cards one gap below them, the line's text and the bar centered over the cards. A window 300 px tall
  // or less hides the bar, and one 229 px tall or less the line too. Under the padlocks of a locked board, filling it or
  // (2026.11.24-4) not, the line and the bar sit between them, under neither, and the cards start one gap below the
  // padlocks too (corners.top).
  atTop: x => {
    const out = [], px = n => Math.round(n * 10) / 10, c = x.cards.map(k => k.card);
    const top = Math.min(...c.map(k => k.t)), mid = (Math.min(...c.map(k => k.l)) + Math.max(...c.map(k => k.r))) / 2;
    const line = x.ih > 229, bar = x.ih > 300;
    if (!!x.status !== line) out.push(line ? 'no line' : `the line shows at ${x.ih} px tall`);
    if (!!x.bar !== bar) out.push(bar ? 'no bar' : `the bar shows at ${x.ih} px tall`);
    if (x.status && x.bar && x.status.b > x.bar.t + 0.5) out.push(`the line (${px(x.status.t)} to ${px(x.status.b)}) isn’t above the bar (${px(x.bar.t)} to ${px(x.bar.b)})`);
    const last = x.bar || x.status, name = x.bar ? 'bar' : 'line';
    if (last && last.b > top + 0.5) out.push(`the ${name} (${px(last.t)} to ${px(last.b)}) isn’t above the cards (from ${px(top)})`);
    const ct = (x.corners && x.corners.top) || {}, lock = ct.left || ct.right ? ct.height : 0;
    const want = Math.max(last ? last.b : 0, lock) + x.gap;
    if (Math.abs(top - want) > 1) out.push(`the cards start at ${px(top)} px, not one gap below the ${lock > (last ? last.b : 0) ? 'padlocks' : last ? name : 'top'} (${px(want)})`);
    for (const [n, b] of [['line', x.status], ['line’s text', x.words], ['bar', x.bar]]) if (b && Math.abs((b.l + b.r) / 2 - mid) > 1) out.push(`the ${n} isn’t centered over the cards (${px((b.l + b.r) / 2)}, not ${px(mid)})`);
    const pads = x.marks.filter(m => m.name === 'lock-pad' && m.over);
    if (pads.length) {
      const padB = Math.max(...pads.map(p => p.b)), side = p => (p.l + p.r) / 2 < x.iw / 2;
      const from = Math.max(0, ...pads.filter(side).map(p => p.r)), to = Math.min(x.iw, ...pads.filter(p => !side(p)).map(p => p.l));
      for (const [n, b] of [['line', x.status], ['bar', x.bar]]) if (b && (b.l < from - 0.5 || b.r > to + 0.5)) out.push(`the ${n} (${px(b.l)} to ${px(b.r)}) isn’t between the padlocks (${px(from)} to ${px(to)})`);
      if (x.status && x.status.t >= padB) out.push(`the line (from ${px(x.status.t)}) is below the padlocks (to ${px(padB)})`);
      if (top < padB - 0.5) out.push(`the cards (from ${px(top)}) start under the padlocks (to ${px(padB)})`);
    }
    return out;
  },
  // Where the cards end (2026.11.23-3), from arrange: what is wrong. One gap above the window's bottom. Under the board's
  // buttons in its bottom corners, filling it or (2026.11.24-4) not, just above them (the view's bottom less
  // corners.height), and under none of them.
  ends: x => {
    const out = [], px = n => Math.round(n * 10) / 10, c = x.cards.map(k => k.card), bottom = Math.max(...c.map(k => k.b));
    const ct = x.corners || {}, low = ct.left || ct.right ? ct.height : 0, want = x.ih - Math.max(x.gap, low);
    if (Math.abs(bottom - want) > 1) out.push(`the cards end at ${px(bottom)} px, not ${low > x.gap ? 'just above the board’s buttons' : 'one gap above the bottom'} (${px(want)})`);
    for (const m of x.marks.filter(m => m.name !== 'lock-pad' && m.over)) for (const [i, k] of c.entries())
      if (Math.min(m.r, k.r) - Math.max(m.l, k.l) > 0.5 && k.b > m.t + 0.5) out.push(`${x.cards[i].z} ends under ${m.name} (${px(k.b)}, below ${px(m.t)})`);
    return out;
  }
};

// The Name Picker's ways to pick, as its window menu lists them under Pick with: [config.style, label].
const NP_STYLES = [['name', 'Big name'], ['wheel', 'Spinning wheel'], ['spotlight', 'Spotlight'], ['lotto', 'Lotto'], ['versus', 'Versus'], ['groups', 'Groups'], ['bracket', 'Bracket']];

// ---- Weather (2026.11.24-3). Its five sites never answer for real: every context aborts them (the browser.newContext
// wrapper at the end), and a Weather suite answers them with stubWeather, from tests/fixtures/weather/: real answers from
// Mon Nov 23 2026, about 11:50 AM Central (Open-Meteo's times as unix seconds, as the widget asks for them).
const WX_HOSTS = /^https:\/\/((api|air-quality-api|archive-api|geocoding-api)\.open-meteo\.com|api\.weather\.gov)\//;
const WX_AT = '2026-11-23T11:50:00-06:00';
const WX_FIX = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'weather', n), 'utf8'));
// A fixture moved s seconds later: Open-Meteo's unix times (each "time"), and the Weather Service's times with an offset.
function wxShift(v, s, key) {
  if (!s) return v;
  if (Array.isArray(v)) return v.map(x => wxShift(x, s, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, wxShift(x, s, k)]));
  if (key === 'time' && typeof v === 'number') return v + s;
  if (typeof v === 'string') return v.replace(/(\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?)([+-]\d\d:\d\d)/g, (m, t, z) => {
    const off = (z[0] === '-' ? -1 : 1) * (+z.slice(1, 3) * 60 + +z.slice(4, 6)), at = Date.parse(t + z) + s * 1000;
    return new Date(at + off * 6e4).toISOString().slice(0, t.length) + z;
  });
  return v;
}
// wx.asked: each request, { host, path, url, query, cookie, referer, origin }. wx.answers, by "host/path" (the longest
// that starts the request's wins): a fixture's file name, a function of the URL giving one of these, { json }, { status,
// headers, body }, { abort: true } (no connection, as when a school's filter blocks it), or { hang: true } (no answer).
// wx.shift moves every fixture's times that many seconds later; wx.later[key] moves one answer's times further.
async function stubWeather(ctx, more = {}) {
  const wx = { asked: [], shift: 0, later: {}, answers: Object.assign({
      'api.open-meteo.com/v1/forecast': u => +u.searchParams.get('latitude') < 30 ? 'om-forecast-honolulu.json' : 'om-forecast-wheeling.json',
      'air-quality-api.open-meteo.com/v1/air-quality': 'om-airquality-wheeling.json',
      'archive-api.open-meteo.com/v1/archive': 'om-archive-2019-01-30.json',
      'geocoding-api.open-meteo.com/v1/search': u => /^wheel/i.test(u.searchParams.get('name')) ? 'om-geocode-wheeling.json' : /^honol/i.test(u.searchParams.get('name')) ? 'om-geocode-honolulu.json' : { json: { generationtime_ms: 0.2 } },
      'api.weather.gov/points/42.1392,-87.929': 'nws-points-wheeling.json',
      'api.weather.gov/points/21.3069,-157.8583': 'nws-points-honolulu.json',
      'api.weather.gov/gridpoints/LOT/65,84/stations': 'nws-stations-LOT-65-84.json',
      'api.weather.gov/gridpoints/LOT/65,84/forecast': 'nws-forecast-LOT-65-84.json',
      'api.weather.gov/gridpoints/LOT/65,84/forecast/hourly': 'nws-forecast-hourly-LOT-65-84.json',
      'api.weather.gov/gridpoints/HFO/154,145/stations': 'nws-stations-HFO-154-145.json',
      'api.weather.gov/gridpoints/HFO/154,145/forecast': 'nws-forecast-HFO-154-145.json',
      'api.weather.gov/stations/KPWK/observations': 'nws-observations-KPWK.json',
      'api.weather.gov/stations/PHNL/observations': 'nws-observations-PHNL.json',
      'api.weather.gov/alerts/active': 'nws-alerts-wheeling-empty.json' }, more),
    count: re => wx.asked.filter(a => !re || re.test(a.url)).length,
    hosts: () => [...new Set(wx.asked.map(a => a.host))].sort() };
  await ctx.route(WX_HOSTS, async r => {
    const req = r.request(), u = new URL(req.url()), h = await req.allHeaders().catch(() => ({})), at = u.host + decodeURIComponent(u.pathname);
    wx.asked.push({ host: u.host, path: u.pathname, url: u.href, query: Object.fromEntries(u.searchParams), origin: h.origin || '', cookie: h.cookie || '', referer: h.referer || '' });
    const key = Object.keys(wx.answers).filter(k => at === k || at.startsWith(k + '/') || at.startsWith(k + '?') || (k.endsWith('/') && at.startsWith(k))).sort((a, b) => b.length - a.length)[0];
    let t = key ? wx.answers[key] : { status: 404 };
    if (typeof t === 'function') t = t(u);
    if (t && t.delay) await new Promise(res => setTimeout(res, t.delay));
    if (t && t.hang) return;
    if (t && t.abort) return r.abort('internetdisconnected').catch(() => {});
    const s = wx.shift + ((key && wx.later[key]) || 0);
    const body = typeof t === 'string' ? JSON.stringify(wxShift(WX_FIX(t), s)) : t && 'json' in t ? JSON.stringify(t.json) : (t && t.body) || '';
    return r.fulfill({ status: (t && t.status) || 200, headers: Object.assign({ 'access-control-allow-origin': '*' }, (t && t.headers) || {}),
      contentType: u.host === 'api.weather.gov' ? 'application/geo+json' : 'application/json', body }).catch(() => {});
  });
  return wx;
}
// A Weather window, from the board: WXT.F runs fn in its page, WXT.text is what it shows (no-break spaces as spaces).
const WXT = {
  K: 'weather:1',
  wf: (p, k = WXT.K) => p.frameLocator(`.win[data-ikey="${k}"] iframe`),
  // (Its frame by name, so fn gets arg as its first parameter, as page.evaluate gives it.)
  F: async (p, fn, arg, k = WXT.K) => {
    let f = null;
    for (let i = 0; i < 50 && !(f = frameNamed(p, k)); i++) await p.waitForTimeout(100);
    if (!f) throw new Error(`no frame for ${k}`);
    return f.evaluate(fn, arg);
  },
  text: (p, k = WXT.K) => WXT.F(p, () => (document.getElementById('app') || document.body).innerText.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' '), null, k),
  connected: (p, k = WXT.K) => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, k)),
  // Until the window shows the weather (or ms pass).
  drawn: (p, k = WXT.K, ms = 8000) => eventually(() => WXT.F(p, () => !!document.querySelector('#app .wx') && !document.querySelector('#app .loading'), null, k), ms),
  menuOf: (p, k = WXT.K) => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked === true ? '✓ ' : i.checked === false ? '☐ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ') : ''; }, k),
  choose: async (p, id, k = WXT.K) => {
    await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForTimeout(200);
    const it = p.locator(`#menu [data-act="widget"][data-id="${id}"]`);
    if (!await it.count() || await it.isDisabled()) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
    await it.click(); await p.waitForTimeout(400); return true;
  },
  conf: (p, k = WXT.K) => p.evaluate(k => window.__board21.state.conf.get(k) || null, k),
  data: (p, k = WXT.K) => p.evaluate(k => window.__board21.state.data.get(k) || null, k),
  // Content size w × h (the title bar is added), out of Fill the board.
  size: (p, w, h, k = WXT.K) => p.evaluate(([k, w, h]) => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, { x: 20, y: 20, w, h: h + 40 }); }, [k, w, h]).then(() => p.waitForTimeout(500)),
  // Content or config arriving from another tab or device.
  put: (p, kind, v, k = WXT.K) => p.evaluate(async ([k, kind, v]) => {
    const w = window.__board21.state.wins.get(k), B = w.iframe.contentWindow.Board21;
    if (kind === 'data') { await B.save(v); w.post('data', { data: v, reason: 'remote' }); } else { await B.saveConfig(v); w.post('config', { config: v, reason: 'remote' }); }
  }, [k, kind, v]),
  // A board in Chicago at the fixtures' moment (at: null keeps the real time; clock: 'install' lets it run), with the
  // weather sites stubbed. Its page errors go to errors.
  board: async (browser, errors, { at = WX_AT, clock = 'fixed', opts = {}, query = '', more = {} } = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 }, timezoneId: 'America/Chicago', locale: 'en-US' }, opts));
    const wx = await stubWeather(ctx, more);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    if (at && clock === 'fixed') await page.clock.setFixedTime(at);
    if (at && clock === 'install') await page.clock.install({ time: at });
    await page.goto(BASE + query); await boardUp(page); await freeBoard(page);
    return { ctx, page, wx };
  },
  // Weather as a 21Board app at w × h, in Chicago at the fixtures' moment, with the weather sites stubbed. q is its
  // query, such as '?menu=strip'. k is its frame's, for F, problems, and the rest.
  app: async (browser, errors, w, h, q = '') => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block', timezoneId: 'America/Chicago', locale: 'en-US' });
    await stubWeather(ctx);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.clock.setFixedTime(WX_AT);
    await page.goto(BASE + 'widgets/weather/app/' + q);
    let k = null;
    await eventually(async () => { const f = page.frames().find(x => /^b21-board:app-weather-/.test(x.name())); k = f ? f.name().slice(10).split(';')[0] : null; return !!k; }, 10000);
    if (k) await WXT.drawn(page, k);
    return { ctx, page, k };
  },
  // Runs an installed clock on by min minutes, a minute at a time, letting each minute's answers arrive. (Jumping
  // further at once would fire each request's 10-second wait before its stubbed answer could come.)
  later: async (p, min) => { for (let i = 0; i < min; i++) { await p.clock.fastForward(60e3); await p.waitForTimeout(25); } await p.waitForTimeout(300); },
  open: async (p, k = WXT.K) => { await p.evaluate(() => window.__board21.openWidget('weather', { fresh: true })); await WXT.connected(p, k); await WXT.drawn(p, k); await p.waitForTimeout(300); },
  // What is wrong with the window as drawn now: it scrolls, text under 14 px, text cut off or running out of its card or
  // the window, text over text, and (corners: it fills the board) a part or a line of Now under the board's corner
  // buttons or padlocks, or in a 21Board app (WXT.app) under its name tab.
  problems: async (p, corners, k = WXT.K) => {
    const f = await WXT.F(p, () => {
      const out = [], de = document.documentElement, words = [];
      const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      if (de.scrollWidth > innerWidth + 1 || de.scrollHeight > innerHeight + 1) out.push(`it scrolls (${de.scrollWidth} × ${de.scrollHeight})`);
      const walk = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const e = n.parentElement, t = n.textContent.trim();
        if (!t || !e || e.closest('.sr, svg') || !vis(e)) continue;
        const fs = parseFloat(getComputedStyle(e).fontSize);
        if (fs < 13.95) out.push(`“${t.slice(0, 18)}” at ${fs.toFixed(1)} px`);
        const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
        const sc = e.closest('.scroll'), sb = sc && sc.getBoundingClientRect();
        if (sc && (b.top < sb.top - 0.5 || b.bottom > sb.bottom + 0.5)) continue;   // (scrolled out of view, in a view that scrolls)
        if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) out.push(`“${t.slice(0, 18)}” runs out of the window`);
        // (Its ink, line by line: the box less the room above capitals and below the line.)
        for (const q of r.getClientRects()) if (q.width > 1 && q.height > 1) words.push({ e, t, l: q.left + 0.5, r: q.right - 0.5, top: q.top + 0.22 * fs, bot: q.bottom - 0.2 * fs });
        const box = e.closest('.card, .band, .tg b, .rb, .chip, .aqpill');
        if (box) { const c = box.getBoundingClientRect(); if (b.left < c.left - 0.5 || b.right > c.right + 0.5 || b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5) out.push(`“${t.slice(0, 18)}” runs out of its ${box.className.split(' ')[0]}`); }
        const s = getComputedStyle(e);
        if ((s.textOverflow === 'ellipsis' || s.overflow === 'hidden') && e.scrollWidth > e.clientWidth + 1) out.push(`“${t.slice(0, 18)}” is cut off`);
      }
      // Text over text: two words, neither inside the other, whose ink meets.
      const over = new Set();
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
        const A = words[i], B = words[j];
        if (A.e === B.e || A.e.contains(B.e) || B.e.contains(A.e)) continue;
        if (Math.min(A.r, B.r) - Math.max(A.l, B.l) > 1 && Math.min(A.bot, B.bot) - Math.max(A.top, B.top) > 1) over.add(`“${A.t.slice(0, 18)}” runs over “${B.t.slice(0, 18)}”`);
      }
      out.push(...over);
      // Words in a picture (the compass's N, E, S, and W): their size as drawn, the picture's scale included.
      for (const t of document.querySelectorAll('#app svg text')) {
        if (!vis(t) || t.closest('.sr')) continue;
        const m = t.getScreenCTM(), px = parseFloat(getComputedStyle(t).fontSize) * (m ? Math.hypot(m.a, m.b) : 1);
        if (px < 13.95) out.push(`“${t.textContent.trim().slice(0, 18)}” at ${px.toFixed(1)} px in a picture`);
      }
      // A part's own box inside the window, and inside its card.
      for (const c of document.querySelectorAll('#app .in > *, #app .smalls > *')) {
        if (!vis(c)) continue;
        const r = c.getBoundingClientRect();
        if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`${c.className.split(' ').slice(0, 2).join('.')} runs out of the window`);
        if (c.matches('.card') && c.scrollHeight > c.clientHeight + 2) out.push(`${c.className.split(' ').slice(0, 2).join('.')} overflows its card (${c.scrollHeight} > ${c.clientHeight})`);
      }
      const parts = [...document.querySelectorAll('#app .card, #app .hero, #app .hero > *, #app .band, #app .rb')].filter(vis).map(e => { const r = e.getBoundingClientRect(); return { name: e.className.split(' ').slice(0, 2).join('.'), x: r.left, y: r.top, w: r.width, h: r.height }; });
      return { out, parts, iw: innerWidth, ih: innerHeight, layout: ((document.querySelector('#app .wx') || {}).className || '').split(' ').find(c => /^L-/.test(c)) || '' };
    }, null, k);
    const top = await p.evaluate(k => {
      const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
      const r = (document.querySelector(`.win[data-ikey="${k}"] iframe`) || document.getElementById('frame')).getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, marks: [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad, #tab:not([hidden]) .pill')].filter(vis).map(e => { const b = e.getBoundingClientRect(); return { name: e.matches('.pill') ? 'the app’s name tab' : e.className.split(' ').slice(0, 2).join('.'), x: b.left, y: b.top, w: b.width, h: b.height }; }) };
    }, k);
    const sx = top.w / f.iw, sy = top.h / f.ih;
    for (const m of corners ? top.marks : []) for (const q of f.parts) {
      const x = top.x + q.x * sx, y = top.y + q.y * sy, w = q.w * sx, h = q.h * sy;
      if (Math.min(m.x + m.w, x + w) - Math.max(m.x, x) > 0.5 && Math.min(m.y + m.h, y + h) - Math.max(m.y, y) > 0.5) f.out.push(`${q.name} under ${m.name}`);
    }
    return { list: f.out, marks: top.marks.length, size: `${f.iw} × ${f.ih}`, layout: f.layout };
  },
  // The window's parts as drawn: which cards show, the grid's empty tracks (a gap a hidden part left), and the layout.
  parts: (p, k = WXT.K) => WXT.F(p, () => {
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const wx = document.querySelector('#app .wx'), inn = wx && wx.querySelector(':scope > .in');
    if (!inn) return null;
    const has = sel => [...wx.querySelectorAll(sel)].some(vis);
    const kids = [...inn.children].filter(vis).map(e => e.getBoundingClientRect()), cs = getComputedStyle(inn), b = inn.getBoundingClientRect();
    // Each grid row and column must hold part of a child: an empty track is a gap.
    const gaps = [];
    for (const [dir, list, start, gap] of [['row', cs.gridTemplateRows, b.top + parseFloat(cs.paddingTop), parseFloat(cs.rowGap) || 0], ['column', cs.gridTemplateColumns, b.left + parseFloat(cs.paddingLeft), parseFloat(cs.columnGap) || 0]]) {
      if (!list || list === 'none') continue;
      let at = start;
      for (const t of list.split(' ').map(parseFloat)) {
        const from = at, to = at + t;
        if (t > 1 && !kids.some(r => (dir === 'row' ? Math.min(r.bottom, to) - Math.max(r.top, from) : Math.min(r.right, to) - Math.max(r.left, from)) > 0.5)) gaps.push(`an empty ${dir} (${Math.round(from)} to ${Math.round(to)})`);
        at = to + gap;
      }
    }
    return { layout: (wx.className.split(' ').find(c => /^L-/.test(c)) || '').slice(2), hero: has('.hero'), hourly: has('.hourly'), days: has('.daysc') ? 7 : has('.week') ? wx.querySelectorAll('.week .col').length : 0,
      wear: has('.wear') ? 'card' : has('.wl') ? 'line' : '', sun: has('.sun'), moon: has('.moon'), moonline: has('.moonline'), wind: has('.windc'), air: has('.air'),
      windLine: /Wind \d/.test((wx.querySelector('.hero') || {}).textContent || ''), airLine: /Air quality \d/.test((wx.querySelector('.hero') || {}).textContent || ''),
      feels: /Feels like/.test((wx.querySelector('.hero') || {}).textContent || ''), gaps, units: [...wx.querySelectorAll('.unit')].filter(vis).map(u => u.textContent + ':' + (u.closest('.temp') ? 'temp' : 'elsewhere')) };
  }, null, k)
};

// ---- Live sync (board.js section 13f). No suite ever reaches 21Cast's matching service (21cast.ccsd21.org): run.js
// closes every socket to it and notes it in castHits. A live suite's stand-in, routed later on the same context, wins.
const castHits = [];
const CAST_CHARS = 'ACDEFGHJKMNPQRTUVWXYZ234679';
// The 16 characters the newer server's codes use (21Cast's README, "Guessing codes").
const CAST16 = 'ACEHKMPRWY234679';
// The matching service's stand-in for the Live sync suites. matchServer(opts) answers every device's socket to
// 21cast.ccsd21.org as 21Cast's matching service does on the wire. A device that shows a code is a receiver and holds
// the code. A device that types it is a sender, and is joined to that receiver. The two then pass offers, answers, and
// candidates through it, and nothing else. It keeps everything in memory.
// opts: codes (handed out in order, then random ones), codeLength (4), expireMs (how long a code waits for someone to
// type it, 15 minutes, counted again from each unpair), and pairMs (how long a joined receiver has to answer, 30 s).
// mode: 'old' (the default) is the server Live sync was first built on: 27 codeChars, no limits, no pings. 'new' is the
// server of 21Cast's README ("For IT", "Guessing codes", "Heartbeat"): 16 codeChars, codeLength 4 to 8, wrong codes
// slowed per connection and per address, a paired sender that sends nothing let go after 5 s, and a pairing that never
// connects blocked for 5 min. heartbeat: true closes a socket that misses two pings (60 to 90 s after it went silent).
// origins: the pages' origins it lets in (any, when not given). A socket from another closes before config.
// blockIce: candidates aren't passed on (also blockIce(on) later), so two devices pair and answer but never connect.
// Its clock: now() and every wait run on real time plus advance(ms), which fires what falls due, in order. still: true
// stops real time for it, so a check with no browser moves only with advance(ms).
// The suites use frames (every message, both ways), clients, codes, accept, open, drop, restart, mitm (a server that
// lies, for the safety suite), display and castSender (21Cast's own pages, with no socket), poll (a 21Board poll's board
// on the newer server, with no socket), silentDrop (a network that stops carrying a socket's messages, with no close),
// advance, and the counts: held, maxHeld, sockets, refused, and wrong.
const MATCH_LIMIT = 64 * 1024;
const RATE_LIMITED = 'Too many tries. Wait a minute, then try again.';
const OTHER_APP = 'That code is for another app.';
const later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; };
// What each message does, by its type. d is the stand-in, c the client that sent it, and m the message.
const MATCH_ON = {
  registerReceiver(d, c, m) {
    if (!d.claim(c, 'receiver')) return;
    if (c.code) { d.unpair(c); d.letGo(c); }
    const code = d.pickCode();
    if (!code) { d.fault(c, 'No codes available. Try again shortly.'); return; }
    c.code = code; d.codes.set(code, c.id); d.mark();
    c.hub = d.mode === 'new' && m.app === '21board' && m.hub === true;   // (a poll's board: 21Cast's hub mode, POLL.md)
    d.holdOn(c);
    d.tell(c, { type: 'codeRegistered', code });
  },
  registerSender(d, c, m) {
    if (!d.claim(c, 'sender')) return;
    if (d.mode === 'new') { d.check(c, m); return; }
    if (typeof m.code !== 'string' || m.code.length !== d.size) { d.fault(c, 'Invalid code.'); return; }
    const code = m.code.toUpperCase(), lie = d.relay;
    let rx = [...code].every(ch => CAST_CHARS.includes(ch)) ? d.clients.get(d.codes.get(code)) : null;
    if (rx && lie && String(lie.code).toUpperCase() === code && c.label !== lie.label) rx = [...d.clients.values()].find(x => x.role === 'receiver' && x.label === lie.label);
    if (!rx) { d.fault(c, `Code ${code} not found or expired.`); return; }
    if (c.partner === rx.id) { d.tell(c, { type: 'codeAccepted', receiverId: rx.id }); return; }
    if (rx.partner) { d.fault(c, `Code ${code} is already in use.`); return; }
    if (c.partner) d.unpair(c);
    d.join(rx, c);
  },
  senderOffer: (d, c, m) => d.pass(c, m, 'sender'),
  senderIceCandidate: (d, c, m) => d.pass(c, m, 'sender'),
  receiverAnswer: (d, c, m) => d.pass(c, m, 'receiver'),
  receiverIceCandidate: (d, c, m) => d.pass(c, m, 'receiver'),
  disconnectPeer(d, c) { d.cancel(c.pending); c.pending = null; if (c.partner) d.unpair(c); }
};
class Matchmaker {
  constructor(opts) {
    this.mode = opts.mode || 'old';
    if (this.mode !== 'old' && this.mode !== 'new') throw new Error(`matchServer: mode is 'old' or 'new', not ${this.mode}`);
    this.size = opts.codeLength || 4;
    if (this.mode === 'new' && !(Number.isInteger(this.size) && this.size >= 4 && this.size <= 8)) throw new Error(`matchServer: the new server's codeLength is 4 to 8, not ${this.size}`);
    this.chars = this.mode === 'new' ? CAST16 : CAST_CHARS;
    this.queue = (opts.codes || []).slice();
    this.waitMs = opts.expireMs || 15 * 60e3;
    this.answerMs = opts.pairMs || 30e3;
    this.beat = !!opts.heartbeat;
    this.iceBlocked = !!opts.blockIce;
    this.origins = opts.origins || null;
    this.frames = []; this.clients = new Map(); this.codes = new Map();
    this.relay = null; this.made = 0;
    this.skew = 0; this.timers = new Set(); this.still = opts.still ? Date.now() : 0;
    this.addrs = new Map(); this.wrongs = new Map(); this.blocks = [];
    this.opened = new Map(); this.peak = new Map(); this.peakAll = 0; this.refused = [];
  }

  // ---- what the suites call
  // o: addr (the address the socket comes from: 'school' unless said, so every device shares one, as behind a school's
  // NAT), and origin (the page's: the board's own unless said).
  accept(ws, label, o = {}) {
    const origin = o.origin !== undefined ? o.origin : BASE ? new URL(BASE).origin : '';
    if (this.origins && !this.origins.includes(origin)) {   // (refused at the upgrade: no config)
      this.refused.push(label);
      try { Promise.resolve(ws.close({ code: 1008 })).catch(() => {}); } catch (e) { /* closed */ }
      return null;
    }
    const c = this.seat(label, {
      socket: true,
      put: text => { try { ws.send(text); } catch (e) { /* closed */ } },
      shut: code => { try { Promise.resolve(ws.close({ code })).catch(() => {}); } catch (e) { /* closed */ } }
    }, o.addr);
    this.opened.set(label, (this.opened.get(label) || 0) + 1);
    ws.onMessage(raw => this.hear(c, String(raw)));
    ws.onClose(() => this.forget(c));
    if (this.beat) this.ping(c);
    this.greet(c);
    return c;
  }
  open(label) { return [...this.clients.values()].filter(c => c.wire.socket && c.label === label); }
  drop(label) { for (const c of this.open(label)) this.hangUp(c, 4001); }
  restart() { for (const c of [...this.clients.values()]) this.hangUp(c, 1001); this.codes.clear(); this.addrs.clear(); this.blocks = []; }
  mitm(code, label) { this.relay = { code, label }; }
  blockIce(on) { this.iceBlocked = !!on; }
  // The network stops carrying label's sockets both ways, and nothing closes. With heartbeat, the server lets go of them
  // at its first ping 60 s or more after; without, they stay until their codes expire.
  silentDrop(label) { for (const c of this.open(label)) if (c.silentAt == null) c.silentAt = this.now(); }
  // Codes held now (by label's clients, or by all), the most held at once, sockets label opened, labels refused at
  // the upgrade, and wrong codes charged to an address (always 0 on the old server, which counts none).
  held(label) { let n = 0; for (const c of this.clients.values()) if (c.code && (label === undefined || c.label === label)) n++; return n; }
  maxHeld(label) { return label === undefined ? this.peakAll : this.peak.get(label) || 0; }
  sockets(label) { return this.opened.get(label) || 0; }
  wrong(addr = 'school') { return this.wrongs.get(addr) || 0; }
  display(code) {
    this.queue.unshift(code);
    const answer = { type: 'answer', sdp: 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' };
    return this.puppet('cast-display', { type: 'registerReceiver' }, (m, say) => { if (m.type === 'senderOffer') say({ type: 'receiverAnswer', answer }); });
  }
  // A 21Board poll's board holding code, on the newer server (21Cast's hub mode, POLL.md). Codes don't mix: a sender that
  // isn't one of its students (app: '21board' and hub: true) is answered otherApp, and charged nothing. So is a student
  // on a display's code. Its students aren't modelled.
  poll(code) {
    if (this.mode !== 'new') throw new Error('matchServer: only the new server has polls');
    if (this.codes.has(code)) throw new Error(`matchServer: ${code} is held`);
    this.queue.unshift(code);
    return this.puppet('poll-board', { type: 'registerReceiver', app: '21board', hub: true }, () => {});
  }
  castSender(code) {
    const offer = { type: 'offer', sdp: 'v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' };
    return this.puppet('cast-sender', { type: 'registerSender', code }, (m, say) => { if (m.type === 'codeAccepted') say({ type: 'senderOffer', offer }); });
  }
  // A 21Cast page with no socket. It hears through a function and keeps what it heard in got. It reacts a moment later,
  // as a page across a network would, and says first at once.
  puppet(label, first, react) {
    let c = null;
    const say = m => this.hear(c, JSON.stringify(m));
    c = this.seat(label, {
      socket: false,
      put: text => { const m = JSON.parse(text); c.got.push(m); setImmediate(() => { if (this.here(c)) react(m, say); }); },
      shut: () => {}
    });
    c.got = [];
    this.greet(c);
    say(first);
    return c;
  }

  // ---- the clock: real time plus advance(ms)
  real() { return this.still || Date.now(); }
  now() { return this.real() + this.skew; }
  after(fn, ms) {
    const t = { due: this.now() + ms, fn, off: false, real: null };
    t.real = later(() => this.fire(t), ms);
    this.timers.add(t);
    return t;
  }
  fire(t) { if (t.off) return; t.off = true; clearTimeout(t.real); this.timers.delete(t); t.fn(); }
  cancel(t) { if (!t) return; t.off = true; clearTimeout(t.real); this.timers.delete(t); }
  // ms go by at once: each wait that falls due fires in turn, at its own time.
  advance(ms) {
    const end = this.now() + ms;
    for (;;) {
      let next = null;
      for (const t of this.timers) if (t.due <= end && (!next || t.due < next.due)) next = t;
      if (!next) break;
      this.skew = next.due - this.real();
      this.fire(next);
    }
    this.skew = end - this.real();
  }

  // ---- one client a connection: its messages in and out
  seat(label, wire, addr) {
    const c = { id: `mc${++this.made}.${Math.random().toString(36).slice(2, 10)}`, label, role: null, code: null, partner: null, bond: null, holdT: null, wire,
      addr: addr || 'school', wrongN: 0, inUse: new Set(), pending: null, silentAt: null, beatT: null };
    this.clients.set(c.id, c);
    return c;
  }
  here(c) { return !!c && this.clients.get(c.id) === c; }
  greet(c) { this.tell(c, { type: 'config', codeLength: this.size, codeChars: this.chars }); }
  tell(c, m) {
    if (!this.here(c) || c.silentAt != null) return;
    const text = JSON.stringify(m);
    this.frames.push({ to: c.label, bytes: Buffer.byteLength(text), type: m.type, text });
    c.wire.put(text);
  }
  fault(c, message, errorType = 'general') { this.tell(c, { type: 'error', errorType, message }); }
  hear(c, text) {
    if (!this.here(c) || c.silentAt != null) return;
    if (text.length > MATCH_LIMIT) { this.hangUp(c, 1009); return; }
    this.frames.push({ from: c.label, bytes: Buffer.byteLength(text), text });
    let m;
    try { m = JSON.parse(text); } catch (e) { this.fault(c, 'Invalid JSON format.'); return; }
    if (!m || typeof m.type !== 'string') { this.fault(c, 'Malformed message.'); return; }
    const on = Object.prototype.hasOwnProperty.call(MATCH_ON, m.type) ? MATCH_ON[m.type] : null;
    if (!on) { this.fault(c, 'Unknown message type.'); return; }
    on(this, c, m);
  }
  // A client's role is set once. Asking for the other one is an error.
  claim(c, role) {
    if (c.role && c.role !== role) { this.fault(c, `This connection is already registered as a ${c.role}.`); return false; }
    c.role = role;
    return true;
  }
  // The heartbeat: a ping every 30 s from connect. A socket that went silent 60 s or more before a ping is let go.
  ping(c) {
    c.beatT = this.after(() => {
      if (!this.here(c)) return;
      if (c.silentAt != null && this.now() - c.silentAt >= 60e3) { this.forget(c); return; }
      this.ping(c);
    }, 30e3);
  }

  // ---- the newer server's guessing rules (21Cast's README, "Guessing codes")
  // An address's wrong-code budget: 30, earning 3 back a minute.
  bucket(addr) {
    const now = this.now();
    let b = this.addrs.get(addr);
    if (!b) this.addrs.set(addr, b = { tokens: 30, at: now });
    b.tokens = Math.min(30, b.tokens + (now - b.at) * 3 / 60e3); b.at = now;
    return b;
  }
  // A check waits its turn: 3 wrong codes on a connection answer at once, then 1, 2, 4, and 8 s; past an address's 30,
  // its turn comes as the budget earns one back. A wait past 8 s is answered rateLimited at once, and checks nothing. A
  // check that comes while another waits replaces it and keeps its turn.
  check(c, m) {
    const now = this.now();
    if (c.pending) { const due = c.pending.due; this.cancel(c.pending); c.pending = this.after(() => this.decide(c, m), Math.max(0, due - now)); c.pending.due = due; return; }
    const b = this.bucket(c.addr);
    const wait = Math.max(c.wrongN < 3 ? 0 : 1000 * 2 ** (c.wrongN - 3), b.tokens >= 1 ? 0 : (1 - b.tokens) * 20e3);
    if (wait > 8000) { this.fault(c, RATE_LIMITED, 'rateLimited'); return; }
    b.tokens -= 1;
    if (wait <= 0) { this.decide(c, m); return; }
    c.pending = this.after(() => this.decide(c, m), wait);
  }
  decide(c, m) {
    c.pending = null;
    if (!this.here(c)) return;
    const b = this.bucket(c.addr), back = () => { b.tokens = Math.min(30, b.tokens + 1); };
    const charge = () => { c.wrongN++; this.wrongs.set(c.addr, this.wrong(c.addr) + 1); };
    if (typeof m.code !== 'string' || m.code.length !== this.size) { charge(); this.fault(c, 'Invalid code.'); return; }
    const code = m.code.toUpperCase(), lie = this.relay, now = this.now();
    let rx = [...code].every(ch => this.chars.includes(ch)) ? this.clients.get(this.codes.get(code)) : null;
    if (rx && lie && String(lie.code).toUpperCase() === code && c.label !== lie.label) rx = [...this.clients.values()].find(x => x.role === 'receiver' && x.label === lie.label);
    if (!rx) { charge(); this.fault(c, `Code ${code} not found or expired.`); return; }
    if (!!rx.hub !== (m.app === '21board' && m.hub === true)) { back(); this.fault(c, OTHER_APP, 'otherApp'); return; }   // (not a wrong code)
    if (c.partner === rx.id) { back(); this.tell(c, { type: 'codeAccepted', receiverId: rx.id }); return; }
    const blocked = this.blocks.some(k => k.rx === rx.id && (k.tx === c.id ? now < k.until : k.addr === c.addr && now < k.addrUntil));
    if (rx.partner || blocked) {   // (in use: charged once a connection, as 21Board repeats it while it reconnects)
      if (c.inUse.has(code)) back(); else { c.inUse.add(code); charge(); }
      this.fault(c, `Code ${code} is already in use.`);
      return;
    }
    back(); c.wrongN = 0;
    if (c.partner) this.unpair(c);
    this.join(rx, c);
  }

  // ---- codes and pairs
  mark() {
    this.peakAll = Math.max(this.peakAll, this.held());
    for (const c of this.clients.values()) if (c.code) this.peak.set(c.label, Math.max(this.peak.get(c.label) || 0, this.held(c.label)));
  }
  pickCode() {
    while (this.queue.length) { const k = this.queue.shift(); if (!this.codes.has(k)) return k; }
    for (let i = 0; i < 500; i++) {
      let k = '';
      while (k.length < this.size) k += this.chars[Math.floor(Math.random() * this.chars.length)];
      if (!this.codes.has(k)) return k;
    }
    return null;
  }
  // A receiver with a code and no partner waits for someone to type it. When the wait runs out, the code goes.
  holdOn(rx) {
    this.cancel(rx.holdT);
    rx.holdT = this.after(() => {
      if (!this.here(rx) || !rx.code || rx.partner) return;
      this.letGo(rx);
      this.fault(rx, 'Your code has expired.', 'codeExpired');
    }, this.waitMs);
  }
  letGo(rx) {
    this.cancel(rx.holdT); rx.holdT = null;
    if (rx.code && this.codes.get(rx.code) === rx.id) this.codes.delete(rx.code);
    rx.code = null;
  }
  // A new pair. The receiver has answerMs to answer the sender's offer, or the pair ends. On the newer server, a pair
  // that ends so blocks that sender from that receiver for 5 min, and others from its address for 10 s; and a sender
  // that says nothing in 5 s is let go.
  join(rx, tx) {
    this.cancel(rx.holdT); rx.holdT = null;
    const bond = { answered: false, timer: null, quiet: null, said: false };
    rx.partner = tx.id; tx.partner = rx.id; rx.bond = tx.bond = bond;
    bond.timer = this.after(() => {
      if (!this.here(rx) || !this.here(tx) || rx.bond !== bond || tx.bond !== bond || bond.answered) return;
      if (this.mode === 'new') { const now = this.now(); this.blocks.push({ rx: rx.id, tx: tx.id, addr: tx.addr, until: now + 5 * 60e3, addrUntil: now + 10e3 }); }
      this.tell(tx, { type: 'peerDisconnected' });
      this.unpair(tx);
    }, this.answerMs);
    if (this.mode === 'new') {
      bond.quiet = this.after(() => {
        if (!this.here(tx) || tx.bond !== bond || bond.said) return;
        this.tell(tx, { type: 'peerDisconnected' });
        this.unpair(tx);
      }, 5000);
    }
    this.tell(tx, { type: 'codeAccepted', receiverId: rx.id });
    this.tell(rx, { type: 'senderConnecting', senderId: tx.id });
  }
  // Ends c's pair. Both lose their partner, a receiver that still holds its code waits again, and the other is told.
  unpair(c) {
    const other = this.clients.get(c.partner) || null;
    if (c.bond) { this.cancel(c.bond.timer); this.cancel(c.bond.quiet); }
    for (const x of [c, other]) if (x) { x.partner = null; x.bond = null; if (x.role === 'receiver' && x.code) this.holdOn(x); }
    if (other) this.tell(other, { type: 'peerDisconnected' });
  }
  // An offer, an answer, or a candidate, from the right role, to the partner. The first answer settles the pair.
  pass(c, m, role) {
    const to = c.role === role ? this.clients.get(c.partner) : null;
    if (!to) return;
    if (c.bond && role === 'sender') c.bond.said = true;
    if (this.iceBlocked && /IceCandidate$/.test(m.type)) return;   // (blockIce: the two can't reach each other)
    if (m.type === 'receiverAnswer' && c.bond && !c.bond.answered) { c.bond.answered = true; this.cancel(c.bond.timer); }
    this.tell(to, { ...m, targetId: to.id, senderId: c.id });
  }
  // A socket closed: its pair ends, its code goes, and the client is forgotten.
  forget(c) {
    if (!this.here(c)) return;
    this.cancel(c.pending); c.pending = null; this.cancel(c.beatT);
    if (c.partner) this.unpair(c);
    this.letGo(c);
    this.clients.delete(c.id);
  }
  hangUp(c, code) { c.wire.shut(code); this.forget(c); }
}
function matchServer(opts = {}) { return new Matchmaker(opts); }

// Short waits for Live sync (Live.waits), as syncWaits does for Board Sync.
const LIVE_SHORT = { grace: 2000, retry: 800, gone: 4000, ping: 1000, ask: 3000, hold: 20000, apart: 15 * 60e3 };
const liveWaits = (p, w = {}) => p.evaluate(w => Object.assign(window.__board21.live.waits, w), Object.assign({}, LIVE_SHORT, w));
// A device for the Live sync suites: driveDevice's (its own profile, the fake Drive, its clock), its socket to 21Cast's
// matching service answered by server, named label, with short waits. opts: viewport, screen (a smartboard's is
// 3840 × 2160), kiosk, welcome (left open), url (the address after the board's), ipad (a browser without Board Sync),
// addr and origin (what the stand-in sees the socket come from: matchServer's accept).
const liveDev = async (browser, label, errors, server, opts = {}) => {
  const c = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 720 }, screen: opts.screen, deviceScaleFactor: opts.dpr || 1 });
  await c.addInitScript(DRIVE_PICK); await c.addInitScript(CLOCK);
  if (opts.ipad) await c.addInitScript(() => { window.showDirectoryPicker = undefined; });   // (Safari and the iPad: no Board Sync)
  await c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label, { addr: opts.addr, origin: opts.origin }));
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(label + ': ' + e.message));
  await p.goto(BASE + (opts.kiosk ? '?kiosk=yes' : opts.url || ''));
  await boardUp(p, { welcome: !!opts.welcome });
  if (!opts.kiosk) { await nameDevice(p, label); await syncWaits(p, { idle: 2500 }); await liveWaits(p); }
  return { c, p, label };
};
// A live device in a Chrome of its own with the real 21Board Helper (helperChrome), for websites on two devices at once.
const liveHelperDev = async (site, label, errors, server, opts = {}) => {
  const d = await helperChrome(site, opts);
  // (Two Chromes don't hear each other's .local names here. With the camera allowed, Chrome gives plain addresses.)
  await d.c.grantPermissions(['camera', 'microphone'], { origin: d.at.replace(/\/$/, '') });
  await d.c.addInitScript(DRIVE_PICK); await d.c.addInitScript(CLOCK);
  await d.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label, {}));
  d.p.on('pageerror', e => errors.push(label + ': ' + e.message));
  await d.p.goto(d.at); await boardUp(d.p, {});
  await nameDevice(d.p, label); await syncWaits(d.p, { idle: 2500 }); await liveWaits(d.p);
  return Object.assign(d, { label });
};
// The Live sync state a device shows ('off', 'showing', 'entering', 'connecting', 'asking', 'live', 'lost', 'away').
const liveState = p => p.evaluate(() => window.__board21.live.state);
// Show code on host, Enter code on guest, both from Settings, as a teacher does. Resolves once both are live and the
// first meeting is done. Returns the code the host showed.
const pairLive = async (host, guest, opts = {}) => {
  await openSettings(host.p);
  await host.p.click('#settings [data-act="live-show"]');
  await host.p.waitForFunction(() => /\S{4} \S{4}/.test((document.querySelector('#live-card .lv-code') || {}).textContent || ''), null, { timeout: 8000 });
  const code = (await host.p.locator('#live-card .lv-code').innerText()).trim();
  await openSettings(guest.p);
  await guest.p.click('#settings [data-act="live-enter"]');
  await guest.p.fill('#live-card input', opts.typed || code);
  await guest.p.click('#live-card [data-lv="connect"]');
  if (opts.wait === false) return code;
  await Promise.all([host, guest].map(d => d.p.waitForFunction(() => { const L = window.__board21.live; return L.state === 'live' && L.met; }, null, { timeout: 15000 })));
  return code;
};
// A note's text written on a device as its widget saves it: when the other device shows it, in ms (-1: not within ms).
// (not within Link.waits.race of a merged write of it, as typeNote: a save that soon counts as one made without the merge)
const typeAndTime = async (from, to, ik, text, ms = 6000) => {
  await from.p.evaluate(async ik => { const W = window.__board21, r = W.raced.recent.get(`data:${W.state.boardId}:${ik}`); if (r && r.until > performance.now()) await new Promise(res => setTimeout(res, r.until - performance.now() + 50)); }, ik);
  await from.p.evaluate(([ik, text]) => { const B = window.__board21; return B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', { text }); }, [ik, text]);
  const t0 = Date.now();
  return await eventually(async () => (await notesText(to.p)).includes(text), ms) ? Date.now() - t0 : -1;
};

// Live sync's rows and cards: nothing cut off. Every text box in sel fits (no clipped line, no word past its box, no text
// under 11 px), and a code shown doesn't wrap. Resolves to what's wrong (empty: nothing).
const fitsIn = (p, sel) => p.evaluate(sel => {
  const bad = [];
  for (const el of document.querySelectorAll(sel + ' *')) {
    if (!el.offsetParent || !el.textContent.trim() || el.children.length) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect(), box = el.closest(sel).getBoundingClientRect();
    if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') bad.push('clipped: ' + el.textContent.slice(0, 30));
    if (r.right > box.right + 1 || r.left < box.left - 1) bad.push('outside: ' + el.textContent.slice(0, 30));
    if (parseFloat(cs.fontSize) * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1) < 11) bad.push('small: ' + el.textContent.slice(0, 30));
  }
  const code = document.querySelector('#live-card .lv-code');
  // (its box is zoomed with the card, --ui: its height is compared in its own units)
  if (code && code.offsetParent && code.offsetHeight > parseFloat(getComputedStyle(code).lineHeight || '0') * 1.5 + 2) bad.push('the code wraps');
  return bad;
}, sel);
// A page that speaks to the matching service (server, as label) and over WebRTC as the test says: a stranger, never
// 21Board. In it, rawGuest(code, mode) dials code as a guest that sends a file before any proof ('file') or says it's
// from a newer 21Board ('old'), and rawRelay(code) is a middle box (with server.mitm). rawOf(p): what it heard.
const rawPeer = async (browser, server, label) => {
  const c = await browser.newContext();
  await c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label));
  const p = await c.newPage();
  await p.goto(BASE + 'manifest.webmanifest');
  await p.evaluate(() => {
    const R = window.__raw = { got: [], closed: false, relayed: 0 };
    const sock = onMsg => new Promise(res => { const ws = new WebSocket('wss://21cast.ccsd21.org:8443/'); ws.onmessage = e => { const m = JSON.parse(e.data); R.got.push(m); if (m.type === 'config') res(ws); else onMsg(m, ws); }; });
    const say = (ws, m) => ws.send(JSON.stringify(Object.assign(m, { app: '21board', lv: 1 })));
    // a sender: registers with code, offers a channel named as 21Board's
    const sender = async (code, dc0) => {
      const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('21board-live', { ordered: true });
      dc.binaryType = 'arraybuffer';
      let chain = Promise.resolve();
      const ws = await sock(m => {
        if (m.type === 'codeAccepted') chain = chain.then(async () => { await pc.setLocalDescription(await pc.createOffer()); say(ws, { type: 'senderOffer', offer: { type: 'offer', sdp: pc.localDescription.sdp } }); });
        else if (m.type === 'receiverAnswer') chain = chain.then(() => pc.setRemoteDescription(m.answer));
        else if (m.type === 'receiverIceCandidate') chain = chain.then(() => pc.addIceCandidate(m.candidate)).catch(() => {});
      });
      pc.onicecandidate = e => { if (e.candidate) say(ws, { type: 'senderIceCandidate', candidate: e.candidate.toJSON() }); };
      ws.send(JSON.stringify({ type: 'registerSender', code }));
      return { pc, dc, ws };
    };
    window.rawGuest = async (code, mode) => {
      const { dc } = await sender(code);
      dc.onmessage = e => R.got.push(typeof e.data === 'string' ? JSON.parse(e.data) : { binary: true });
      dc.onclose = () => { R.closed = true; };
      dc.onopen = () => {
        R.open = true;
        const hello = { op: 'hello', app: '21board', v: 1, min: 1, build: 'test', nonce: 'AAAAAAAAAAAAAAAAAAAAAA' };
        if (mode === 'old') { dc.send(JSON.stringify(Object.assign(hello, { v: 2, min: 2 }))); return; }
        dc.send(JSON.stringify(hello));
        dc.send(JSON.stringify({ op: 'file', id: 1, size: 16, count: 1 }));
        const f = new Uint8Array(24); f[3] = 1; dc.send(f);
      };
    };
    // a middle box: a sender to the code's device, and a receiver for the device that types it, copying the
    // channel's messages both ways
    window.rawRelay = async code => {
      const q1 = [], q2 = []; let d1 = null, d2 = null;
      const flush = () => { if (!d1 || !d2) return; for (const x of q1.splice(0)) { d2.send(x); R.relayed++; } for (const x of q2.splice(0)) { d1.send(x); R.relayed++; } };
      const { dc } = await sender(code);
      dc.onopen = () => { d1 = dc; flush(); };
      dc.onmessage = e => { q1.push(e.data); flush(); };
      const pc2 = new RTCPeerConnection({ iceServers: [] });
      pc2.ondatachannel = e => { const c2 = e.channel; c2.binaryType = 'arraybuffer'; c2.onmessage = ev => { q2.push(ev.data); flush(); }; c2.onopen = () => { d2 = c2; flush(); }; if (c2.readyState === 'open') { d2 = c2; flush(); } };
      let chain = Promise.resolve();
      const ws2 = await sock(m => {
        if (m.type === 'senderOffer') chain = chain.then(async () => { await pc2.setRemoteDescription(m.offer); await pc2.setLocalDescription(await pc2.createAnswer()); say(ws2, { type: 'receiverAnswer', answer: { type: 'answer', sdp: pc2.localDescription.sdp } }); });
        else if (m.type === 'senderIceCandidate') chain = chain.then(() => pc2.addIceCandidate(m.candidate)).catch(() => {});
      });
      pc2.onicecandidate = e => { if (e.candidate) say(ws2, { type: 'receiverIceCandidate', candidate: e.candidate.toJSON() }); };
      ws2.send(JSON.stringify({ type: 'registerReceiver' }));
    };
  });
  return { c, p, label };
};
const rawOf = p => p.evaluate(() => window.__raw);

// ---- Live sync that pairs itself through Board Sync (labs): each device's own live file in the folder's root, written
// only by that device, which Board Sync leaves alone. Its name, as a reader takes it ("(1)": a copy Drive made).
const LIVE_FILE_RE = /^21Board live \[([0-9a-z]{12})\](?: \((\d+)\))?\.json$/i;
// A device's live file's name (from Link.dev()), and its record as a folder holds it: of is whose (p's own unless said),
// read from p's folder (null: none there, or not JSON).
const liveName = async p => `21Board live [${await p.evaluate(() => window.__board21.link.dev())}].json`;
const liveRecord = async (p, of = p) => { const t = await fileText(p, await liveName(of)); try { return t === null ? null : JSON.parse(t); } catch (e) { return null; } };
// How many times a device has written a live file (window.__wrote, which keeps every write): take two counts' difference.
const liveWrites = p => p.evaluate(src => (window.__wrote || []).filter(w => new RegExp(src, 'i').test(w.name)).length, LIVE_FILE_RE.source);
// Board Sync rounds a device runs from now on (each Link.attempt), and how many so far.
const countRounds = p => p.evaluate(() => {
  const l = window.__board21.link;
  if (!l.__counted) { const at = l.attempt; l.attempt = function () { window.__rounds = (window.__rounds || 0) + 1; return at.apply(this, arguments); }; l.__counted = true; }
  window.__rounds = 0;
});
const roundsRun = p => p.evaluate(() => window.__rounds || 0);
// Waits until a device has run no round for ms (at most tries times), so a round left over from before isn't counted,
// then counts from 0 again. A page deleted a moment ago goes first: its records go once its Undo is over (Pages.purge),
// and that change is sent in a round of its own.
const settleRounds = async (p, ms = 4000, tries = 5) => {
  await p.waitForFunction(() => !window.__board21.pages.purges.size, null, { timeout: 30000 }).catch(() => {});
  for (let i = 0; i < tries; i++) { await countRounds(p); await p.waitForTimeout(ms); if (!await roundsRun(p)) break; }
  await countRounds(p);
};
// Settings › Live sync's switch set on or off, as a teacher does, then Settings closed. Resolves to whether it was there.
const liveSwitch = async (p, on) => {
  await openSettings(p);
  const sw = p.locator('#settings [data-act="live-auto"]'), there = await sw.count() > 0;
  if (there && (await sw.first().getAttribute('aria-checked') === 'true') !== !!on) { await sw.first().click(); await p.waitForTimeout(300); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  return there;
};
// Short waits for pairing through the folder (Live.waits, ms), as LIVE_SHORT for the rest. look, lookFast, lookHidden:
// how often Live looks at the folder (visible, visible and waiting, hidden); reread: a live file read again anyway;
// linger: a code let go stays registered; answer: a dial with no answer lets go; reply: no config or codeRegistered on an
// open socket; crossed: the higher id knocks when crossed starts bring nothing; guestWait: a drop's guest waits for the
// host's knock after a wake; again: a failed dial's knock for that peer (60 s); writeGap: between live-file writes; reopen: the most a knocker waits to open its socket
// again. The rest stay as labs ships them, and the suites move the clock (setClock) past them.
const AUTO_SHORT = { look: 1000, lookFast: 400, lookHidden: 3000, reread: 3000, linger: 4000, answer: 3000, reply: 2000, crossed: 5000, guestWait: 3000,
  again: 5000, writeGap: 400, reopen: 1500, fresh: 12 * 36e5, refresh: 11 * 36e5, newcomer: 3 * 60e3, dropHold: 13 * 60e3, pause: 10 * 60e3, unreach: 5 * 60e3,
  unreachLong: 36e5, keep: 60 * 864e5 };
const autoWaits = (p, w = {}) => p.evaluate(w => Object.assign(window.__board21.live.waits, w), Object.assign({}, LIVE_SHORT, AUTO_SHORT, w));
// Every frame of a page, the board's too, notes each note it plays (window.__audio, one entry for each AudioContext): when
// it was set (wall, the wall clock), and its start (s) and stop (e) on the sound's clock, in seconds from then.
const RING_SPY = () => {
  const Real = window.AudioContext || window.webkitAudioContext;
  if (!Real) return;
  window.__audio = [];
  window.AudioContext = function () {
    const c = new Real(), rec = { notes: [] };
    window.__audio.push(rec);
    const mk = c.createOscillator.bind(c);
    c.createOscillator = () => {
      const o = mk(), start = o.start.bind(o), stop = o.stop.bind(o), n = { wall: Date.now(), s: 0, e: 0 };
      o.start = at => { n.s = at - c.currentTime; rec.notes.push(n); return start(at); };
      o.stop = at => { n.e = at - c.currentTime; return stop(at); };
      return o;
    };
    return c;
  };
};

// A pick in a window menu: the menu then closes, as every pick did before choices kept it open, so a suite that picks a
// row and opens the menu again for the next needs no change. Every context runs it (tests/run.js, ownProfile). A suite that
// checks a menu staying open calls keepMenu(page) first. Closed as a tap on the window's name closes it; from the
// keyboard, the keyboard goes on from the name, as it did.
const MENU_PICKS = () => {
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('#menu [data-act="widget"], #menu-sub [data-act="widget"]');
    if (!b || window.__keepMenu || b.disabled || b.getAttribute('aria-disabled') === 'true') return;   // (a greyed row does nothing)
    const keys = e.detail === 0;
    setTimeout(() => {
      const label = document.querySelector('#menu.open') && document.querySelector('.win-label.open');
      if (!label) return;
      label.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      if (keys) label.focus();
    }, 0);
  }, true);
};
const keepMenu = p => p.evaluate(() => { window.__keepMenu = true; });
// A device that lists a microphone, as most classroom laptops and smartboards do, so the Widget Picker shows the Noise
// Meter. An init script, or run in a page before the Widget Picker opens, which checks again.
const MIC_LISTED = () => { const md = navigator.mediaDevices; if (md) md.enumerateDevices = async () => [{ kind: 'audioinput', deviceId: '', groupId: '', label: '', toJSON() { return {}; } }]; };

// An iPad or iPhone, as board.js and sdk/app.js tell one.
const APPLE = () => { if (window.top !== window) return; Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }); };

// ---- The 21Board Helper (helper/), for real, in full Chromium (channel 'chromium'), which loads extensions. The
// headless shell the other suites use doesn't. Every address there is, real names too, answers from here over https, with
// a certificate made for the run and thrown away after. Nothing leaves this machine.
//   site(q, r, url)   answers every host but 21Board's. url: a URL. q: the request, and r: the response
//   opts.ext          the Helper's folder, or null for a Chrome with none. Left out: one built for this board
//   opts.change(dir)  changes the Helper's files before Chrome starts
//   opts.context      more options for the browser's context
//   opts.late         the Helper can come and go while Chrome runs: dev.add(), dev.drop()
// Gives { c, p (a page), at (21Board's address), asked (every request to a website), sw() (the Helper's background page),
// add(), drop(), close() }.
const helperDirs = [];
process.on('exit', () => { for (const d of helperDirs) fs.rmSync(d, { recursive: true, force: true }); });
const helperBuild = (dir, more = []) => { require('child_process').execFileSync(process.execPath, [path.join(ROOT, 'tools', 'helper.js'), '--origin', 'https://board.example', '--version', '1.0.0', '--out', dir].concat(more), { stdio: 'pipe' }); return dir; };
async function helperChrome(site, opts = {}) {
  const https = require('https'), dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'b21helper-')), file = n => path.join(dir, n), asked = [];
  helperDirs.push(dir);
  require('child_process').execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', file('k'), '-out', file('c'), '-days', '2', '-subj', '/CN=stand-in'], { stdio: 'pipe' });
  const server = https.createServer({ key: fs.readFileSync(file('k')), cert: fs.readFileSync(file('c')) }, (q, r) => {
    const url = new URL(q.url, 'https://' + q.headers.host);
    if (url.hostname === 'android.clients.google.com') { r.writeHead(404); return r.end(); }   // (Chrome checks in by itself, now and then)
    if (url.hostname !== 'board.example') { asked.push(q.method + ' ' + url.href); return site(q, r, url); }
    const f = path.join(ROOT, decodeURIComponent(url.pathname).replace(/\/$/, '/index.html')), there = f.startsWith(ROOT + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile();
    r.writeHead(there ? 200 : 404, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    r.end(there ? fs.readFileSync(f) : '');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const ext = 'ext' in opts ? opts.ext : helperBuild(file('ext')), port = server.address().port;
  if (opts.change) opts.change(ext);
  const args = ['--ignore-certificate-errors', '--no-proxy-server', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--no-pings',
    `--host-resolver-rules=MAP *:443 127.0.0.1:${port}, MAP * ~NOTFOUND`].concat(opts.late ? ['--enable-unsafe-extension-debugging'] : ext ? [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] : []);
  const c = await chromium.launchPersistentContext(file('profile'), Object.assign({ channel: 'chromium', headless: true, args, viewport: { width: 1408, height: 860 } }, opts.context, opts.late ? { ignoreDefaultArgs: ['--disable-extensions'] } : {}));
  await c.addInitScript(MENU_PICKS);
  const cdp = opts.late && await c.browser().newBrowserCDPSession(), theirs = w => w.url().startsWith('chrome-extension://');
  let id = '';
  const dev = { c, p: await c.newPage(), at: 'https://board.example/', asked, late: !!opts.late,
    sw: async () => c.serviceWorkers().find(theirs) || c.waitForEvent('serviceworker', { predicate: theirs, timeout: 10000 }),
    add: async () => { id = (await cdp.send('Extensions.loadUnpacked', { path: ext })).id; },
    drop: () => cdp.send('Extensions.uninstall', { id }),
    close: async () => { await c.close().catch(() => {}); server.close(); server.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true }); } };
  return dev;
}
// '' when full Chromium and openssl are here to run the Helper, or why not.
async function helperMissing() {
  try { require('child_process').execFileSync('openssl', ['version'], { stdio: 'pipe' }); } catch (e) { return 'openssl isn’t installed'; }
  try { await (await chromium.launch({ channel: 'chromium', headless: true })).close(); return ''; } catch (e) { return 'full Chromium isn’t installed: ' + String(e.message).split('\n')[0]; }
}

// The folder this file is in, for a suite's fixtures: path.join(TESTS_DIR, 'fixtures', …).
const TESTS_DIR = __dirname;
// For tests/run.js: the board's address once its server is up, the suite running, and the counts so far.
const setBase = b => { BASE = b; };
const setSuite = t => { SUITE = t; };
const counts = () => ({ passes, fails, skips });

// ---- Board in Chrome (the labs-chrome experiment): the real 21Board Helper in full Chromium, and Chrome Sync between
// two of its profiles. Full Chromium (channel 'chromium') loads unpacked extensions; the default headless shell doesn't.
// These flags keep it off the Internet: every name but the tests' own maps to nowhere.
const HELPER_NET = ['--disable-sync', '--disable-background-networking', '--no-pings', '--disable-component-update', '--no-proxy-server',
  '--host-resolver-rules=MAP *.test 127.0.0.1, MAP *.ccsd21.org 127.0.0.1, MAP accounts.google.com 127.0.0.1, MAP * ~NOTFOUND'];
// A test build of the Helper for this origin and base, in a folder of its own (tools/labs-helper.js --test). opts.parts,
// opts.version.
// Each build's folder is deleted when the tests end.
const labsDirs = [];
process.on('exit', () => { for (const d of labsDirs) try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* left */ } });
function labsBuild(origin, base, opts = {}) {
  const os = require('os'), { execFileSync } = require('child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b21helper-'));
  labsDirs.push(dir);
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'labs-helper.js'), '--test', '--origin', origin, '--base', base, '--out', dir, '--version', opts.version || '0.2.0']
    .concat(opts.parts ? ['--parts', opts.parts] : []), { stdio: 'pipe' });
  return dir;
}
// A Chrome profile of its own with the Helper in ext (or none). opts.late: CDP may load and remove extensions
// (Extensions.loadUnpacked, Extensions.uninstall). Returns { ctx, outside (requests that left the tests' sites), sw(),
// cdp(), restart(more), close() }. restart() closes Chrome and opens it again on the same profile, as a browser restart
// does, with more flags if given, and gives a new ctx. close() deletes the profile's folder too.
async function helperProfile(ext, opts = {}) {
  const os = require('os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b21prof-'));
  const args = HELPER_NET.concat(ext ? [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] : [], opts.late ? ['--enable-unsafe-extension-debugging'] : [], opts.args || []);
  const outside = [];
  const launch = async (more = []) => {
    const c = await chromium.launchPersistentContext(dir, Object.assign({ channel: 'chromium', headless: true, args: args.concat(more), viewport: opts.viewport || { width: 1100, height: 760 } },
      opts.late ? { ignoreDefaultArgs: ['--disable-extensions'] } : {}));
    c.on('request', r => { const u = r.url(); if (/^(chrome|chrome-extension|data|about|blob|devtools|mailto):/.test(u)) return; const h = new URL(u).hostname; if (!/\.test$/.test(h) && !/(^|\.)ccsd21\.org$/.test(h) && h !== 'accounts.google.com') outside.push(u); });
    return c;
  };
  let cdpS = null;
  const P = { ctx: await launch(), dir, outside };
  P.sw = async (ms = 10000) => P.ctx.serviceWorkers().find(w => w.url().startsWith('chrome-extension://')) || P.ctx.waitForEvent('serviceworker', { timeout: ms });
  P.cdp = async () => cdpS || (cdpS = await P.ctx.browser().newBrowserCDPSession());
  P.restart = async more => { await P.ctx.close(); cdpS = null; P.ctx = await launch(more); return P.ctx; };
  P.close = async () => { await P.ctx.close().catch(() => {}); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* left */ } };
  return P;
}
// Whether full Chromium is here to run the Helper: '' if so, or why not.
async function labsMissing() {
  try { const p = await helperProfile(null); await p.close(); return ''; } catch (e) { return 'full Chromium (channel chromium) isn’t installed: ' + String(e.message).split('\n')[0]; }
}
// ---- Board in Chrome, the fake (labs-chrome). One Chrome Sync shared by several devices, as Google's side would hold
// it, with every change heard by every device at once. Each device is a plain board context whose top page runs the
// Helper's real cs.js with a stand-in chrome.runtime; its messages reach the real store.js in Node, against this
// shared area and the device's own local storage. Only Chrome is faked, never the Helper. IT's policy is hub.policy.
const HELPER_SRC = path.join(ROOT, 'extension');
function chromeSync(opts = {}) {
  const { FakeArea } = require(path.join(HELPER_SRC, 'test', 'fake-storage.js'));
  const area = new FakeArea({ name: 'sync', throttle: false });
  const hub = {
    area, devs: new Set(), policy: Object.assign({ boardInChrome: true, clearBoardInChrome: false, frameSites: [], keepLinks: true }, opts.policy),
    held: false, heldKeys: new Set(),   // held: changes aren't heard (Chrome Sync slow); heard all at once by release()
    tell(m) { for (const d of hub.devs) d.tell(m); },
    release() { const keys = Array.from(hub.heldKeys); hub.held = false; hub.heldKeys.clear(); if (keys.length) hub.tell({ b21ev: 'changed', keys }); },
    async setPolicy(p) { Object.assign(hub.policy, p); for (const d of hub.devs) { await d.store.clearOnce(); d.tell({ b21ev: 'ready' }); } },
    keys: () => Array.from(area.items.keys()).filter(k => k.startsWith('b21.')).sort(),
    item: k => area.items.get(k),
    // A device's file as the Helper gives it back (null: none, or not whole).
    text: async dev => { const r = await hub.reader.run('get', { dev }); return r.text || null; }
  };
  hub.reader = require(path.join(HELPER_SRC, 'store.js')).make({ sync: area, local: new FakeArea({ name: 'local', throttle: false, quota: false }) });
  area.onChanged.addListener(ch => {
    const keys = Object.keys(ch).filter(k => k.startsWith('b21.'));
    if (!keys.length) return;
    hub.reader.sweep().catch(() => {});   // (as the Helper's worker does at each change: turned off, what arrives late goes)
    if (hub.held) { for (const k of keys) hub.heldKeys.add(k); return; }
    hub.tell({ b21ev: 'changed', keys });
  });
  return hub;
}
// A device with the Helper: { c, p, store, asks, close() }. opts: viewport, ua (a user agent: "CrOS" in it makes it a
// Chromebook), pid and loc (Chrome's device attributes), drive (the fake Drive picker), limits, helper: false (no
// Helper), late: true (the Helper arrives on dev.arrive()).
async function helperDevice(browser, hub, opts = {}) {
  const { FakeArea } = require(path.join(HELPER_SRC, 'test', 'fake-storage.js'));
  const B21Store = require(path.join(HELPER_SRC, 'store.js'));
  const local = new FakeArea({ name: 'local', throttle: false, quota: false });
  const store = B21Store.make({ sync: hub.area, local, policy: () => B21Store.policyOf(hub.policy, null, false), limits: opts.limits || { min: 1000, hour: 100000 } });
  const c = await browser.newContext(Object.assign({ viewport: opts.viewport || { width: 1280, height: 720 } }, opts.ua ? { userAgent: opts.ua } : {}));
  if (opts.drive) await c.addInitScript(DRIVE_PICK);
  const pages = new Set();
  const dev = {
    c, local, store, asks: [], pid: opts.pid || '', loc: opts.loc || '',
    tell(m) { for (const p of pages) p.evaluate(m => { if (window.__b21on) window.__b21on(m); }, m).catch(() => {}); },
    async close() { hub.devs.delete(dev); await c.close().catch(() => {}); }
  };
  if (opts.helper !== false) {
    await c.exposeBinding('__b21send', async (src, m) => {
      if (!m || typeof m.b21 !== 'string' || src.frame !== src.page.mainFrame()) return undefined;
      dev.asks.push(m.b21);
      if (m.b21 === 'hello') {
        const pol = B21Store.policyOf(hub.policy, null, false);
        return Object.assign({ ext: '0.2.0', v: 1, parts: { chrome: pol.boardInChrome ? 'on' : 'paused', frames: 0, links: pol.keepLinks } }, await store.run('hello', {}), { pid: dev.pid, loc: dev.loc, asset: '' });
      }
      return store.run(m.b21, m);
    });
    const cs = fs.readFileSync(path.join(HELPER_SRC, 'cs.js'), 'utf8');
    const script = `(() => { if (window !== top || !/^https?:$/.test(location.protocol)) return;
      const rt = { id: 'helper', getManifest: () => ({ version: '0.2.0' }), sendMessage: m => window.__b21send(m), onMessage: { addListener: f => { window.__b21on = f; } } };
      try { window.chrome = Object.assign(window.chrome || {}, { runtime: rt }); } catch (e) { window.chrome = { runtime: rt }; }
      ${cs}
    })();`;
    // late: the Helper arrives after the board is open, as a force-install does (its worker injects cs.js; arrive()).
    if (opts.late) dev.arrive = () => Promise.all(Array.from(pages).map(p => p.evaluate(script).catch(() => {})));
    else await c.addInitScript({ content: script });
  }
  dev.p = await c.newPage();
  pages.add(dev.p);
  c.on('page', p => pages.add(p));
  hub.devs.add(dev);
  return dev;
}
// Board in Chrome's state on a device, and its waits shortened as Board Sync's are (SHORT).
const CHAN_SHORT = { ask: 3000, find: 4000, fresh: 1500, settle: 400, look: 400 };
const chanWaits = (p, w = {}) => p.evaluate(w => Object.assign(window.__board21.chan.waits, w), Object.assign({}, CHAN_SHORT, w));
const chanState = p => p.evaluate(() => { const C = window.__board21.chan; return Object.assign({ on: C.on(), shown: C.shown() }, C.rec()); });

// Chrome Sync between two Helper profiles: every 100 ms, each profile's chrome.storage.sync is read in its worker,
// diffed with the last copy, and its changes written into the other profile. opts.hold(key): keep that key back.
// Returns { stop(), tick() }.
function relaySync(A, B, opts = {}) {
  const last = new Map([[A, null], [B, null]]);
  let stopped = false, busy = null;
  const read = async P => { const w = P.ctx.serviceWorkers().find(x => x.url().startsWith('chrome-extension://')); if (!w) return null; try { return { w, v: await w.evaluate(() => chrome.storage.sync.get(null)) }; } catch (e) { return null; } };
  const tick = () => busy || (busy = (async () => {
    for (const [X, Y] of [[A, B], [B, A]]) {
      const x = await read(X), y = await read(Y);
      if (!x || !y) continue;
      const was = last.get(X) || {}, set = {}, rm = [];
      for (const [k, v] of Object.entries(x.v)) if (JSON.stringify(v) !== JSON.stringify(was[k]) && !(opts.hold && opts.hold(k))) set[k] = v;
      for (const k of Object.keys(was)) if (!(k in x.v)) rm.push(k);
      last.set(X, x.v);
      if (!Object.keys(set).length && !rm.length) { if (!last.get(Y)) last.set(Y, y.v); continue; }
      await y.w.evaluate(async ({ set, rm }) => { if (Object.keys(set).length) await chrome.storage.sync.set(set); if (rm.length) await chrome.storage.sync.remove(rm); }, { set, rm }).catch(() => {});
      const yv = Object.assign({}, y.v, set); for (const k of rm) delete yv[k];
      last.set(Y, yv);
    }
  })().finally(() => { busy = null; }));
  (async () => { while (!stopped) { await tick(); await new Promise(r => setTimeout(r, 100)); } })();
  return { stop: () => { stopped = true; }, tick };
}

module.exports = {
  HELPER_NET, labsBuild, helperProfile, labsMissing, relaySync, chromeSync, helperDevice, CHAN_SHORT, chanWaits, chanState,
  chromium, http, fs, path, ROOT, OUT, TYPES, ghEscape, VERBOSE, ok, skip, freeBoard, openSettings, settingsStill, setTheme, lockBoard,
  unlockBoard, setCornerClock, renamePage, fillNote, DEV_WIDGET, AWAY, DEV_ROUTES, DRIVE_PICK, CLOCK, setClock,
  driveDevice, readFolder, fileText, putText, readPhotos, addPhotos, ownFile, deliver, dupFolder, seedFolder,
  setUpSync, setupStep, setupSaid, SHORT, syncWaits, nameDevice, linkFolder, syncNow, shownBoard, sorted, sameBoards, notesText,
  loseLedger, typeNote, addNote, noteOf, addWin, winList, copiesOf, ikOf, saveData, syncDev, exchange, ownJSON, hear,
  heard, eventually, readHistory, writeHistory, OLD_NOTE, OLD_HIST_NOTE, STORAGE_FAULTS, storedRecords, release, wordsOf, pictureCards,
  stamped, STAMPED, SITES, deploy, marked, parts, updateCheck, UPDATE_WAITS, boardUp, endWelcome, fontsIn, VID, VID2, YT_TITLES, YT_LABEL, OEMBED,
  EMBED, EMBED_CODE, PLAYLIST_EMBED, D1, D2, RK, V1, V2, VH, VIMEO_TITLES, DRIVE_EMBED, VIMEO_EMBED, VIMEO_OEMBED,
  DRIVE_OPEN, VIMEO_OPEN, DRIVE_LABEL, S1, S2, SE, SP, SLIDES_EMBED, SLIDES_BAR, SLIDES_OPEN, SLIDES_LABEL, SLIDES_CODE, VMSG, vidFrames,
  DRIVE_CODE, VIMEO_CODE, stubVideos, ytWin, ytLook, ytFrames,
  ytMenu, ytData, ytChoose, ytShow, ytBox, ytHistory, ytPick, picWin, picLook, vfLook, vfData, PICKER, putFile, dropFile, ownProfile, picData, picConf, picMenu, picOpen, picFile, makePdf, pdfLook, pdfData,
  FIXTURE, picWins, drawPic, PMSG, padGif, padWebp, pngChunk, PNG_SIG, pngHeader, apng, alphaAt, frameNamed, ttIn, ttUp, TT_RWC, ttPlan, ttRun, setLanguage, defaultLanguage,
  oneFile, leftovers, sendFiles, copyPic, copyText, contentOf, contrast, rgbOf, hexOf, mixOf, hslOf, hueGap, ZC, CH_AUDIO, CH_WATCH, NP_STYLES, WX_HOSTS, WX_AT, WX_FIX, wxShift,
  stubWeather, WXT, TESTS_DIR, RING_SPY, MENU_PICKS, keepMenu, MIC_LISTED, APPLE, helperBuild, helperChrome, helperMissing, liveHelperDev, setBase, setSuite, counts, RUNNING, castHits, matchServer, CAST16, LIVE_SHORT,
  liveWaits, liveDev, liveState, pairLive, typeAndTime, LIVE_FILE_RE, liveName, liveRecord, liveWrites, countRounds, roundsRun, settleRounds,
  liveSwitch, AUTO_SHORT, autoWaits, fitsIn, rawPeer, rawOf
};
