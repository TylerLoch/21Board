/*
 * 21Board — Node test of Board Sync's merge (board-merge.js), no browser:  node tests/merge.js
 * Its § numbers are the sections of docs/BOARD-SYNC.md.
 *
 * Loads the "// #region Board Sync merge" region of board-merge.js (and board.js's hash53, clone, and sameJSON, by name) into a vm,
 * then checks:
 *   - the rules table (spec §4.1), case by case, with two or three simulated devices;
 *   - the theme, accent color and text style, the board's on every device: the later change wins, a device that never
 *     changed them never overwrites, joining, an empty folder (two or three set up at once), switching, linking again,
 *     files from 2026.11.16-3 (no theme or accent version) and 2026.11.16-4 (no text style version), a device
 *     still on 2026.11.16-4 in the folder, and devices updated from it;
 *   - reading a device file: cut, mixed and edited files are refused, a whole one is read, a bad unit is skipped;
 *   - ids no window, page, or device can have, in a file from this release or 2026.12.28-2 (its region, as it shipped, in
 *     tests/fixtures): the unit is left out, the other devices agree, and nothing is deleted. A device whose own board
 *     has them syncs again once updated, with nothing lost;
 *   - a new board's "Page 1" while its welcome is open or synced: never stamped at any Size, shape, or background, and
 *     a folder with a board is taken whole;
 *   - pictures in windows' content: which go to Photos, device files that name them there, a name and its picture one
 *     version on every device, a window that keeps what it has (or waits, if new) while its picture is on its way, a
 *     copy that waits for its picture, files read strictly, and a device still on 2026.11.18-12 (its region, as it
 *     shipped, in tests/fixtures);
 *   - a window's language and the default widget language: the later change wins, a clash copy keeps the original's,
 *     a device that updates from 2026.11.27-1 (its region, as it shipped, in tests/fixtures) never stamps English over
 *     a language chosen elsewhere (Rule 1), and a window's language never brings back a deleted window or page, held
 *     here or deleted on 2026.11.27-1, whose fingerprints and files it leaves as they were (Rule 2);
 *   - a randomized run: devices editing pages and windows, Google Drive delivering files late, out of order, twice,
 *     as conflict copies or not at all, devices unlinked, linked again, switched to another folder and back, away
 *     for months, busy windows, stale tabs writing over a merge, lost files and ledgers, the theme, accent and text
 *     style changed now and then (and before set-up), windows' languages now and then, some devices on 2026.11.27-1
 *     updated as they go, every tenth note holding a picture that Google Drive sometimes brings minutes after the file
 *     naming it, in some runs two or more devices setting up the folder at once, and in some, devices still on
 *     2026.11.16-4, updated as they go. After a final full exchange, an oracle
 *     checks that every device shows the same board (and theme, accent and text style, but for a device that keeps its
 *     own text style), that nothing anyone typed is lost unless a device that showed it changed or deleted it, that no
 *     clash is left, that no version is copied twice, that nobody writes again, that nothing deleted comes back unless
 *     someone edited it without having seen the deletion, and that the theme, accent and text style are the latest
 *     choice made for the folder (or, before any, the text style each updated device had), that a window whose
 *     language was only ever chosen as one value shows it; and in the runs with
 *     devices on 2026.11.16-4, that the file of a device that then leaves for good is removed two months on;
 *   - pinned widgets: a pin and its name, content, config, language, and size on every device, a window's pin, two
 *     devices pinning, renaming, unpinning, or typing at once, a copy pin, closing a pinned window quietly, Unpin
 *     from a window or from Settings, Delete this copy, Bring back (after its tombstone was collected too), sync.v
 *     above 2 (Merge.SYNC_V) from a board's first pin and 2 byte for byte without one, a device still on 2026.11.29-4
 *     (its region, as it shipped, in tests/fixtures) forced to update, a take that brings every pin, a lost ledger, and
 *     window numbers moved at start;
 *   - a saved 21Timer window that becomes a Timer as 21Board starts: two devices make one Timer with the same wid, and a
 *     device on an older release that moves its 21Timer meanwhile ends with the others' one Timer too; and the same for a
 *     saved Picture window that becomes a Player, with its picture, fit, and language, where the later change wins
 *     between a Picture window a device on an older release changed and the Player it became;
 *   - a Player's picture, one field down in its content (picture.src), named in Photos like any other;
 *   - the teacher's own images: each one a file in Photos whatever its size, added, renamed, and deleted on every device,
 *     sync.v 4 while the file has one, and a device on an older release, which merges no such file until it's updated.
 *     The randomized run has them too, in Mine and in windows;
 *   - Board in Chrome: a window goes without the images its content and settings carry, whose fingerprint they aren't in,
 *     and each device keeps the ones it has, through edits, clashes, deletions, and pins. Then between Chrome and a folder,
 *     each way and in each order: one list, with its images on every device. A folder's file is byte for byte as before. Runs
 *     of their own in Chrome, and of devices that move between Chrome and a folder, check it after every round;
 *   - Live sync beside Chrome: the live device's file carries every image, page photo, and picture, and Mine, and brings each
 *     one the other lacks, as the same version, written once. Chrome's file never does. Runs of their own, whose devices go
 *     live and end it as they go, check that it settles and that no image is lost;
 *   - old photos the board moves to images by itself, which is no change of anyone's: on two devices at once, on one
 *     that hasn't seen a change made after another moved them, and in content an older release changed meanwhile, there is
 *     no clash and no copy, and an image deleted from Mine stays deleted. A file with a move is sync.v 5, which a device on
 *     2026.12.25-2 leaves alone. The randomized run moves them too;
 *   - a Mini Browser's bookmarks: the later change wins the website, and the bookmarks of both stay, with no copy; also
 *     in random runs of three devices, and with a window pinned on another device;
 *   - that the oracle bites: the same run with plain "later wins" content, and with the first draft's rules for
 *     removing old device files and tombstones, must fail.
 * The randomized run also pins, types in pins, renames, unpins, deletes copy pins, brings them back, writes a pinned
 * window's own content as an older tab would, and opens and closes windows of pins; starts devices on 2026.11.29-4,
 * updated as they go; and now and then starts 21Board again on a device, moving window numbers.
 * Options: node tests/merge.js [runs-scale] (0.1 for a quick look; default 1). For a deeper run, MERGE_LANG sets the
 * share of steps that also choose a window's language (default 0.02), MERGE_OLD the share of devices that start on
 * 2026.11.27-1 (default 0.25), MERGE_PIN the share of steps that also do something with pins (default 0.03), and
 * MERGE_OLD29 the share of devices that start on 2026.11.29-4 (default 0.2).
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'board.js'), 'utf8'), MERGE = fs.readFileSync(path.join(__dirname, '..', 'board-merge.js'), 'utf8');
const start = MERGE.indexOf('// #region Board Sync merge'), end = MERGE.indexOf('// #endregion Board Sync merge', start);
if (start < 0 || end < 0) throw new Error('board-merge.js: the "Board Sync merge" region is missing');
const named = (re, what) => { const m = re.exec(SRC); if (!m) throw new Error(`board.js: ${what} not found`); return m[0]; };
const fnText = name => {   // a function declaration, up to its closing brace at the same indent
  const i = SRC.indexOf(`function ${name}(`), indent = SRC.slice(SRC.lastIndexOf('\n', i) + 1, i);
  const j = SRC.indexOf(`\n${indent}}`, i);
  if (i < 0 || j < 0) throw new Error(`board.js: function ${name} not found`);
  return SRC.slice(i, j + indent.length + 2);
};
// (vm.compileFunction, in this context: code run in a context of its own reaches Math, JSON... through the
// context's interceptors, many times slower)
const region = text => vm.compileFunction([named(/const clone = .*;/, 'clone'), named(/const sameJSON = .*;/, 'sameJSON'), fnText('hash53'), text, 'return Merge;'].join('\n'), [], { filename: 'board-merge.js' })();
let Merge = region(MERGE.slice(start, end));   // (let: a device on an older release runs with its region in place, see asRel)
// 2026.11.27-1: its region as it shipped (tests/fixtures), unchanged since 2026.11.26-11. It has no window language and
// no default widget language.
const R27 = fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.11.27-1.js'), 'utf8');
const Merge27 = region(R27);
// A device still on 2026.11.16-4, which doesn't know the text style: all that handles the theme, accent and text style
// goes through STYLE_PARTS, so 2026.11.27-1's region without the text style in it writes and reads that release's file
// and fingerprint. Its merge rules are 2026.11.27-1's (without the text style), not 2026.11.16-4's, which also lacks
// 2026.11.17-1's merge fixes. (The cases here, and runs with devices on it (variant.old), pass with 2026.11.16-4's own
// merge region in its place too.) Merge6, the same for 2026.11.17-6, which doesn't know accentColor.
const PARTS_NOW = "STYLE_PARTS = ['theme', 'accent', 'letters', 'accentColor']";
const older = parts => (R27.includes(PARTS_NOW) ? region(R27.replace(PARTS_NOW, `STYLE_PARTS = ${parts}`)) : null);
const Merge4 = older("['theme', 'accent']"), Merge6 = older("['theme', 'accent', 'letters']");
// 2026.11.18-12: its region as it shipped (tests/fixtures), unchanged through 2026.11.18-14, the last release before
// window pictures moved to Photos. It reads a device file only if its sync.v is 1, and keeps pictures inside its own file.
const MergeOld = region(fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.11.18-12.js'), 'utf8'));
// 2026.11.29-4: its region as it shipped (tests/fixtures), the last before pins. It reads sync.v 1 and 2 only: a file
// above 2 is a newer 21Board's to it, and it merges nothing from one.
const Merge29 = region(fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.11.29-4.js'), 'utf8'));
// 2026.12.07-3: its region as it shipped (tests/fixtures), the last before PDFs. It skips a window whose content names a
// .pdf in Photos.
const Merge7 = region(fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.12.07-3.js'), 'utf8'));
// 2026.12.25-2: its region as it shipped (tests/fixtures), the last before the board moved First/Then's old photos. It
// reads sync.v 4, and a version's 'moved' is a device's to it.
const Merge25 = region(fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.12.25-2.js'), 'utf8'));
// 2026.12.28-2: its region as it shipped (tests/fixtures), the last that took any id (see ids).
const Merge28 = region(fs.readFileSync(path.join(__dirname, 'fixtures', 'merge-2026.12.28-2.js'), 'utf8'));
// The helpers the board passes in, taken from board.js as they are.
const H = vm.compileFunction([named(/const TITLE_H = \d+;/, 'TITLE_H'), named(/const r2 = .*;/, 'r2'), named(/const scaleRect = .*;/, 'scaleRect'),
  named(/const BG_RENAMED = .*;/, 'BG_RENAMED'), named(/const bgColor = .*;/, 'bgColor'), fnText('normalizePhotoSettings'),
  named(/const BASE_W = .*;/, 'BASE_W'), named(/const canvasFor = .*;/, 'canvasFor'), named(/const UID_RE = .*;/, 'UID_RE'), named(/const PHOTO_FILE_RE = .*;/, 'PHOTO_FILE_RE'),
  'return { scaleRect, bgColor, normalizePhotoSettings, canvasFor, UID_RE, PHOTO_FILE_RE, defaultScale: 0.8 };'].join('\n'), [])();
// The accent a board shows for its settings, the settings choosing one sets, and the accents Board Sync takes (H):
// board.js's accentShown, accentSet, accentKeyOk and accentOk.
const ACC = vm.compileFunction([fnText('luminance'), named(/const PALETTES = \{[\s\S]*?\n  \};/, 'PALETTES'), named(/const ACCENTS = \{[\s\S]*?\};/, 'ACCENTS'),
  named(/const contrast = .*;/, 'contrast'), fnText('customShades'), named(/let lastCustom = .*;/, 'lastCustom'), named(/const accentKey = .*;/, 'accentKey'), fnText('accentOf'),
  named(/const accentOk = .*;/, 'accentOk'), named(/const accentKeyOk = .*;/, 'accentKeyOk'), named(/const accentWith = .*;/, 'accentWith'), named(/const accentSet = .*;/, 'accentSet'),
  named(/const accentShown = .*;/, 'accentShown'), 'return { accentShown, accentSet, accentKeyOk, accentOk };'].join('\n'), [])();
const { accentShown, accentSet } = ACC;
Object.assign(H, { accentOk: ACC.accentKeyOk, accentColorOk: ACC.accentOk });
// 2026.11.17-6's: its eight accents (a device or tab on it passes these, see asRel)
const H6 = Object.assign({}, H, { accentOk: k => ['blue', 'purple', 'pink', 'red', 'orange', 'green', 'teal', 'slate'].includes(k) });
const clone = v => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else fails++; if (!cond || process.env.VERBOSE) console.log((cond ? '  ✓ ' : '  ✗ FAIL ') + msg); };

// The images a content names ('img:' and 24 hex digits), by those digits, and the content without the ones it carries.
const namesIn = v => { const { b21pics, ...rest } = v && typeof v === 'object' ? v : {}; return Array.from(new Set((JSON.stringify(rest).match(/"img:[0-9a-f]{24}"/g) || []).map(x => x.slice(5, 29)))); };
const without = v => { if (!v || typeof v !== 'object' || !('b21pics' in v)) return v; const { b21pics, ...rest } = v; return rest; };
const HC = () => Object.assign({}, H, { bare: true });   // (the helpers a device in Chrome passes)

// ---------------------------------------------------------------------
// A simulated device: its records (as IndexedDB holds them), its view of the folder, and Link's round (B's code, in
// short), all with fake time.
// ---------------------------------------------------------------------
const DAY = 864e5, MIN = 60e3, IDLE = 2 * MIN, UNDO = 20000, KEEP = 60 * DAY;
const W = { NOTES: 'notes', TIMER: 'timer', TASK: 'task-timer', SKETCH: '21sketch' };
const isLater = w => w === 'timer' || w === 'dice' || w === 'traffic-light' || w === 'image' || w === 'youtube-player' || w === 'mini-browser';
const isSingle = w => w === '21sketch';
let NOW = Date.UTC(2026, 10, 2, 13);
let rnd = () => Math.random();
const pick = (a, r = rnd) => a[Math.floor(r() * a.length)];
const token = v => (v && typeof v === 'object' ? (typeof v.text === 'string' ? v.text : Array.isArray(v.tasks) ? v.tasks[0] : null) : null);
let LOG;
const newLog = () => ({ typed: new Set(), gone: new Set(), dels: [], edits: [], sig: new Map(), writes: 0, fileKnow: new Map(),
  replaced: new Set(), repl: new Map(), spur: [], udels: [], delN: 0, published: new Set(), resetCopies: new Set(), ownConf: new Set(), styles: [], folder: null, langs: new Map(),
  english: [], langFiles: new Map() });
// A name, color, place, setting or Timer state that a device changed while it showed it (folder|unit|mark): it must
// never come back (oracle 7). Typed text is the "lost" oracle's.
const LWW_MARK = /^(n|l|r|c|dur):/;
// Every edit leaves a mark in its value (a unique text, theme, place, name or color), so the oracle can tell which
// edits a device has had on screen: its own, and those a merge wrote here.
const sigsOf = (key, v) => {
  if (!v || typeof v !== 'object') return [];
  const k = { pdata: 'data', pconf: 'conf' }[key.split(':')[0]] || key.split(':')[0];
  if (k === 'data') return [token(v) || (typeof v.duration === 'number' ? `dur:${v.duration}` : null)].filter(Boolean);
  if (k === 'conf') return [`c:${v.theme}`];
  if (k === 'inst' && v.rect) return [`r:${v.rect.x},${v.rect.y},${v.rect.w},${v.rect.h}`];
  if (k === 'board') return [`n:${v.name}`, `l:${v.background && v.background.color}`];
  if (k === 'media' && v.addedAt) return [`p:${v.addedAt}`];
  return [];
};

class Folder {   // the folder in Google Drive: the latest of each file, and every revision written (for late deliveries)
  // (chrome: it's Board in Chrome's copy, where files carry no pictures, and a window's images aren't in its fingerprint)
  constructor(name, chrome) { this.name = name; this.chrome = !!chrome; this.files = new Map(); this.revs = new Map(); }
  write(name, text) { this.files.set(name, text); if (!this.revs.has(name)) this.revs.set(name, []); this.revs.get(name).push(text); }
  remove(name) { this.files.delete(name); }
}

let uidN = 0;
class Device {
  constructor(name, opts = {}) {
    this.label = name; this.name = 'the ' + name;
    this.dev = (name + 'xxxxxxxxxxxx').replace(/[^0-9a-z]/g, 'x').slice(0, 12);
    this.recs = new Map(); this.skew = opts.skew || 0;
    this.link = null;            // link:sync and link:mine-*: { sync, mines: Map }
    this.folder = null; this.chrome = false; this.view = new Map();   // the folder as Drive has brought it here: name -> text
    this.linked = false; this.first = false; this.mode = null;
    this.peers = new Map();      // dev -> decoded peer (the newest good file of each)
    this.decoded = new Map();    // text -> decode result
    this.busy = new Set(); this.stale = new Map(); this.staleBase = new Map(); this.heard = new Set(); this.know = new Set(); this.applied = new Set();
    this.langHeard = new Set(); this.langKnow = new Set();   // (English chosen for a window: see langLost)
    this.lastWid = 0; this.writes = 0; this.away = false; this.blinded = new Set();
    if (opts.old) as4(this);   // (still on 2026.11.16-4)
    this.styleBase = { theme: 'system', accent: 'blue', letters: 'standard' };   // (the theme, accent and text style after its last round: oracle 9)
    this.put('settings', 'settings', { boards: [], deletedBoards: [], deletedAt: {}, lastBoard: 0, activeBoard: 1 });
    if (opts.pages !== false) this.placeholder(opts.first);
  }
  now() { return NOW + this.skew; }
  put(key, type, value, opts = {}) {
    const cur = this.recs.get(key);
    const rec = { key, type, rev: Math.max((cur ? cur.rev : 0) + 1, this.now()), updatedAt: this.now(), by: 't', value: clone(value) };
    if (!opts.blind && opts.was === undefined) this.stale.delete(key);   // (another tab's later write: the stale tab's waiting change is dropped)
    // (a tab that skipped a merged write keeps its old base for that record until it shows one: see Writer)
    // (a record made again after a Reset is based on the one deleted: Raced.gone)
    rec.base = opts.base !== undefined ? opts.base : this.staleBase.has(key) ? this.staleBase.get(key) : cur ? cur.rev : (this.goneRev && this.goneRev.get(key)) || 0;
    if (opts.u) rec.u = 1;
    if (opts.mv) rec.mv = opts.mv;
    // (what this change replaced, as the tab that made it showed it: opts.was for a stale tab; nothing for a stale tab
    // writing back what it showed, or a rescale, which doesn't move windows)
    const before = opts.was !== undefined ? opts.was : cur && cur.value;
    if (LOG && !opts.quiet && !opts.blind && !opts.rescale && before) {
      const now = new Set(sigsOf(key, value)), unit = this.unitsOf(key)[0];
      for (const sg of sigsOf(key, before)) if (LWW_MARK.test(sg) && !now.has(sg)) LOG.replaced.add(`${this.folderName}|${unit}|${sg}`);
    }
    this.recs.set(key, rec);
    if (LOG && !opts.quiet) for (const sg of sigsOf(key, value)) if (!LOG.sig.has(sg)) { const e = { id: LOG.edits.length + 1, units: this.unitsOf(key), by: this.dev, folder: this.folderName }; LOG.edits.push(e); LOG.sig.set(sg, e.id); this.applied.add(e.id); }
    return rec;
  }
  unitsOf(key) {
    const p = key.split(':');
    if (/^(pin|pdata|pconf)$/.test(p[0])) { const r = this.recs.get(`pin:${p[1]}:${p[2]}`); return r && Merge.PIN_UID ? [`${Merge.PIN_UID} ${r.value.wid}`, Merge.PIN_UID] : [Merge.PIN_UID || 'pins']; }
    const b = +p[1], v = this.boardOf(b), uid = v && v.uid;
    if (p[0] === 'board' || p[0] === 'media') return [uid];
    const r = this.recs.get(`inst:${b}:${p[2]}:${p[3]}`);
    return r ? [`${uid} ${r.value.wid}`, uid] : [uid];
  }
  del(key) { const r = this.recs.get(key); if (r) (this.goneRev || (this.goneRev = new Map())).set(key, r.rev); this.recs.delete(key); }
  get settings() { return this.recs.get('settings').value; }
  patch(p) { this.put('settings', 'settings', Merge.patchSettings(this.settings, p)); }
  // ---- the board's own actions (what Pages, openWidget, Notes... do)
  boardOf(b) { const r = this.recs.get(`board:${b}`); return r && r.value; }
  ids() { const st = this.settings, gone = new Set(st.deletedBoards || []); const all = Array.from(this.recs.keys()).filter(k => /^board:/.test(k)).map(k => +k.split(':')[1]).filter(b => !gone.has(b)); return (st.boards || []).filter(b => all.includes(b)).concat(all.filter(b => !(st.boards || []).includes(b)).sort((a, c) => a - c)); }
  nextB() { let m = Math.max(0, +this.settings.lastBoard || 0); for (const k of this.recs.keys()) { const b = +k.split(':')[1]; if (b > m) m = b; } return m + 1; }
  // The untouched first page a new device has: "Page 1", or "My Board" on a device set up before 2026.11.18-12.
  placeholder(name = 'My Board') { const b = this.nextB(); this.put(`board:${b}`, 'board', { id: b, name, background: { color: null, pattern: 'none' }, layout: null, uid: 'u' + (++uidN).toString(36).padStart(8, '0') }); this.patch({ set: { boards: [b], activeBoard: b, lastBoard: b } }); }
  posOf(b) { return (this.boardOf(b) || {}).pos; }
  addPage(name) {
    const ids = this.ids(), b = this.nextB(), at = Math.floor(rnd() * (ids.length + 1));
    const before = ids[at - 1] !== undefined ? this.posOf(ids[at - 1]) : undefined, after = ids[at] !== undefined ? this.posOf(ids[at]) : undefined;
    const pos = before === undefined && after === undefined ? 1 : before === undefined ? after - 1 : after === undefined ? before + 1 : (before + after) / 2;
    const uid = 'u' + (++uidN).toString(36).padStart(8, '0');
    this.put(`board:${b}`, 'board', { id: b, name: name || `Page ${uid}`, background: { color: null, pattern: 'none' }, scale: 0.8, shape: '16:9', layout: { w: 2400, h: 1350 }, uid, pos });
    const order = ids.slice(); order.splice(at, 0, b);
    this.patch({ set: { boards: order, lastBoard: b } });
    return b;
  }
  page(b) { return this.boardOf(b); }
  insts(b) { return Array.from(this.recs.values()).filter(r => r.key.startsWith(`inst:${b}:`)); }
  // An edit that leaves no mark (emptying a window, opening it): other devices are never sure to have seen it.
  markless(b, ik) { const e = { id: LOG.edits.length + 1, units: this.unitsOf(`inst:${b}:${ik}`), by: this.dev, folder: this.folderName }; LOG.edits.push(e); this.applied.add(e.id); }
  touch(unit) { for (const d of LOG.dels) if (d.unit === unit && d.folder === this.folderName && !this.know.has(d.id)) d.justified = true; }
  pageUnit(b) { return (this.boardOf(b) || {}).uid; }
  addWindow(b, widgetId) {
    const used = new Set(this.insts(b).map(r => r.value.widgetId === widgetId ? r.value.n : 0));
    let n = 1; while (used.has(n)) n++;
    const taken = new Set(this.insts(b).map(r => r.value.wid));
    const createdAt = this.now() + (this.lastWid = (this.lastWid + 1) % 1000) / 1000;
    const wid = Merge.newWid(widgetId, Math.round(createdAt), taken);
    const inst = { widgetId, n, open: true, rect: { x: Math.round(rnd() * 1500), y: Math.round(rnd() * 800), w: 400, h: 300 }, z: 1 + this.insts(b).length, maximized: false, createdAt: Math.round(createdAt), wid };
    this.put(`inst:${b}:${widgetId}:${n}`, 'inst', inst);
    if (widgetId !== W.SKETCH) this.type(b, `${widgetId}:${n}`, true);
    this.touch(this.pageUnit(b));
    return `${widgetId}:${n}`;
  }
  value(widgetId) {
    const t = 't' + (++LOG.n);
    // (every fifth note names one of the teacher's own images, with the image, as a widget with an emoji pick does: in the
    // runs with images, see run)
    if (LOG.images && widgetId === W.NOTES && LOG.n % 5 === 2) { LOG.typed.add(t); const src = images()[LOG.n % 12]; return { text: t, icon: 'img:' + imageId(src), b21pics: { [imageId(src)]: src } }; }
    // (and one with a photo as older releases save it, which this release moves to an image, see moveOld. A small one, which
    // stays in the file until then, so that the rest of each run is as it was. ownImages has a big one. Not in Chrome: a picture
    // that isn't an image of b21pics keeps its window on its device, as chromeImages has it.)
    if (LOG.images && !LOG.chrome && widgetId === W.NOTES && LOG.n % 5 === 3) { LOG.typed.add(t); return { text: t, old: images()[1 + 3 * (LOG.n % 4)] }; }
    // (every tenth note also holds a picture, as a widget with pictures would: it goes through Photos, see PICS)
    if (widgetId === W.NOTES) { LOG.typed.add(t); return LOG.n % 10 || LOG.chrome ? { text: t } : { text: t, img: picURL('png', 24576, LOG.n) }; }
    if (widgetId === W.TASK) { LOG.typed.add(t); const run = rnd() < 0.3; return { tasks: [t], running: run, endsAt: run ? this.now() + 5 * MIN : null, secondsLeft: 300, alarm: false }; }
    return { duration: 60 + LOG.n, remaining: 0, endsAt: null };
  }
  shownValue(key) { const r = this.recs.get(key); return r ? token(r.value) : null; }
  type(b, ik, fresh) {
    const key = `data:${b}:${ik}`, old = this.shownValue(key);
    if (old && !fresh) LOG.gone.add(old);   // this device showed it, and replaced it
    const rk = old && `${this.unitsOf(key)[0]}|${old}`;   // (by window: the same text can also be in a copy of it)
    if (old && !fresh && !LOG.repl.has(rk)) LOG.repl.set(rk, { dev: this.dev, folder: this.folderName });
    const v = this.value(ik.split(':')[0]), was = (this.recs.get(key) || {}).value;
    // (in the runs in Chrome, two edits in three keep the image the content names, and its bytes if they're here, as the SDK does)
    if (LOG.chrome && !fresh && was && was.icon && !v.icon && LOG.n % 3) Object.assign(v, { icon: was.icon }, was.b21pics ? { b21pics: was.b21pics } : {});
    this.put(key, 'data', v);
    const iv = this.winVal(b, ik);   // (a copy whose content is changed is an ordinary window: Win.saveContent)
    if (iv.copyOf) { iv.copyOf = null; this.put(`inst:${b}:${ik}`, 'inst', iv, { quiet: true }); }
    this.touchWin(b, ik);
  }
  touchWin(b, ik) { const r = this.recs.get(`inst:${b}:${ik}`); if (r) { this.touch(`${this.pageUnit(b)} ${r.value.wid}`); this.touch(this.pageUnit(b)); } }
  winVal(b, ik) { return clone(this.recs.get(`inst:${b}:${ik}`).value); }
  moveWin(b, ik) { const v = this.winVal(b, ik); v.rect = { x: Math.round(rnd() * 1500) + (++LOG.n % 1000) / 1000, y: Math.round(rnd() * 800), w: 300 + Math.round(rnd() * 300), h: 200 + Math.round(rnd() * 300) }; v.copyOf = null; this.put(`inst:${b}:${ik}`, 'inst', v); this.touchWin(b, ik); }
  confWin(b, ik) {
    const r = this.recs.get(`inst:${b}:${ik}`);
    if (r && r.value.pin && LOG && LOG.ownConf) LOG.ownConf.add(r.value.wid);   // (an older release's config in a pinned window: a copy of it may hold only that)
    const src = LOG.chrome && LOG.n % 3 === 0 ? images()[LOG.n % 12] : null;   // (settings that hold an image, as This or That's do)
    this.put(`conf:${b}:${ik}`, 'conf', Object.assign({ theme: 'c' + (++LOG.n) }, src ? { icon: 'img:' + imageId(src), b21pics: { [imageId(src)]: src } } : {})); this.touchWin(b, ik);
  }
  // The window's menu › Language: saved with the window ('es', 'ru' or 'uk'; English deletes it). Not an edit for the
  // oracle's deletions: a window's language never brings a deleted window or page back. Each choice is noted by window
  // (LOG.langs) for the oracle's language rule, and each English one with the devices that have had it (langLost).
  setLang(b, ik, lang) {
    const v = this.winVal(b, ik);
    if ((v.language || 'en') === (lang || 'en')) return;   // (its own language again: nothing happens, as on the board)
    if (lang && lang !== 'en') v.language = lang; else delete v.language;
    this.put(`inst:${b}:${ik}`, 'inst', v, { quiet: true });
    if (!LOG || !LOG.langs) return;
    const k = `${this.folderName}|${this.pageUnit(b)} ${v.wid}`;
    if (!LOG.langs.has(k)) LOG.langs.set(k, new Set());
    LOG.langs.get(k).add(lang || 'en');
    if (!v.language) { const c = { id: LOG.english.length + 1, k, by: this.dev, folder: this.folderName }; LOG.english.push(c); this.langKnow.add(c.id); }
  }
  // The ledger and this device's own file both lost: an English chosen here that no other device has had, before them or
  // since, until the round that follows, is lost with them. With no entry, it is no version (Rule 1), and the folder's
  // language applies, as on a first set-up. Oracle 11 no longer holds the window to it, as oracle 3 no longer holds a
  // deletion lost the same way. (A device on 2026.11.27-1 that merged it doesn't count: it reads past a window's
  // language.)
  langLost() {
    for (const c of LOG.english) {
      if (c.by !== this.dev || c.folder !== this.folderName || (global.__devs || []).some(o => o !== this && o.langKnow.has(c.id))) continue;
      const s = LOG.langs.get(c.k); if (s) s.add('lost');
    }
  }
  langOf(b, ik) { const r = this.recs.get(`inst:${b}:${ik}`); return r ? r.value.language || 'en' : null; }
  openWin(b, ik, open) { const v = this.winVal(b, ik); v.open = open; if (open) v.z = 999; this.put(`inst:${b}:${ik}`, 'inst', v, { quiet: true }); if (open) { this.markless(b, ik); this.touchWin(b, ik); } }
  resetWin(b, ik) {
    const old = this.shownValue(`data:${b}:${ik}`), iv = this.winVal(b, ik); if (old) LOG.gone.add(old);
    if (iv.copyOf) LOG.resetCopies.add(iv.wid);   // (an empty copy is fine once it was emptied on purpose)
    this.del(`data:${b}:${ik}`); this.del(`conf:${b}:${ik}`); this.markless(b, ik); this.touchWin(b, ik);
  }
  // Text this device showed in a window that then lost a clash here and waits for its copy (pending in its ledger): a
  // deletion made here had seen it, and it goes with the window or page.
  seenPending(b, wid) {
    const M = this.link && this.link.mines.get(this.pageUnit(b)), mw = M && M.w && M.w[wid];
    return ((mw && mw.p.data && mw.p.data.pending) || []).map(q => token(q.val)).filter(t => t && LOG.sig.has(t) && this.applied.has(LOG.sig.get(t)));
  }
  delWin(b, ik) {
    const iv = this.winVal(b, ik), old = this.shownValue(`data:${b}:${ik}`);
    if (old) LOG.gone.add(old);
    for (const t of this.seenPending(b, iv.wid)) LOG.gone.add(t);
    for (const k of ['inst', 'data', 'conf']) this.del(`${k}:${b}:${ik}`);
    if (this.linked) this.deleted(`${this.pageUnit(b)} ${iv.wid}`);
    else if (this.folderName) { const unit = `${this.pageUnit(b)} ${iv.wid}`, shown = this.showing(unit); LOG.udels.push({ unit, by: this.dev, folder: this.folderName, elsewhere: shown.length > 0, shown, n: ++LOG.delN }); }
  }
  deleted(unit) {
    // (the edits of it this device never had on screen: any of them may bring it back)
    const unseen = LOG.edits.filter(e => e.units.includes(unit) && e.folder === this.folderName && !this.applied.has(e.id)).length;
    const shown = this.showing(unit);
    const d = { id: LOG.dels.length + 1, unit, by: this.dev, folder: this.folderName, justified: false, unseen, elsewhere: shown.length > 0, shown, n: ++LOG.delN }; LOG.dels.push(d); this.know.add(d.id); return d;
  }
  // (oracle 8: a deletion made here whose unit a merge has brought back here since no longer keeps it away)
  reshow() { for (const x of LOG.dels.concat(LOG.udels)) if (x.by === this.dev && x.folder === this.folderName && !x.reshown && this.shows(x.unit)) x.reshown = true; }
  // The other devices of this folder that show it too (their board is the folder's).
  showing(unit) { return (global.__devs || []).filter(o => o !== this && o.folderName === this.folderName && o.shows(unit)).map(o => o.dev); }
  delPage(b) {
    for (const r of this.insts(b)) { const t = this.shownValue(`data:${b}:${r.value.widgetId}:${r.value.n}`); if (t) LOG.gone.add(t); for (const p of this.seenPending(b, r.value.wid)) LOG.gone.add(p); }
    this.patch({ gone: [['add', b, this.now()]], set: { boards: this.ids().filter(x => x !== b) } });
    if (this.linked) this.deleted(this.pageUnit(b)).page = b;
    else if (this.folderName) { const shown = this.showing(this.pageUnit(b)); LOG.udels.push({ unit: this.pageUnit(b), by: this.dev, folder: this.folderName, elsewhere: shown.length > 0, shown, n: ++LOG.delN, page: b }); }
    if (this.settings.activeBoard === b) this.patch({ set: { activeBoard: this.ids()[0] } });
  }
  undoDel(b) {   // the page's Undo (within its 20 s): as if it had never gone
    const at = (this.settings.deletedAt || {})[b];
    if (!at || this.now() - at > UNDO - 1000) return false;
    // (one another device deleted, brought back here in the seconds after the merge: on purpose too)
    const uid = (this.boardOf(b) || {}).uid; if (LOG && !this.shows(uid)) for (const x of LOG.dels) if (x.unit === uid && x.by !== this.dev) x.undone = true;
    this.patch({ gone: [['remove', b]], order: this.orderNow([b]) });
    const d = LOG.dels.find(x => x.page === b && x.by === this.dev && !x.undone); if (d) { d.undone = true; d.justified = true; d.undid = true; }
    const u = LOG.udels.find(x => x.page === b && x.by === this.dev && !x.undid); if (u) u.undid = true;
    return true;
  }
  orderNow(extra = []) { const o = {}; for (const b of this.ids().concat(extra)) { const v = this.boardOf(b); if (v) o[b] = [v.pos, v.uid]; } return o; }
  purge() {   // pages whose Undo is over: their records go (Pages.purge; a round has always run since: rounds follow every change)
    const st = this.settings;
    for (const b of st.deletedBoards || []) {
      if (this.now() - (st.deletedAt[b] || 0) < UNDO + 3000 || (this.linked && !(this.seenGone || new Set()).has(b))) continue;
      for (const k of Array.from(this.recs.keys())) { const p = k.split(':'); if (['board', 'inst', 'data', 'conf', 'media'].includes(p[0]) && +p[1] === b) this.del(k); }
      this.patch({ gone: [['remove', b]] });
    }
  }
  editPage(b, what) {
    const v = clone(this.boardOf(b));
    if (what === 'name') v.name = 'n' + (++LOG.n);
    else if (what === 'look') v.background = { color: '#' + (0x100000 + (++LOG.n)).toString(16).slice(-6), pattern: 'none' };
    else if (what === 'size') {
      const s0 = v.scale || 0.8, s1 = pick([0.6, 0.8, 1, 1.25]);
      if (s1 === s0) return;
      for (const r of this.insts(b)) { const iv = clone(r.value); iv.rect = H.scaleRect(iv.rect, s0 / s1); this.put(r.key, 'inst', iv, { rescale: true }); }
      v.scale = s1; v.layout = H.canvasFor(s1);
    } else if (what === 'pos') {
      const ids = this.ids().filter(x => x !== b), at = Math.floor(rnd() * (ids.length + 1));
      const before = ids[at - 1] !== undefined ? this.posOf(ids[at - 1]) : undefined, after = ids[at] !== undefined ? this.posOf(ids[at]) : undefined;
      v.pos = before === undefined && after === undefined ? 1 : before === undefined ? after - 1 : after === undefined ? before + 1 : (before + after) / 2;
      this.put(`board:${b}`, 'board', v);
      this.patch({ order: this.orderNow() });
      return;
    }
    this.put(`board:${b}`, 'board', v);
    this.touch(v.uid);
  }
  // Settings → Theme, Accent color, Text style: the board's on every device linked to the folder (updateSettings notes
  // when each was chosen here: themeAt, accentAt, lettersAt; 2026.11.16-4 notes no lettersAt)
  setStyle(p) { const set = {}; for (const [k, v] of Object.entries(p)) { set[k] = v; if (!(this.old && k === 'letters')) set[k + 'At'] = this.now(); } this.patch({ set }); }
  styleNow() { return [this.settings.theme || 'system', this.settings.accent || 'blue'].join(' '); }
  accentNow() { return accentShown(this.settings.accent, this.settings.accentColor); }   // (as the board shows it)
  textNow() { return this.settings.letters || 'standard'; }
  styleOf() { return { theme: this.settings.theme || 'system', accent: this.settings.accent || 'blue', letters: this.textNow() }; }
  // (oracle 9: the choices a round takes out of this device as a change: one made here since its last round that left
  // something else showing than that round did, or any it made before setting up an empty folder, or before its first
  // round after it was updated from 2026.11.16-4 (its ledger has no entry for the text style yet, so any choice made is
  // one, the same value again too). They count for the folder of the run unless the round joins it or switches to it:
  // the folder's then apply.)
  settleStyle() {
    const st = this.settings, now = this.styleOf(), counts = !!LOG.folder && this.folderName === LOG.folder && this.mode !== 'join' && this.mode !== 'take';
    for (const k of this.old ? ['theme', 'accent'] : ['theme', 'accent', 'letters']) {
      const fresh = !!this.link && !(this.link.sync.style || {})[k];
      if (typeof st[k + 'At'] === 'number' && (now[k] !== this.styleBase[k] || this.mode === 'seed' || fresh)) LOG.styles.push({ k, val: now[k], at: st[k + 'At'], counts, by: this.label });
    }
  }
  photo(b, on) {
    if (on) {
      const m = { data: 'data:image/jpeg;base64,AAAA', w: 2000 + Math.floor(rnd() * 500), h: 1200, bytes: 1000 + Math.floor(rnd() * 1e5), name: 'p.jpg', addedAt: this.now() };
      this.put(`media:${b}:background`, 'media', m); this.put(`media:${b}:background-look`, 'media', { on: true, fit: 'fill', focus: { x: 0.5, y: 0.5 }, fade: 0 });
      PHOTOS.set(H.photoKeyOf ? H.photoKeyOf(m) : `${m.addedAt}-${m.bytes}-${m.w}x${m.h}`, m);
    } else { this.del(`media:${b}:background`); this.del(`media:${b}:background-look`); }
    this.touch(this.pageUnit(b));
  }

  // ---- Link (B's code, in short)
  ledger() {
    if (!this.link) return Merge.ledger({ v: 1, dev: this.dev, ctr: 0, maxSeen: 0, peers: {} }, []);
    return Merge.ledger(this.link.sync, Array.from(this.link.mines.values()));
  }
  store(L) {
    const mines = new Map();
    for (const [uid, m] of Object.entries(L.mine)) mines.set(uid, this.link && this.link.mines.get(uid) === m ? m : clone(m));
    this.link = { sync: clone(L.sync), mines };
  }
  // (leaving: Link.farewell's round, where a page whose Undo is still offered goes as deleted. file: for Chrome's own file)
  readLocal(leaving, file) {
    const recs = Array.from(this.recs.values());
    // (in Chrome, as Link.local: a page's background photo is each device's own, unless a device is live: Link.apart)
    const chrome = this.chrome ? { bare: true, whole: !!this.live, skipped: this.live && !file ? [] : recs.filter(r => r.key.startsWith('board:')).flatMap(r => [`media:${r.key.slice(6)}:background`, `media:${r.key.slice(6)}:background-look`]) } : {};
    return Merge.read(recs, Object.assign({ settings: this.settings, now: this.now(), hcache: this.hcache || (this.hcache = new Map()) }, this.H || H, chrome, leaving ? { undoMs: 0 } : {}));
  }
  // The images this device has, by their digits: in its windows and pins, in Mine, and in content that waits for its copy.
  hadPics() {
    const out = new Map(), take = v => { if (v && v.b21pics) for (const [h, src] of Object.entries(v.b21pics)) if (typeof src === 'string') out.set(h, src); };
    for (const r of this.recs.values()) if (r.key.startsWith('pdata:my-image:')) { if (r.value && r.value.src) out.set(imageId(r.value.src), r.value.src); } else take(r.value);
    if (this.link) for (const M of this.link.mines.values()) for (const mw of Object.values(M.w || {})) for (const q of (mw.p.data && mw.p.data.pending) || []) { take(q.val); take({ b21pics: q.pics }); }
    return out;
  }
  // A round never takes an image away: every window, open, closed, or on a pin, that it wrote and that names an image this
  // device had, has it. (had: hadPics before it. this.kept: the images in this device's Board history, for a device with one.
  // A copy has what its window here had.)
  checkPics(had, was) {
    const bad = LOG.lostPics || (LOG.lostPics = []);
    for (const r of this.recs.values()) {
      if (!/^(data|conf|pdata|pconf):/.test(r.key) || was.get(r.key) === r.rev) continue;
      const inst = this.recs.get(r.key.replace(/^(p?)(data|conf)/, (m, p) => (p ? 'pin' : 'inst'))), copy = !!(inst && inst.value.copyOf);
      for (const h of namesIn(r.value)) if ((had.has(h) || (!copy && this.kept && this.kept.has(h))) && !((r.value.b21pics || {})[h])) bad.push(`${this.label} lost ${h.slice(0, 6)} in ${r.key}`);
    }
  }
  fileName() { return `21Board (${this.label}) [${this.dev.slice(0, 4)}].21board`; }
  // A device file in this view → decoded (cached by its text).
  decodeText(text) {   // (decoded once for every device: Merge never changes a peer)
    const key = (this.rel || '') + (this.chrome ? 'c' : '') + text;   // (decoded as its release decodes it, and as Chrome's or a folder's)
    if (!DECODED.has(key)) {
      let r = null;
      try { r = Merge.decode(JSON.parse(text), this.chrome ? HC() : this.H || H); } catch (e) { r = null; }
      if (DECODED.size > 2000) DECODED.clear();
      DECODED.set(key, r);
    }
    return DECODED.get(key);
  }
  // ---- Live sync (board.js, section 13f, in short): both rounds read the other's live file, and each sends its own after a
  // round if its parts changed. An answer that says nothing new waits until changes rest: here, the next round.
  goLive(o) { for (const [d, x] of [[this, o], [o, this]]) Object.assign(d, { live: x, liveIn: null, liveTheirs: [], liveSent: null, liveAnswer: false }); this.round(); o.round(); this.round(); }   // (each hears it's live, and runs a round)
  endLive() { const o = this.live; for (const d of [this, o]) if (d) Object.assign(d, { live: null, liveIn: null }); }
  livePeer() {
    if (!this.live || !this.liveIn) return null;
    const key = 'live' + (this.chrome ? 'c' : '') + this.liveIn;
    if (!DECODED.has(key)) DECODED.set(key, Merge.decode(JSON.parse(this.liveIn), Object.assign({}, this.chrome ? HC() : H, { whole: true })));
    return DECODED.get(key).peer;
  }
  // (a page that has no photo here waits for one: Link.photoless)
  photoless(L) {
    const none = { photo: { hold: 1, h: '-' }, photoLook: { hold: 1, h: Merge.partH('photoLook', null) } };
    return Merge.ledger(L.sync, Object.values(L.mine).map(M => (M.gone || M.uid === Merge.PIN_UID || (M.p.photo && M.p.photoLook) ? M : Object.assign({}, M, { p: Object.assign({}, none, M.p) }))));
  }
  photoRefs(local) {
    const refs = {};
    for (const P of local.pages.values()) if (P.parts.photo.val) refs[P.parts.photo.val] = { file: crypto.createHash('sha256').update(P.parts.photo.val).digest('hex').slice(0, 32) + '.jpg', w: P.parts.photo.media.w, h: P.parts.photo.media.h, bytes: P.parts.photo.media.bytes, name: 'p.jpg', addedAt: P.parts.photo.media.addedAt };
    return refs;
  }
  offer() {
    if (!this.live || !this.link || !this.linked || this.away || !!this.link.sync.bare !== !!this.chrome) return;
    const L = this.ledger(), local = this.readLocal(), merged = {};
    for (const [d, p] of Object.entries(L.sync.peers || {})) merged[d] = p.seq;
    const { obj, partsH, boardH } = Merge.encode(L, local, { dev: this.dev, folder: 'f', name: this.name, at: this.now(), merged, refs: this.photoRefs(local), pic: s => (s.length >= Merge.PIC_MIN ? picOf(s) : ''), whole: true });
    if (this.liveSent === partsH) return;
    if (this.liveSent && this.liveTheirs.includes(boardH) && !this.liveAnswer) { this.liveAnswer = true; return; }
    this.liveAnswer = false; this.liveSent = partsH; LOG.live = (LOG.live || 0) + 1;
    this.link.sync.seq = Math.max((this.link.sync.seq || 0) + 1, this.now());
    obj.sync.seq = this.link.sync.seq; obj.sync.write = 'L' + this.link.sync.seq.toString(36);
    obj.sync.sum = crypto.createHash('sha256').update(Merge.sumText(obj)).digest('hex').slice(0, 32);
    this.live.liveIn = JSON.stringify(obj); this.live.liveTheirs = this.live.liveTheirs.concat(boardH).slice(-8);
    LOG.fileKnow.set(`${this.dev}:${this.link.sync.seq}`, Array.from(this.know));
  }
  look(L) {
    const peers = [], files = new Set();
    this.langHeard = new Set();   // (the English choices in the files a round merges: had here once it completes, see langLost)
    for (const [name, text] of this.view) {
      const r = this.decodeText(text);
      if (r && r.newer) { try { files.add(JSON.parse(text).sync.dev); } catch (e) { /* not one */ } }   // (a newer 21Board's file: its device is in the folder)
      if (!r || !r.peer) continue;
      const p = r.peer;
      if (p.dev === this.dev) { if (this.first) peers.push(p); continue; }
      files.add(p.dev);
      const seen = (L.sync.peers || {})[p.dev], have = this.peers.get(p.dev);
      if (seen && p.seq < seen.seq) continue;   // older than one merged
      if (!have || p.seq >= have.seq) this.peers.set(p.dev, p);
      const k = LOG.fileKnow.get(`${p.dev}:${p.seq}`);
      if (k) for (const d of k) this.heard.add(d);
      for (const id of LOG.langFiles.get(`${p.dev}:${p.seq}`) || []) this.langHeard.add(id);
    }
    for (const [d, p] of this.peers) if (!files.has(d)) this.peers.delete(d);
    // (the live device's own file: in place of its file here if it's the newer, and beside it in Chrome, as Link.attempt)
    const L2 = this.livePeer(), was = L2 && this.peers.get(L2.dev), older = [];
    if (L2) {
      for (const id of LOG.fileKnow.get(`${L2.dev}:${L2.seq}`) || []) this.heard.add(id);
      files.add(L2.dev);
      if (!was || L2.seq >= was.seq) this.peers.set(L2.dev, L2); else if (this.chrome) older.push(L2);
    }
    return { peers: older.concat(peers, Array.from(this.peers.values()).filter(p => !peers.includes(p))), files };
  }
  pageShown() { const b = this.settings.activeBoard; const v = this.boardOf(b); return v ? v.uid : null; }
  round(kind = 'full', opts = {}) {
    if (!this.linked || this.away) return;
    if (this.mode && kind === 'send') return;   // (Link: a mode isn't applied by a send round)
    // (a device on an older release, set up anew or with its ledger lost: decide waits while a file is a newer 21Board's)
    if ((this.rel === '29' || this.rel === '27') && (this.first || !this.link) && this.newerHere()) return;
    this.settleStyle();
    // (a stale tab's write lands before the next round: Writer writes at once, rounds wait for quiet)
    // (a stale tab's write lands before the next round, unless its writes are held up: then it may still miss the
    // next merge too, and its change is based on the record before the first)
    if (rnd() < 0.8) this.stale = new Map();
    else for (const [k, v] of Array.from(this.stale)) if ((v.rounds = (v.rounds || 0) + 1) > 1) this.stale.delete(k);   // (one more round at most)
    if (kind === 'full' || kind === 'send') { this.blindSince = false; this.blinded = new Set(); }
    this.purge();
    this.seenGone = new Set(this.settings.deletedBoards || []);
    const now = this.now();
    let L = this.ledger();
    if (!this.link) {   // the ledger is gone: rebuilt from this device's own file if it is here, and a first round either way
      const own = this.view.get(this.fileName()), r = own && this.decodeText(own);
      if (r && r.peer) L = Merge.rebuild(r.peer, { now });
      else this.langLost();   // (no file to rebuild from either: an English chosen here since the loss is lost too, see langLost)
      this.first = true; this.lostLedger = false;
    }
    if (this.restamp) this.restamped(true);
    // (seed and join start a new ledger that stamps everything here again, as a lost one does)
    else if (kind === 'full' && this.first && (this.mode === 'seed' || this.mode === 'join')) this.restamped(false);
    if (this.mode === 'take' && kind === 'full') {   // what this device had in the other folder is kept (Board history, the other folder)
      for (const P of this.readLocal().pages.values()) for (const W2 of P.all) { const t = token(W2.parts.data.val); if (t) LOG.gone.add(t); }
    }
    let local = this.readLocal(opts.leaving);
    // (a joining device's text in a window or page the folder deleted: Board history keeps it, as a take's)
    if (this.mode === 'join' && this.cameFrom) for (const text of this.view.values()) {
      const p = (this.decodeText(text) || {}).peer; if (!p) continue;
      for (const P of local.pages.values()) for (const W2 of P.wins.values()) if (p.gone.pages.has(P.uid) || p.gone.wins.has(`${P.uid} ${W2.wid}`)) { const t = token(W2.parts.data.val); if (t) LOG.gone.add(t); }
    }
    // (moved between Chrome and a folder: the ledger's fingerprints become the other kind, as in Link.attempt)
    if (this.chrome && this.live) L = this.photoless(L);
    if (!!L.sync.bare !== !!this.chrome && Merge.rekey) L = Merge.rekey(L, local);
    const picsHad = LOG && LOG.images && !this.rel && !this.old ? this.hadPics() : null, revsWas = picsHad && new Map(Array.from(this.recs.values(), r => [r.key, r.rev]));
    if (picsHad && this.kept) for (const [h, src] of picsHad) this.kept.set(h, src);
    const dropHere = new Set(L.sync.dropHere || []);
    // (a take stamps only the pins' page, as Link.attempt does: every pin joins the new board. Never on an older release.)
    const st = Merge.stamp(L, local, { dev: this.dev, ctr: L.sync.ctr || 0, maxSeen: L.sync.maxSeen || 0, first: this.first, now, mode: this.mode, dropHere,
      only: this.mode === 'take' && !this.rel && !this.old ? Merge.PIN_UID : undefined });
    const apply = (writes, set) => {
      const unitWas = new Map(writes.map(w => [w.key, this.recs.has(w.key) ? this.unitsOf(w.key)[0] : null]));   // (before any of them: window numbers are used again)
      for (const w of writes) {
        if (w.del) { this.del(w.key); continue; }
        const was = this.recs.get(w.key);
        // what a stale tab still shows (and of which window or page; after a take, what it showed of the other folder's board)
        if (was && /^(data|inst|board)$/.test(w.type) && !this.stale.has(w.key)) this.stale.set(w.key, Object.assign(clone(was), { unit: unitWas.get(w.key) }));
        this.recs.set(w.key, { key: w.key, type: w.type, rev: w.rev, updatedAt: now, by: 'm', m: 1, value: clone(w.value) });
        this.staleBase.delete(w.key);
        for (const sg of sigsOf(w.key, w.value)) if (LOG.sig.has(sg)) this.applied.add(LOG.sig.get(sg));   // on screen here now
      }
      if (set) this.put('settings', 'settings', set(this.settings), { base: this.recs.get('settings').rev, quiet: true });
    };
    if (kind === 'send') {
      apply(st.fixes, st.settings ? s => Merge.patchSettings(s, st.settings) : null, true);
      this.store(st.ledger); this.first = false;
      this.offer();
      this.writeFile(this.ledger());
      this.styleBase = this.styleOf();
      return;
    }
    const { peers, files } = this.look(st.ledger);
    // (Link's noteFiles: a device whose file's seq went up changed just now, a device that left is idle)
    const seen = st.ledger.sync.peers = Object.assign({}, st.ledger.sync.peers);
    for (const [d, p] of this.peers) { const q = seen[d] = Object.assign({}, seen[d]); if (p.seq > (q.seen || 0)) { q.seen = p.seq; q.changedAt = now; } q.left = p.left; }
    const idle = d => { const q = seen[d] || {}; return !!q.left || now - (q.changedAt || 0) >= IDLE; };
    const state = Merge.join(st.ledger, peers, { dev: this.dev, now, mode: this.mode, first: this.first, aheadMax: DAY, isLater, idle, left: d => !!(seen[d] || {}).left, photos: !this.chrome || !!this.live, local });
    // (Link: a mode waits while a page the folder has, and this new ledger doesn't, is held for its Undo)
    if (this.mode && Array.from(local.pages.values()).some(P => P.held && !P.gone && state.pages.has(P.uid) && !st.ledger.mine[P.uid])) return;
    const photos = {};
    for (const w of Merge.photosWanted(state, local)) if (rnd() > (opts.photoMiss || 0) && PHOTOS.has(w.key)) photos[w.uid] = PHOTOS.get(w.key);
    // (the windows' pictures the merge needs, from the folder's Photos (PICS): one held back (picMiss) hasn't arrived yet)
    const pics = {};
    if (typeof Merge.picsWanted === 'function') for (const w of Merge.picsWanted(state, local)) if (PICS.has(w.file) && (!this.chrome || this.live) && !(this.picMiss && this.picMiss.has(w.file)) && !picLate(w.file)) pics[w.file] = PICS.get(w.file);
    // (images a content that comes names, and no window here has: Board history may, see Link.imagesFor)
    // (and in Chrome, those the live device's file carries: Link.liveImages)
    const theirs = this.chrome && (this.livePeer() || {}).images, kept = {}, brought = theirs ? {} : null;
    if (theirs) for (const h of Merge.imagesLacked(local, st.ledger).concat(Merge.imagesWanted(state, local, st.ledger))) { const x = theirs[h], src = x && x.b21photo ? (this.picMiss && this.picMiss.has(x.b21photo) ? null : PICS.get(x.b21photo)) : x; if (src) brought[h] = src; }
    if (this.kept && Merge.imagesWanted) for (const h of Merge.imagesWanted(state, local, st.ledger)) if (this.kept.has(h) && !(brought && brought[h])) kept[h] = this.kept.get(h);
    const holds = { wins: Array.from(this.busy) };
    const names = d => { const p = this.peers.get(d); return p ? p.name : d === this.dev ? this.name : 'another device'; };
    // (as Link calls it: n is the stamp's counter, which plan must not reuse)
    const plan = Merge.plan(state, local, st.ledger, { dev: this.dev, n: st.ctr, now, mode: this.mode, holds, isLater, isSingle, names, pageShown: this.pageShown(), photos, pics, images: kept, brought, freeIds: this.nextB(),
      zTop: () => 500, place: (uid, r) => ({ x: r.x + 32, y: r.y + 32, w: r.w, h: r.h }), dropHere });
    // (oracle 7: a copy this device made of its own version: never of text it had itself typed over in that window)
    for (const sw of plan.undo.swaps) {
      const b = (plan.summary.pages[sw.page] || {}).b;   // (by page: two pages can have windows with the same wid)
      const iw = plan.writes.find(x => x.type === 'inst' && !x.del && x.key.startsWith(`inst:${b}:`) && x.value.wid === sw.copyWid), dw = iw && plan.writes.find(x => x.key === iw.key.replace(/^inst:/, 'data:'));
      const t = dw && !dw.del && token(dw.value), rp = t && LOG.repl.get(`${sw.page} ${sw.wid}|${t}`);
      if (rp && rp.dev === this.dev && rp.folder === this.folderName) LOG.spur.push({ unit: `${sw.page} ${sw.wid}`, say: `${this.label} copied its own ${t}, which it had typed over` });
    }
    // (oracle 12: a device on an older release merges no file above sync.v 2, and deletes no pin or pinned window)
    if (this.rel && LOG) {
      for (const text of this.view.values()) { const r = this.decodeText(text); if (r && r.peer && (JSON.parse(text).sync || {}).v > 2) (LOG.oldBad || (LOG.oldBad = [])).push(`${this.label} on ${this.rel} merged a file above 2`); }
      for (const w of plan.writes) if (w.del && (/^(pin|pdata|pconf):/.test(w.key) || (/^inst:/.test(w.key) && ((this.recs.get(w.key) || {}).value || {}).pin))) (LOG.oldBad || (LOG.oldBad = [])).push(`${this.label} on ${this.rel} deleted ${w.key}`);
    }
    // (the transaction)
    apply(plan.writes, plan.settings);
    if (picsHad) this.checkPics(picsHad, revsWas);
    this.reshow();
    if (plan.summary.leave) this.leave(plan.summary.leave);
    const L2 = Merge.ledger(Object.assign({}, plan.sync, { dropHere: (plan.summary.dropHere || []).length ? plan.summary.dropHere : null }), []);
    L2.mine = Object.assign({}, plan.next.mine);
    let L3 = L2;
    if (opts.gc !== false) L3 = (opts.gcFn || Merge.gc)(L2, Array.from(this.peers.values()), files, { now, dev: this.dev });
    this.store(L3);
    this.first = false; this.mode = null;
    // (step 11 and §3.5's old files)
    for (const [d, p] of this.peers) if (p.left && now - p.left.at >= KEEP && Merge.includes(L3, p)) this.removeFile(d);
    // knowledge of deletions: applied ones only
    for (const id of this.heard) if (!this.know.has(id)) { const d = LOG.dels[id - 1]; if (!this.shows(d.unit)) this.know.add(id); }
    if (!this.rel && !this.old) for (const id of this.langHeard) this.langKnow.add(id);   // (and of English choices, by a release that has a window's language)
    this.offer();
    this.writeFile(L3);
    this.lastSum = plan.summary; this.lastWrites = plan.writes; (this.sums || (this.sums = [])).push(plan.summary);
    this.styleBase = this.styleOf();
    return plan;
  }
  leave(uid) {
    const ids = this.ids(), b = ids.find(x => (this.boardOf(x) || {}).uid !== uid);
    if (b) this.patch({ set: { activeBoard: b } });
    else { const nb = this.addPage('Page'); this.patch({ set: { activeBoard: nb } }); }
  }
  shows(unit) {
    const [uid, wid] = unit.split(' ');
    const gone = new Set(this.settings.deletedBoards || []);
    for (const [k, r] of this.recs) {
      if (!k.startsWith('board:') || r.value.uid !== uid || gone.has(+k.split(':')[1])) continue;
      if (!wid) return true;
      return this.insts(+k.split(':')[1]).some(i => i.value.wid === wid);
    }
    return false;
  }
  // The ledger is lost: deletions made here that no round has stamped yet are undone by the first round that follows.
  loseLedger() {
    LOG.lostLedger = true;
    for (const d of LOG.dels) {
      if (d.by !== this.dev || d.folder !== this.folderName || d.undone) continue;
      const [uid, wid] = d.unit.split(' '), M = this.link.mines.get(uid);
      if (M && !M.gone && (!wid || M.w[wid])) { d.undone = true; d.relink = true; }
    }
    // (and with its own file missing too: its deletions that no other device has had are gone, as §3.4 accepts)
    if (!this.view.has(this.fileName())) { for (const x of LOG.dels) if (x.by === this.dev && !(global.__devs || []).some(o => o !== this && o.know.has(x.id))) { x.undone = true; x.relink = true; } this.langLost(); }
    this.link = null; this.lostLedger = true; this.restamp = true; this.lostAt = LOG.dels.length;
  }
  // Its own file lost from the folder. With its ledger lost too, before a round rebuilt it: its deletions, and English
  // chosen here, that no other device has had are gone, as §3.4 accepts.
  loseFile() {
    if (!this.folder) return;
    this.view.delete(this.fileName()); this.folder.remove(this.fileName());
    if (!this.link) { for (const x of LOG.dels) if (x.by === this.dev && !(global.__devs || []).some(o => o !== this && o.know.has(x.id))) { x.undone = true; x.relink = true; } this.langLost(); }
  }
  // A lost ledger's first round stamps everything shown here again: for the oracle, an edit of each of them.
  restamped(lost) {
    this.restamp = false;
    if (lost) for (const d of LOG.dels.slice(this.lostAt || 0)) if (d.by === this.dev) { d.undone = true; d.relink = true; }   // (deleted since: not stamped either)
    for (const b of this.ids()) {
      const uid = this.pageUnit(b);
      // (its values are stamped as new: one replaced elsewhere meanwhile may win again, as §3.4 accepts)
      for (const key of [`board:${b}`].concat(this.insts(b).flatMap(r => ['inst', 'data', 'conf'].map(k => `${k}:${b}:${r.value.widgetId}:${r.value.n}`)))) {
        const r = this.recs.get(key);
        if (r) for (const sg of sigsOf(key, r.value)) LOG.replaced.delete(`${this.folderName}|${this.unitsOf(key)[0]}|${sg}`);
      }
      const units = [uid].concat(this.insts(b).map(r => `${uid} ${r.value.wid}`));
      for (const u of units) { const e = { id: LOG.edits.length + 1, units: [u], by: this.dev, folder: this.folderName }; LOG.edits.push(e); this.applied.add(e.id); this.touch(u); }
      // (and each window's language as shown here: a choice for oracle 11, of a window someone chose one for)
      for (const r of this.insts(b)) { const k = `${this.folderName}|${uid} ${r.value.wid}`; if (LOG.langs.has(k)) LOG.langs.get(k).add(r.value.language || 'en'); }
    }
  }
  removeFile(d) {   // (only the file as it was read: one written anew since is kept, as Link.daily re-reads its size and date)
    for (const [name, text] of Array.from(this.view)) {
      const r = this.decodeText(text);
      if (!r || !r.peer || r.peer.dev !== d || (this.folder && this.folder.files.has(name) && this.folder.files.get(name) !== text)) continue;
      if (this.old && LOG && ((JSON.parse(text).sync || {}).style || {}).letters) LOG.textGone = true;   // (oracle 9, see run)
      if (this.rel === '27' && LOG && (o => [o].concat(o.pages || []).some(pg => (pg.instances || []).some(i => i.v && i.v.language)))(JSON.parse(text))) LOG.langGone = true;   // (oracle 11)
      this.view.delete(name); if (this.folder) this.folder.remove(name);
    }
    this.peers.delete(d);
  }
  writeFile(L, left) {
    if (!this.folder) return;
    const local = this.readLocal(false, true), at = this.now();
    const merged = {};
    for (const [d, p] of Object.entries(L.sync.peers || {})) merged[d] = p.seq;
    const meta = { dev: this.dev, folder: 'f', name: this.name, at, merged, left: left || null, refs: this.photoRefs(local), pic: picOf };
    const { obj, partsH } = Merge.encode(L, local, meta);
    const name = this.fileName();
    if (partsH === this.link.sync.partsH && this.view.has(name) && !left) return false;
    this.link.sync.seq = Math.max((this.link.sync.seq || 0) + 1, at);
    obj.sync.seq = this.link.sync.seq;
    obj.sync.write = 'w' + this.link.sync.seq.toString(36);
    obj.sync.sum = crypto.createHash('sha256').update(Merge.sumText(obj)).digest('hex').slice(0, 32);
    const text = JSON.stringify(obj);
    for (const pg of [obj].concat((obj.pages || []).filter(x => !x.main))) if (pg.board) { LOG.published.add(`${this.folderName}|${pg.board.uid}`); for (const i of pg.instances || []) LOG.published.add(`${this.folderName}|${pg.board.uid} ${i.wid}`); }
    this.view.set(name, text);
    this.folder.write(name, text);
    this.link.sync.partsH = partsH;
    for (const M of this.link.mines.values()) {   // a tombstone's seq: the first write that carried it
      if (M.gone && M.gone.seq == null) M.gone.seq = this.link.sync.seq;
      for (const T of Object.values(M.wgone || {})) if (T.seq == null) T.seq = this.link.sync.seq;
    }
    LOG.fileKnow.set(`${this.dev}:${this.link.sync.seq}`, Array.from(this.know));
    LOG.langFiles.set(`${this.dev}:${this.link.sync.seq}`, Array.from(this.langKnow));
    this.writes++; LOG.writes++;
    return true;
  }
  // set-up, as Link decides the mode (§3.5). opts.atOnce: another device is setting up the same folder at this moment,
  // and neither has the other's file yet (this one finds it empty).
  linkTo(folder, opts = {}) {
    // (which folder this device was linked to is kept apart from the ledger, as link:folder is)
    if (!this.link && this.lostLedger && folder.files.has(this.fileName())) {
      const r = this.decodeText(folder.files.get(this.fileName()));
      if (r && r.peer) this.store(Merge.rebuild(r.peer, { now: this.now() }));
    }
    this.lostLedger = false;
    // (from Chrome to a folder with another board, a device counts as never synced: Link.decide's fromChrome)
    this.cameFrom = !!this.chrome && !folder.chrome;
    const had = this.cameFrom && this.folderName !== folder.name ? null : this.folderName;
    if (this.chrome !== folder.chrome) this.peers.clear();   // (Link forgets the files it read at the other place)
    this.chrome = folder.chrome;
    // (every device file there counts, this device's own too, as Link.decide counts every good file: a folder that holds
    // only this device's file, from before it switched away, is taken from that file, never set up again as if empty)
    const files = opts.atOnce ? [] : Array.from(folder.files.keys());
    this.folder = folder; this.view = opts.atOnce ? new Map() : new Map(folder.files);
    if (had === folder.name) this.mode = 'carry';
    else if (!files.length) this.mode = 'seed';
    else {
      const local = this.readLocal();
      const placeholderOnly = Array.from(local.pages.values()).every(P => P.placeholder || P.gone);
      this.mode = placeholderOnly || had ? 'take' : 'join';
    }
    if (this.mode !== 'carry') {   // a new ledger (ctr, seq and the device id are never reset)
      const keep = this.link ? { ctr: this.link.sync.ctr, seq: this.link.sync.seq, maxSeen: this.link.sync.maxSeen } : {};
      this.link = { sync: Object.assign({ v: 1, dev: this.dev, peers: {} }, keep), mines: new Map() };
      this.peers.clear();
    }
    this.folderName = folder.name; this.linkedAs = this.mode;
    // (a take stamps every pin here anew, §4.17: its values may win over a change made there meanwhile, by design, as a
    // lost ledger's first round may, see restamped)
    if (this.mode === 'take' && LOG) for (const [k, r] of this.recs) if (/^(pin|pdata|pconf):/.test(k)) for (const sg of sigsOf(k, r.value)) LOG.replaced.delete(`${this.folderName}|${this.unitsOf(k)[0]}|${sg}`);
    if (this.mode !== 'carry') this.setUp = true;   // (set up since it was updated: oracle 9's text style, see run)
    this.linked = true; this.first = true; this.busy.clear();
    this.round('full');
  }
  unlink() { if (this.away || !this.link) return; this.round('send', { leaving: true }); if (this.folder) { const L = this.ledger(); this.writeFile(L, { at: this.now() }); } this.linked = false; }
  // Change… to another folder: the folder left gets this device's file once more first, saying that it left (Link.farewell)
  farewell() { this.round('send', { leaving: true }); if (this.folder && this.link) this.writeFile(this.ledger(), { at: this.now() }); }
  // Drive brings a file of the folder here: the latest (or an older revision, or under a conflict copy's name).
  deliver(from, how = 'latest') {
    const folder = this.folder; if (!folder) return;
    const name = from.fileName(), revs = folder.revs.get(name);
    if (!folder.files.has(name)) { if (this.view.has(name)) this.view.delete(name); return; }
    if (!revs || !revs.length) return;
    const text = how === 'old' ? pick(revs) : folder.files.get(name);
    this.view.set(how === 'copy' ? name.replace('.21board', ' (1).21board') : name, text);
  }
  canon(noText) {   // (noText: without the text style, which a device may keep as its own: see run)
    const local = this.readLocal(), L = this.ledger(), out = [];
    for (const P of local.pages.values()) {
      if (P.gone || P.held || !L.mine[P.uid] || L.mine[P.uid].gone || (P.pins && !Array.from(P.wins.keys()).some(w => !(this.chrome && Merge.isImage(w))))) continue;
      const wins = [];
      // (and the pins, once the ledger has them: each window's pin, and a pin's name)
      for (const W2 of Array.from(P.wins.values()).sort((a, c) => (a.wid < c.wid ? -1 : 1))) if (!(this.chrome && Merge.isImage && Merge.isImage(W2.wid))) wins.push([W2.wid, W2.widgetId, W2.parts.open.val, W2.parts.rect.h, this.chrome ? without(W2.parts.data.val) : W2.parts.data.val, this.chrome ? without(W2.parts.conf.val) : W2.parts.conf.val, W2.parts.label.val, (W2.parts.language || {}).val || null,
        (W2.parts.pin || {}).val || null, (W2.parts.name || {}).val || null]);
      out.push([P.uid, P.parts.name.val, P.parts.look.val, P.parts.size.val, P.parts.pos.val, this.chrome ? null : P.parts.photo.val, this.chrome ? null : P.parts.photoLook.val, wins]);
    }
    return JSON.stringify([this.styleNow(), noText ? '' : this.textNow(), out.sort((a, c) => (a[0] < c[0] ? -1 : 1))]);   // (and the board's theme, accent and text style)
  }
  pending() {
    for (const M of this.link.mines.values()) for (const mw of Object.values(M.w || {})) if (mw.p.data && mw.p.data.pending && mw.p.data.pending.length) return true;
    return false;
  }
  liveWins() { const out = []; for (const b of this.ids()) for (const r of this.insts(b)) out.push([b, `${r.value.widgetId}:${r.value.n}`, r.value]); return out; }
  // A file in this view that this device's release reads as a newer 21Board's.
  newerHere() { for (const text of this.view.values()) { const r = this.decodeText(text); if (r && r.newer) return true; } return false; }

  // ---- pins (board.js, Pins): records of their own, pin:<widgetId>:<n>, pdata:, pconf:, and a window's `pin`
  pinRecs(wid) {
    for (const [k, r] of this.recs) if (k.startsWith('pin:') && r.value && r.value.wid === wid) { const ik = k.slice(4); return { ik, pin: r, data: this.recs.get('pdata:' + ik), conf: this.recs.get('pconf:' + ik) }; }
    return null;
  }
  pinList() { return Array.from(this.recs.values()).filter(r => r.key.startsWith('pin:')).map(r => r.value); }
  pinUnit(wid) { return `${Merge.PIN_UID} ${wid}`; }
  // The windows of a pin, on every page: [b, ikey, value].
  pinWins(wid) { const out = []; for (const [k, r] of this.recs) if (k.startsWith('inst:') && r.value && r.value.pin === wid) { const p = k.split(':'); out.push([+p[1], `${p[2]}:${p[3]}`, r.value]); } return out; }
  freePin(wg) { const used = new Set(this.pinList().filter(v => v.widgetId === wg).map(v => v.n)); let n = 1; while (used.has(n)) n++; return n; }
  // Pin…: the pin made from the window (its name, size at Size 100%, language and content), and the window's own
  // content and config deleted in the same batch: the content lives in the pin only.
  pinWin(b, ik, name) {
    const iv = this.winVal(b, ik), wg = iv.widgetId, n = this.freePin(wg), pk = `${wg}:${n}`, sc = (this.boardOf(b) || {}).scale || 0.8;
    const createdAt = Math.round(this.now()), wid = Merge.newWid(wg, createdAt, new Set(this.pinList().map(v => v.wid)));
    const pv = { widgetId: wg, n, wid, name, rect: { x: 0, y: 0, w: Math.round(iv.rect.w * sc), h: Math.round((iv.rect.h - 40) * sc + 40) }, open: false, z: 0, maximized: false, createdAt };
    if (iv.language) pv.language = iv.language;
    const d = this.recs.get(`data:${b}:${ik}`), c = this.recs.get(`conf:${b}:${ik}`);
    this.put('pin:' + pk, 'pin', pv, { quiet: true });
    if (d) this.put('pdata:' + pk, 'pdata', d.value, { quiet: true });
    if (c) this.put('pconf:' + pk, 'pconf', c.value, { quiet: true });
    this.del(`data:${b}:${ik}`); this.del(`conf:${b}:${ik}`);
    iv.pin = wid; delete iv.copyOf; delete iv.language;
    if (LOG && LOG.ownConf) LOG.ownConf.add(iv.wid);   // (a window pinned once: a copy of its own content may hold only config, see oracle 7)
    this.put(`inst:${b}:${ik}`, 'inst', iv, { quiet: true });
    this.touchWin(b, ik);
    this.langMoved(b, iv.wid);
    return wid;
  }
  // (a window pinned or unpinned: its language is its pin's from then on, or comes from it, so oracle 11 no longer holds it
  // to the one chosen for it)
  langMoved(b, wid) { if (LOG && LOG.langs) { const k = `${this.folderName}|${this.pageUnit(b)} ${wid}`; if (LOG.langs.has(k)) LOG.langs.get(k).add('pinned'); } }
  pinData(wid) { const p = this.pinRecs(wid); return p && p.data ? p.data.value : null; }
  // Typing in a pinned window: the pin's content (and its copy label goes, as a window's does).
  editPin(wid, text) {
    const p = this.pinRecs(wid); if (!p) return null;
    const old = p.data && token(p.data.value);
    if (old && LOG) { LOG.gone.add(old); const rk = `${this.pinUnit(wid)}|${old}`; if (!LOG.repl.has(rk)) LOG.repl.set(rk, { dev: this.dev, folder: this.folderName }); }
    const v = text !== undefined ? { text } : this.value(p.pin.value.widgetId);
    if (text !== undefined && LOG) LOG.typed.add(text);
    this.put('pdata:' + p.ik, 'pdata', v);
    if (p.pin.value.copyOf) { const pv = clone(p.pin.value); delete pv.copyOf; this.put('pin:' + p.ik, 'pin', pv, { quiet: true }); }
    this.touch(this.pinUnit(wid));
    return token(v);
  }
  renamePin(wid, name) { const p = this.pinRecs(wid); if (!p) return; const pv = clone(p.pin.value); pv.name = name; delete pv.copyOf; this.put('pin:' + p.ik, 'pin', pv, { quiet: true }); this.touch(this.pinUnit(wid)); }
  langPin(wid, lang) { const p = this.pinRecs(wid); if (!p) return; const pv = clone(p.pin.value); if (lang && lang !== 'en') pv.language = lang; else delete pv.language; this.put('pin:' + p.ik, 'pin', pv, { quiet: true }); }
  sizePin(wid, w, h) { const p = this.pinRecs(wid); if (!p) return; const pv = clone(p.pin.value); pv.rect = { x: 0, y: 0, w, h }; this.put('pin:' + p.ik, 'pin', pv, { quiet: true }); this.touch(this.pinUnit(wid)); }
  dropPin(wid) { const p = this.pinRecs(wid); if (!p) return; for (const k of ['pin', 'pdata', 'pconf']) this.del(`${k}:${p.ik}`); }
  // The window menu's Unpin: this window keeps everything (the pin's content, language and copy label, as its own),
  // every other window of the pin goes, on any page, and so does the pin.
  unpinWin(b, ik) {
    const iv = this.winVal(b, ik), wid = iv.pin, p = wid && this.pinRecs(wid);
    if (!p) return;
    // (content of its own, typed while its pin hadn't arrived or by an older tab: Board history keeps a version, then it goes)
    const own = this.shownValue(`data:${b}:${ik}`);
    if (own && LOG) LOG.gone.add(own);
    // (the pin's content and settings are put back in the window on purpose: a Timer's from before one typed in the window, say)
    if (LOG) for (const [k, x] of [['data', p.data], ['conf', p.conf]]) for (const sg of x ? sigsOf(k, x.value) : []) LOG.replaced.delete(`${this.folderName}|${this.unitsOf(`inst:${b}:${ik}`)[0]}|${sg}`);
    if (p.data) this.put(`data:${b}:${ik}`, 'data', p.data.value, { quiet: true }); else this.del(`data:${b}:${ik}`);
    if (p.conf) this.put(`conf:${b}:${ik}`, 'conf', p.conf.value, { quiet: true }); else this.del(`conf:${b}:${ik}`);
    iv.pin = null; delete iv.language; delete iv.copyOf;   // (pin null, not left out: a window pinned and unpinned between two rounds still gets a version of it)
    if (p.pin.value.language) iv.language = p.pin.value.language;
    if (p.pin.value.copyOf) iv.copyOf = clone(p.pin.value.copyOf);
    this.put(`inst:${b}:${ik}`, 'inst', iv, { quiet: true });
    this.langMoved(b, iv.wid);
    for (const [b2, ik2] of this.pinWins(wid)) this.closePinned(b2, ik2);
    this.dropPin(wid);
    if (this.linked) this.deleted(this.pinUnit(wid));
    this.touchWin(b, ik);
  }
  // Unpin from Settings (no window kept) or Delete this copy: every window of it goes, on any page, and the pin. What
  // Recently unpinned keeps: the entry, for bringBack.
  unpinClosed(wid) {
    const p = this.pinRecs(wid);
    if (!p) return null;
    // (and text this device showed in the pin that waits for its copy: a deletion made here had seen it, as in seenPending)
    const M = this.link && this.link.mines.get(Merge.PIN_UID), mw = M && M.w && M.w[wid];
    for (const q of (mw && mw.p.data && mw.p.data.pending) || []) { const t = token(q.val); if (t && q.here && LOG) LOG.gone.add(t); }
    const entry = { pin: clone(p.pin.value), data: p.data ? clone(p.data.value) : null, conf: p.conf ? clone(p.conf.value) : null };
    for (const [b2, ik2] of this.pinWins(wid)) this.closePinned(b2, ik2);
    const t = entry.data && token(entry.data);
    if (t && LOG) LOG.gone.add(t);
    this.dropPin(wid);
    if (this.linked) this.deleted(this.pinUnit(wid));
    return entry;
  }
  deleteCopyPin(wid) { return this.unpinClosed(wid); }
  // Bring back: the pin's records again, under its old wid (a new one if a pin here has it), at the lowest free n.
  bringBack(entry) {
    const pv = clone(entry.pin), n = this.freePin(pv.widgetId), pk = `${pv.widgetId}:${n}`;
    if (this.pinRecs(pv.wid)) pv.wid = Merge.newWid(pv.widgetId, Math.round(this.now()), new Set(this.pinList().map(v => v.wid)));
    pv.n = n;
    this.put('pin:' + pk, 'pin', pv, { quiet: true });
    if (entry.data) this.put('pdata:' + pk, 'pdata', entry.data, { quiet: true });
    if (entry.conf) this.put('pconf:' + pk, 'pconf', entry.conf, { quiet: true });
    this.touch(this.pinUnit(pv.wid));
    return pv.wid;
  }
  // A tap on a pinned tile: a new window of the pin on page b, numbered from 1000, with no content of its own.
  openPin(b, wid) {
    const p = this.pinRecs(wid); if (!p) return null;
    const wg = p.pin.value.widgetId, used = new Set(this.insts(b).filter(r => r.value.widgetId === wg).map(r => r.value.n));
    let n = Merge.PIN_N; while (used.has(n)) n++;
    const createdAt = Math.round(this.now() + (this.lastWid = (this.lastWid + 1) % 1000) / 1000);
    const iv = { widgetId: wg, n, open: true, rect: { x: 100 + n % 7 * 40, y: 80, w: 400, h: 300 }, z: 50 + this.insts(b).length, maximized: false, createdAt,
      wid: Merge.newWid(wg, createdAt, new Set(this.insts(b).map(r => r.value.wid))), pin: wid };
    this.put(`inst:${b}:${wg}:${n}`, 'inst', iv, { quiet: true });
    this.touch(this.pageUnit(b));
    return `${wg}:${n}`;
  }
  // Closing a pinned window: it goes (its records), and the pin keeps everything.
  closePinned(b, ik) {
    const iv = this.recs.get(`inst:${b}:${ik}`), t = this.shownValue(`data:${b}:${ik}`);
    if (t && LOG) LOG.gone.add(t);   // (an older tab's content: Board history keeps a version, then it goes)
    for (const k of ['inst', 'data', 'conf']) this.del(`${k}:${b}:${ik}`);
    if (iv && this.linked) this.deleted(`${this.pageUnit(b)} ${iv.value.wid}`);
    else if (iv && this.folderName) { const unit = `${this.pageUnit(b)} ${iv.value.wid}`, shown = this.showing(unit); LOG.udels.push({ unit, by: this.dev, folder: this.folderName, elsewhere: shown.length > 0, shown, n: ++LOG.delN }); }
  }
  // An older tab (or release) writing a pinned window's own content.
  // (in a Timer, Chance, or Traffic Light, the pin's later state wins: no copy is made of it, as for any clash there)
  ownWrite(b, ik, data) { this.put(`data:${b}:${ik}`, 'data', data); if (LOG && data && data.text && !isLater(ik.split(':')[0])) LOG.typed.add(data.text); this.touchWin(b, ik); }
  // A start that moves a window's number (§3.5): its records under the new key, with the same values (and their
  // updatedAt, base, u and m), each with a new revision.
  moveNum(b, ik, n2) {
    const [wg] = ik.split(':'), ik2 = `${wg}:${n2}`;
    for (const k of ['inst', 'data', 'conf']) {
      const r = this.recs.get(`${k}:${b}:${ik}`);
      if (!r) continue;
      const value = clone(r.value);
      if (k === 'inst') value.n = n2;
      this.recs.set(`${k}:${b}:${ik2}`, Object.assign({}, r, { key: `${k}:${b}:${ik2}`, rev: Math.max(r.rev + 1, this.now()), value }));
      this.recs.delete(`${k}:${b}:${ik}`);
    }
    return ik2;
  }
}
const PHOTOS = new Map(), DECODED = new Map();
// The folder's Photos for windows' pictures: file name -> the data URL it holds. A device puts each picture its file
// names there as Link.putPics does (picOf: its name, from its bytes' SHA-256, or '' for content that stays in the file).
const PICS = new Map();
// (in the randomized run, Drive brings some pictures after the files that name them: a quarter of them, for minutes at a
// time, by their name and the time, until Drive catches up at the end)
const PICS_LATE = { on: false };
const picLate = f => PICS_LATE.on && (parseInt(f[0], 16) + Math.floor(NOW / (7 * MIN))) % 4 === 0;
const picNames = new Map();   // (worked out once per picture, as Link's picNames)
const picOf = (s, small) => {
  if (typeof Merge.picType !== 'function') return '';
  let f = picNames.get(s);
  if (f === undefined) {
    const t = Merge.picType(s, small ? 0 : undefined);
    f = t ? crypto.createHash('sha256').update(Buffer.from(s.slice(s.indexOf(',') + 1), 'base64')).digest('hex').slice(0, 32) + '.' + (t === 'jpeg' ? 'jpg' : t) : '';
    if (picNames.size > 5000) picNames.clear();
    picNames.set(s, f);
  }
  if (f) PICS.set(f, s);
  return f;
};
// A device on an older release: each of its methods runs with that release's region (M) in place of Merge, and its
// helpers (h, or H) (M null: it is updated). rel: its mark, for the files it decoded. A device whose tabs are on two
// releases runs each round with the region and helpers of the tab that runs it.
function asRel(d, M, rel, h) {
  d.rel = M ? rel : ''; d.H = M ? h || null : null;
  for (const k of Object.getOwnPropertyNames(Device.prototype)) {
    const f = Object.getOwnPropertyDescriptor(Device.prototype, k).value;
    if (k === 'constructor' || typeof f !== 'function') continue;
    if (!M) { delete d[k]; continue; }
    d[k] = function (...a) { const was = Merge; Merge = M; try { return f.apply(this, a); } finally { Merge = was; } };
  }
}
// A device on 2026.11.16-4 (on false: it is updated).
function as4(d, on = true) { d.old = on; asRel(d, on ? Merge4 : null, '4'); }

// ---------------------------------------------------------------------
// The randomized run
// ---------------------------------------------------------------------
// Drive catches up (run's last phase, and the cases that play it): every device gets every file in the folder and runs a
// round. A round that keeps the page shown, because the folder deleted it, is followed at once by another, as Link shows
// another page and runs a round then (Link.round's heldShown). Returns how many files were written.
function exchangeAll(devs, folder, roundOf) {
  const w = LOG.writes;
  for (const d of devs) {
    for (const o of devs) if (o !== d) d.deliver(o);
    for (const n of Array.from(d.view.keys())) if (!folder.files.has(n)) d.view.delete(n);
    let p = roundOf(d);
    for (let i = 0; p && p.summary.leave && i < 3; i++) p = roundOf(d);
  }
  NOW += 3 * MIN;
  return LOG.writes - w;
}
function seeded(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 1) / 0x80000000; }; }
function run(seed, nDev, steps, variant = {}) {
  rnd = seeded(seed * 7919 + 17); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
  // (variant.chrome: every device shares the board through Chrome, and never goes to another folder. variant.hop: they start
  // there, and now and then one links the folder the others use or will use, or unlinks, whose board is then in Chrome too.
  // They end in the folder. A stream of numbers of its own. No months pass: a deletion every device in Chrome has seen for a
  // month is forgotten, and a folder left before it may still have the window.)
  const folder = new Folder('Room 12', variant.chrome), other = new Folder('Room 14'), hop = !!variant.hop, first = hop ? new Folder('Chrome', true) : folder, inChrome = hop ? new Folder('Room 12', true) : folder;
  const hrnd = seeded(seed * 15487469 + 23), homeOf = d => (hop && d.folder ? d.folder : folder);
  const devs = global.__devs = Array.from({ length: nDev }, (_, i) => new Device(['laptop', 'board', 'home', 'cart', 'panel'][i], { skew: variant.skew && i === 1 ? variant.skew : 0, pages: true }));
  const gcOpts = variant.gc ? { gcFn: variant.gc } : {};
  // (the theme and accent changed now and then: a stream of numbers of their own, so that the rest of each run is as it
  // was; the text style from a third, so that the theme and accent are chosen as they were before it came. Some devices
  // choose them before they are set up. variant.atOnce: how often a device sets up the folder at the same moment as the
  // first, before either has the other's file, so that two or more find it empty and each sends its board, theme,
  // accent and text style there.)
  const srnd = seeded(seed * 104729 + 3), trnd = seeded(seed * 15485863 + 11);
  const choose = d => d.setStyle(srnd() < 0.5 ? { theme: pick(['light', 'dark', 'system'], srnd) } : { accent: pick(['blue', 'green', 'pink', 'teal'], srnd) });
  const chooseText = d => d.setStyle({ letters: pick(['standard', 'legible', 'early'], trnd) });
  const before = d => { if (srnd() < 0.4) { NOW += 1000 + Math.floor(srnd() * 1000); choose(d); } if (trnd() < 0.3) chooseText(d); };
  // (variant.old: how often a device starts on 2026.11.16-4 (the first device half as often), most of them with a text
  // style of their own from it; each is updated at a step of its own, or not before the end, and now and then a text
  // style is chosen on it at once, before its first round on the new release. A stream of numbers of its own; in half
  // of these runs no ledger is lost, so that oracle 9 holds there; and text styles are chosen a third as often, so that
  // runs where nobody chose one on the new release, and updated devices keep their own, are common.)
  const ornd = seeded(seed * 2750159 + 7), noLoss = !!variant.old && ornd() < 0.5;
  if (variant.old) for (const d of devs) {
    if (ornd() >= (d === devs[0] ? variant.old / 2 : variant.old)) continue;
    as4(d); d.upAt = Math.floor(ornd() * steps * 1.25);
    if (ornd() < 0.8) d.patch({ set: { letters: pick(['legible', 'early'], ornd) } });   // (2026.11.16-4 notes no lettersAt)
  }
  const update = d => { as4(d, false); d.ownText = d.textNow(); d.setUp = false; if (ornd() < 0.3) d.setStyle({ letters: pick(['standard', 'legible', 'early'], ornd) }); };
  // (Every fourth of the runs without devices on 2026.11.16-4 has the teacher's own images, in windows and in Mine, and no
  // older release: its files are soon sync.v 4, which those don't read. ownImages has a device on one.)
  // In Chrome every run has them. The first device keeps no Board history, so it has only what its windows and Mine have.
  LOG.chrome = !!(variant.chrome || hop);
  LOG.images = LOG.chrome || (!variant.old && seed % 4 === 0);
  if (LOG.chrome) for (const d of devs.slice(1)) d.kept = new Map();
  // (in runs without devices on 2026.11.16-4: now and then a device chooses a window's language, and some devices start on
  // 2026.11.27-1, which has no window language, each updated at a step of its own, all of them before Drive catches up.
  // A stream of numbers of its own, so that the rest of each run is as it was.)
  const lrnd = seeded(seed * 1299709 + 5);
  if (!variant.old && !LOG.images) for (const d of devs) if (lrnd() < OLD_27) { asRel(d, Merge27, '27'); d.up27 = Math.floor(lrnd() * steps); }
  // (and, in those runs, some on 2026.11.29-4, each updated at a step of its own, all before Drive catches up; now and
  // then a step does something with pins, or 21Board starts again on a device, moving window numbers. A stream of
  // numbers of its own.)
  const prnd = seeded(seed * 3571 + 13), mrnd = seeded(seed * 6700417 + 19);   // (mrnd: the moves of old photos, see moveOld)
  if (!variant.old && !LOG.images) for (const d of devs) if (!d.rel && prnd() < OLD_29) { asRel(d, Merge29, '29'); d.up29 = Math.floor(prnd() * steps); }
  LOG.folder = folder.name;
  devs[0].addPage('Math'); devs[0].addWindow(devs[0].ids()[1], W.NOTES);
  before(devs[0]);
  devs[0].linkTo(first);
  for (const d of devs.slice(1)) {
    if (rnd() < 0.3) { const b = d.addPage(); d.addWindow(b, W.NOTES); }
    before(d);
    for (const o of devs) if (o !== d) d.deliver(o);
    d.linkTo(first, { atOnce: srnd() < (variant.atOnce || 0) });
  }
  for (const d of devs) for (const o of devs) if (o !== d) d.deliver(o);
  const roundOf = d => d.round('full', gcOpts), vrnd = seeded(seed * 32452843 + 29);   // (variant.live: two devices go live now and then, and end it. A stream of numbers of its own)
  const goneLive = () => devs.filter(x => x.live);
  PICS_LATE.on = true;
  for (let s = 0; s < steps; s++) {
    NOW += rnd() < (variant.jumps || 0.03) ? Math.floor(rnd() * 40) * DAY : Math.floor(rnd() * 30000);
    if (variant.old) for (const o of devs) if (o.old && s >= o.upAt) update(o);
    for (const o of devs) if (o.rel === '27' && s >= o.up27) asRel(o, null);
    for (const o of devs) if (o.rel === '29' && s >= o.up29) asRel(o, null);
    const d = pick(devs), r = rnd();
    if (d.away && rnd() < (variant.back || 0.15)) d.away = false;
    if (d.away) continue;   // (closed: it does nothing until it is back)
    if (variant.awayMore && rnd() < variant.awayMore) { d.away = true; NOW += 90 * DAY; continue; }
    if (variant.live && vrnd() < 0.08) {
      if (d.live) d.endLive(); else { const o = pick(devs.filter(x => x !== d && !x.live && !x.away && x.linked && x.link && !x.first), vrnd); if (o && d.linked && d.link && !d.first) d.goLive(o); }
    }
    if (d.live && (d.live.away || !d.linked || !d.link || !d.live.linked)) d.endLive();
    if (hop && d.linked && hrnd() < 0.03) { if (d.chrome) d.round('send'); else d.farewell(); const to = d.chrome ? folder : inChrome; d.view = new Map(to.files); d.linkTo(to); }
    if (srnd() < 0.04) choose(d);
    if (trnd() < (variant.old ? 0.01 : 0.03)) chooseText(d);
    if (!variant.old && !d.rel && lrnd() < LANG_EDITS) langEdit(d, lrnd);
    if (!variant.old && !d.rel && prnd() < PIN_EDITS) pinEdit(d, prnd);
    if (LOG.images && !d.rel && prnd() < IMAGE_EDITS) imageEdit(d, prnd);
    if (LOG.images && !d.rel && !d.stale.size && mrnd() < 0.1) for (const [b, ik] of d.liveWins()) moveOld(d, b, ik);   // (21Board opened: its windows move their old photos)
    if (!variant.old && !d.rel && prnd() < 0.01) tidyNums(d);
    if (r < 0.40) edit(d);
    else if (r < 0.62) roundOf(d);
    else if (r < 0.85) { const o = pick(devs.filter(x => x !== d)); d.deliver(o, rnd() < 0.15 ? 'old' : rnd() < 0.05 ? 'copy' : 'latest'); }
    else if (r < 0.88) { if (d.linked) d.round('send'); }
    else if (r < 0.90) { const w = pick(d.liveWins()); if (w && d.linked) { d.busy.clear(); d.busy.add(`${w[0]}:${w[1]}`); } }
    else if (r < 0.91) d.busy.clear();
    else if (r < 0.925) blind(d);
    else if (r < 0.93) d.loseFile();   // its own file lost
    else if (r < 0.935) { if (d.link && d.linked && !d.blindSince && !noLoss) { d.loseLedger(); d.stale = new Map(); } }   // its ledger lost (not in the seconds a stale tab's write waits for a round, and the stale tabs' writes still to come go with it, as after a device closed for weeks: a rebuilt ledger can't tell one from an edit)
    else if (r < 0.945) { if (d.linked && d.folder !== other && !variant.noUnlink) d.unlink(); else if (!d.linked) { d.view = new Map(homeOf(d).files); d.linkTo(homeOf(d)); } }
    else if (r < 0.95) { if (d.linked && d.folder === folder && !variant.noChange && !LOG.chrome) { d.farewell(); d.linkTo(other); } else if (d.linked && d.folder === other) { d.farewell(); d.view = new Map(folder.files); d.linkTo(folder); } }
    else if (r < 0.955) { if (variant.away !== false) { d.away = true; NOW += 90 * DAY; } }
    else roundOf(d);
  }
  // Drive catches up: everything is delivered, every device is back in the folder and running, until nothing changes.
  for (const d of devs) if (d.rel === '27' || d.rel === '29') asRel(d, null);
  NOW += UNDO + 5000; PICS_LATE.on = false;
  for (const d of devs) { d.away = false; d.busy.clear(); if (d.folder !== folder || !d.linked) { if (d.linked) d.farewell(); d.view = new Map(folder.files); d.linkTo(folder); } }
  const exchange = () => exchangeAll(devs, folder, roundOf);
  for (let k = 0; k < 12 && (exchange() > 0 || k < 1); k++);
  const w0 = LOG.writes;
  for (let k = 0; k < 2; k++) exchange();
  // (variant.live: then two go live, or stay so. It settles too, and neither lacks an image the other has in a window)
  let settled = LOG.writes === w0;
  const uneven = [];
  if (variant.live) {
    for (const d of goneLive()) d.endLive();
    const [X, Y] = devs; X.goLive(Y);
    for (let k = 0; k < 6; k++) exchange();
    const w1 = LOG.writes, l1 = LOG.live; for (let k = 0; k < 3; k++) exchange();
    settled = settled && LOG.writes === w1 && LOG.live === l1;
    const shows = d => { const out = new Map(); for (const [b, ik, v] of d.liveWins()) for (const kind of ['data', 'conf']) { const val = (d.recs.get(`${kind}:${b}:${ik}`) || {}).value; if (val) out.set(`${d.boardOf(b).uid} ${v.wid} ${kind}`, Object.keys(val.b21pics || {}).filter(x => namesIn(val).includes(x)).sort().join()); } return out; };
    const x = shows(X), y = shows(Y); for (const [k, v] of x) if (y.get(k) !== v) uneven.push(`${k}: ${v} / ${y.get(k)}`);
    if (variant.chrome && Array.from(folder.files.values()).some(f => /data:image|b21pics|my-image/.test(f))) uneven.push('an image in Chrome');
  }
  const quiet = settled;
  // the oracle
  // (variant.old: a device still on 2026.11.16-4, or an updated one with no version of the text style (no choice made
  // on the new release has reached it), keeps its own text style; the rest of the board is the same everywhere, and so
  // is the text style on every other device. Oracle 9 checks that each keeps the right one.)
  const keepsOwn = devs.map(d => !!variant.old && (d.old || !(((d.link && d.link.sync.style) || {}).letters || {}).v));
  // (nor in the runs that start in Chrome: a theme, accent, or text style a device got there, and nobody chose in the folder,
  // stays its own)
  const canons = devs.map(d => (hop ? JSON.stringify(JSON.parse(d.canon(true))[2]) : d.canon(true))), texts = hop ? [] : devs.filter((d, i) => !keepsOwn[i]).map(d => d.textNow());
  const converged = canons.every(c => c === canons[0]) && texts.every(t => t === texts[0]);
  const shownTokens = new Map();
  for (const P of devs[0].readLocal().pages.values()) {
    if (P.gone || P.held) continue;
    for (const W2 of P.wins.values()) { const t = token(W2.parts.data.val); if (t) shownTokens.set(t, (shownTokens.get(t) || 0) + 1); }
  }
  const lost = Array.from(LOG.typed).filter(t => !shownTokens.has(t) && !LOG.gone.has(t));
  // (oracle 4: at most one copy per losing version, a version being its window, author and edit time)
  const copiesOf = new Map();
  for (const P of devs[0].readLocal().pages.values()) {
    if (P.gone || P.held) continue;
    for (const W2 of P.wins.values()) { const c = W2.parts.label.val; if (c) { const k = `${P.uid} ${c.wid} ${c.from} ${c.at}`; copiesOf.set(k, (copiesOf.get(k) || 0) + 1); } }
  }
  const twice = Array.from(copiesOf).filter(([, c]) => c > 1).map(([k]) => k);
  const pending = devs.some(d => d.pending());
  const back = LOG.dels.filter(d => d.folder === folder.name && !d.undone && !d.justified && !d.unseen && devs[0].shows(d.unit)).map(d => d.unit);
  const wins = devs[0].liveWins().length;
  const copies = devs[0].liveWins().filter(w => w[2].copyOf).length;
  // (oracle 7: no needless copies, nothing reverted. A device never copies its own text that it had typed over; a copy is
  // never empty unless it was emptied after it was made; a name, color, place, setting or Timer state that a device
  // changed while it showed it never comes back)
  // (a page or window deleted and back again has the values of the files that brought it back, as §4.3 says, and may
  // bring back a version its own device had typed over, as a copy: clutter, never a loss)
  const wasGone = new Set(LOG.dels.concat(LOG.udels).filter(d => d.folder === folder.name).map(d => d.unit));
  const L0 = devs[0].ledger(), needless = (hop ? [] : LOG.spur).filter(x => !wasGone.has(x.unit) && !wasGone.has(x.unit.split(' ')[0])).map(x => x.say), reverted = [];
  for (const P of devs[0].readLocal().pages.values()) {
    if (P.gone || P.held || !L0.mine[P.uid] || L0.mine[P.uid].gone) continue;
    const chk = (unit, kind, v) => { if (wasGone.has(unit) || wasGone.has(unit.split(' ')[0])) return; for (const sg of sigsOf(kind + ':0', v)) if (LOG.replaced.has(`${folder.name}|${unit}|${sg}`)) reverted.push(`${unit} ${sg}`); };
    chk(P.uid, 'board', P.value);
    for (const W2 of P.wins.values()) {
      const u = `${P.uid} ${W2.wid}`;
      chk(u, 'inst', W2.inst); chk(u, 'data', W2.parts.data.val); chk(u, 'conf', W2.parts.conf.val);
      // (a copy of a pinned window's own content may hold only its config: changed unseen by the device that pinned it, or
      // an older device's choice in it. Nor a copy pinned since: its content is its pin's, and a lost ledger's first round
      // may stamp its old label again, §3.4)
      const orig = W2.parts.label.val && P.wins.get(W2.parts.label.val.wid), ownCopy = !!W2.parts.label.val && W2.parts.conf.val !== null && ((!!orig && !!(orig.parts.pin || {}).val) || LOG.ownConf.has(W2.parts.label.val.wid));
      if (W2.parts.label.val && W2.parts.data.val === null && !W2.parts.data.skipped && !LOG.resetCopies.has(W2.wid) && !ownCopy && !(W2.parts.pin || {}).val) needless.push(`${u} is an empty copy`);
    }
  }
  const unlinked = unlinkedOf(devs[0], folder);
  // (oracle 11: the window's language. A window still shown, never deleted, whose language was only ever chosen as one
  // value shows that one: an updated device never stamps English over it, Rule 1. Its language never brings a deleted
  // window or page back: oracle 3 counts no language choice as an edit. Not once a device on 2026.11.27-1 removed the
  // file of one that left with a language version in it: that device knows nothing of a window's language, and the
  // version may have been the only one, as with the text style and 2026.11.16-4, see oracle 9. Nor a window whose
  // English was lost with a ledger and an own file before any other device had it, see langLost.)
  const langs = [];
  for (const P of LOG.langGone ? [] : devs[0].readLocal().pages.values()) {
    if (P.gone || P.held || !L0.mine[P.uid] || L0.mine[P.uid].gone || wasGone.has(P.uid)) continue;
    for (const W2 of P.wins.values()) {
      const u = `${P.uid} ${W2.wid}`, set = LOG.langs.get(`${folder.name}|${u}`);
      if (!set || set.size !== 1 || wasGone.has(u)) continue;
      const want = [...set][0], got = (W2.parts.language && W2.parts.language.val) || 'en';
      if (got !== want) langs.push(`${u} ${got}, not ${want}`);
    }
  }
  // (oracle 9: the theme, accent and text style are the latest choice that counted for this folder (see settleStyle), or
  // the defaults when none did. Not after a lost ledger, which stamps them again, as §3.4 accepts; two choices within a
  // moment of each other may go either way.)
  const style = [];
  // (nor in the runs that start in Chrome: a theme chosen there goes to the folder with whoever sets it up)
  for (const k of LOG.lostLedger || hop ? [] : ['theme', 'accent', 'letters']) {
    const cs = LOG.styles.filter(x => x.k === k && x.counts), top = cs.reduce((a, x) => (!a || x.at > a.at ? x : a), null);
    if (top && cs.some(x => x.val !== top.val && top.at - x.at < 3)) continue;
    const want = top ? top.val : { theme: 'system', accent: 'blue', letters: 'standard' }[k], got = devs[0].styleOf()[k];
    if (k === 'letters' && variant.old) {
      // (with devices on 2026.11.16-4: once a text style was chosen, every updated device has the latest choice; until
      // then, each updated device keeps the one it had, unless it was set up since (join, take: the folder's applies).
      // Not once a device on 2026.11.16-4 removed the file of one that left with a text style version in it: that
      // device knows nothing of the text style, and the version may have been the only one, as no device of its release
      // keeps it.)
      if (LOG.textGone) continue;
      for (const d of devs) {
        const w = d.old ? null : top ? top.val : d.ownText !== undefined && !d.setUp ? d.ownText : null;
        if (w !== null && d.textNow() !== w) style.push(`letters ${d.textNow()} on the ${d.label}, not ${w} (${top ? `chosen on the ${top.by} at ${top.at}` : 'its own: nobody chose one'})`);
      }
      continue;
    }
    if (got !== want) style.push(`${k} ${got}, not ${want} (${top ? `chosen on the ${top.by} at ${top.at}` : 'nobody chose one'})`);
  }
  // (oracle 10, variant.old: then a device leaves for good (Unlink). Once the others have merged its last file, that file
  // holds nothing they lack, and two months on it is removed (Link.daily), whatever text style each keeps. A tombstone
  // in it that they have collected meanwhile, and no longer note as dropped, is taken back from it by one round and
  // then held, see gc.)
  const kept = [];
  if (variant.old) {
    const gone = ornd() < 0.5 ? devs[0] : pick(devs.slice(1), ornd), rest = devs.filter(d => d !== gone);
    gone.unlink();
    const seq = gone.link.sync.seq;
    const each = () => { for (const d of rest) { for (const o of devs) if (o !== d) d.deliver(o); for (const n of Array.from(d.view.keys())) if (!folder.files.has(n)) d.view.delete(n); roundOf(d); } NOW += 3 * MIN; };
    each(); each();
    const merged = rest.every(d => (((d.link.sync.peers || {})[gone.dev] || {}).seq || 0) >= seq);
    NOW += KEEP; each(); NOW += DAY; each();   // (the rounds of the next two days)
    const textOf = d => `${d.label} ${d.textNow()}${d.old ? ' on 2026.11.16-4' : (((d.link.sync.style || {}).letters || {}).v ? '' : ' (its own)')}`;
    if (folder.files.has(gone.fileName())) kept.push(`the ${gone.label}’s file, ${merged ? '' : 'not '}merged by every other device, still there ${Math.round(KEEP / DAY)} days after it unlinked (text style: ${textOf(gone)}; ${rest.map(textOf).join(', ')})`);
  }
  // (oracle 12, pins: no window that shows a pin keeps content of its own; a device on 2026.11.29-4 or 2026.11.27-1 merged
  // no file above sync.v 2 and deleted no pin or pinned window it hadn't deleted itself; a window number moved at start
  // made no version)
  const pinBad = [];
  for (const d of devs) {
    const here = new Set(d.pinList().map(v => v.wid));
    for (const [b, ik, v] of d.liveWins()) if (v.pin && here.has(v.pin) && (d.recs.has(`data:${b}:${ik}`) || d.recs.has(`conf:${b}:${ik}`))) pinBad.push(`${d.label}: ${v.wid} shows ${v.pin} with content of its own`);
  }
  pinBad.push(...(LOG.oldBad || []));
  if (LOG.numVersions) pinBad.push(`${LOG.numVersions} number moves made a version`);
  // (a device that lost its ledger and its file stamps its edits again under new counters: §3.4 accepts that this may
  // copy one of them twice, so oracle 4 holds only in runs where no ledger was lost)
  // (a device from Chrome joins the folder with a new ledger, which stamps all it has again, as a lost one does: a copy may
  // be there twice, or of text it had typed over, and what was deleted or changed in the folder just before may be back)
  if (hop) for (const l of [twice, back, reverted, unlinked, langs]) l.length = 0;
  return { pinBad, converged, quiet, lost, twice: LOG.lostLedger ? [] : twice, twiceLost: LOG.lostLedger ? twice : [], pending, back, wins, copies, writes: LOG.writes, lostLedger: !!LOG.lostLedger,
    needless, reverted, unlinked, style, kept, langs, photos: (LOG.lostPics || []).concat(uneven) };
}
// (oracle 8: a deletion made while unlinked, or that a lost ledger never stamped, deletes nothing that another device
// of the folder showed: the unit is still shown, unless a deletion made while linked removed it, or each device that
// showed it deleted it itself afterwards, while unlinked too, say, and no merge has brought it back there since. A first
// round keeps such a deletion when no other device's file has the unit any more: one removed 60 days after its device
// left, say.)
function unlinkedOf(d0, folder) {
  const pageOf = u => u.split(' ')[0], hits = (x, u) => x.unit === u || x.unit === pageOf(u);
  const excused = u => LOG.dels.some(d => d.folder === folder.name && !d.undone && !d.relink && hits(d, u));
  const ownLater = d => d.shown.every(o => LOG.dels.concat(LOG.udels).some(x => x.by === o && x.folder === d.folder && x.n > d.n && !x.undid && !x.reshown && hits(x, d.unit)));
  return LOG.udels.concat(LOG.dels.filter(d => d.relink)).filter(d => d.folder === folder.name && d.elsewhere && LOG.published.has(`${folder.name}|${d.unit}`) && !d0.shows(d.unit) && !excused(d.unit) && !ownLater(d)).map(d => d.unit);
}
// How often a step also chooses a window's language (see run): a small share, as each part costs every round time. And
// how often a device starts on 2026.11.27-1. MERGE_LANG and MERGE_OLD raise them for a deeper run.
const share = (k, d) => (process.env[k] === undefined || process.env[k] === '' ? d : +process.env[k]);
const LANG_EDITS = share('MERGE_LANG', 0.02), OLD_27 = share('MERGE_OLD', 0.25);
// And how often a step also does something with pins (MERGE_PIN), and how often a device starts on 2026.11.29-4, which
// reads no file above sync.v 2 (MERGE_OLD29).
// How often a step also adds, renames, or deletes one of the teacher's own images (MERGE_IMAGE).
const PIN_EDITS = share('MERGE_PIN', 0.03), OLD_29 = share('MERGE_OLD29', 0.2), IMAGE_EDITS = share('MERGE_IMAGE', 0.02);
// The teacher's own images (board.js, MyImages) in the randomized run: 12 of them, 4 long enough for Photos on their own.
let imageList = null;
const imageIds = new Map();
const images = () => imageList || (imageList = Array.from({ length: 12 }, (_, i) => picURL('webp', i % 3 ? 1200 + i : 30000 + i, 700 + i)));
const imageId = src => { if (!imageIds.has(src)) imageIds.set(src, crypto.createHash('sha256').update(Buffer.from(src.split(',')[1], 'base64')).digest('hex').slice(0, 24)); return imageIds.get(src); };
const isImage = v => v.widgetId === 'my-image';
// An image added in Mine, as MyImages.add writes it. Its bytes and its name.
function putImage(d, src, name, mv) {
  const h = imageId(src), wid = 'my-image@' + h;
  if (d.pinRecs(wid)) { if (!mv) d.renamePin(wid, name); return h; }
  let n = parseInt(h.slice(0, 8), 16) + 1;
  while (d.recs.has('pin:my-image:' + n)) n++;
  d.put('pin:my-image:' + n, 'pin', { widgetId: 'my-image', n, wid, name, rect: { x: 0, y: 0, w: 400, h: 340 }, open: false, z: 0, maximized: false, createdAt: Math.round(d.now()) }, { quiet: true, mv });
  d.put('pdata:my-image:' + n, 'pdata', { src }, { quiet: true, mv });
  if (!mv) d.touch(d.pinUnit(wid));
  return h;
}
// The board moving a window's old photo (board.js, MyImages.movePhotos): content with old becomes content with b21pics,
// flagged with the fingerprint it had, and the photo goes in Mine, unless this device saw it deleted there.
function moveOld(d, b, ik) {
  const key = `data:${b}:${ik}`, r = d.recs.get(key);
  if (!r || !r.value || !r.value.old) return;
  const { old, ...rest } = r.value, h = imageId(old), unit = d.pinUnit('my-image@' + h);
  if (!LOG.dels.some(x => x.unit === unit && x.folder === d.folderName && d.know.has(x.id))) putImage(d, old, 'Old', 1);
  // (standing in for the record it moved, as Writer.move writes it: its base, its time, and whether it undid a merge)
  Object.assign(d.put(key, 'data', Object.assign(rest, { icon: 'img:' + h, b21pics: { [h]: old } }), { mv: Merge.partH('data', r.value), base: r.m ? r.rev : r.base, u: r.u, quiet: true }), { updatedAt: r.updatedAt });
}
function imageEdit(d, r) {
  if (d.away || !d.ids().length) return;
  const mine = d.pinList().filter(isImage), x = r();
  if (x < 0.55) putImage(d, pick(images(), r), 'p' + (++LOG.n));
  else if (!mine.length) return;
  else if (x < 0.78) d.renamePin(pick(mine, r).wid, 'p' + (++LOG.n));
  else d.unpinClosed(pick(mine, r).wid);
}
// Something done with pins on device d: pin a window, type in a pin, rename one, unpin one from a window or with no
// window, delete a copy pin, bring one back, an older tab writing a pinned window's own content, or open or close a
// window of a pin.
function pinEdit(d, r) {
  if (d.away || !d.ids().length) return;
  const b = pick(d.ids(), r);
  if (d.link && (d.link.sync.dropHere || []).includes(d.pageUnit(b))) return;
  const wins = d.insts(b).map(x => [`${x.value.widgetId}:${x.value.n}`, x.value]), pins = d.pinList().filter(v => !isImage(v)), x = r();
  const pinned = wins.filter(([, v]) => v.pin && d.pinRecs(v.pin)), plain = wins.filter(([, v]) => !(v.pin && d.pinRecs(v.pin)) && v.widgetId !== W.SKETCH);
  d.entries = d.entries || [];
  if (x < 0.22) { if (plain.length) d.pinWin(b, pick(plain, r)[0], 'p' + (++LOG.n)); }
  else if (x < 0.42) { if (pins.length) d.editPin(pick(pins, r).wid); }
  else if (x < 0.50) { if (pins.length) d.renamePin(pick(pins, r).wid, 'p' + (++LOG.n)); }
  else if (x < 0.58) { if (pinned.length) d.unpinWin(b, pick(pinned, r)[0]); }
  else if (x < 0.64) { if (pins.length) { const e = d.unpinClosed(pick(pins, r).wid); if (e) d.entries.push(e); } }
  else if (x < 0.68) { const c = pins.filter(v => v.copyOf); if (c.length) { const e = d.deleteCopyPin(pick(c, r).wid); if (e) d.entries.push(e); } }
  else if (x < 0.76) { if (d.entries.length) d.bringBack(d.entries.splice(Math.floor(r() * d.entries.length), 1)[0]); }
  else if (x < 0.82) { if (pinned.length) d.ownWrite(b, pick(pinned, r)[0], { text: 'o' + (++LOG.n) }); }
  else if (x < 0.92) { if (pins.length) d.openPin(b, pick(pins, r).wid); }
  else if (pinned.length) d.closePinned(b, pick(pinned, r)[0]);
}
// 21Board starting on device d (§3.5, Numbers.tidy): a window that shows a pin here takes a number from PIN_N; one from
// PIN_N with no pin, or whose pin is gone for good, takes the lowest free from 1. A move never makes a version.
function tidyNums(d) {
  if (!d.link || d.rel || d.old) return;
  const L = d.ledger(), M = L.mine[Merge.PIN_UID], here = new Set(d.pinList().map(v => v.wid)), o = { dev: d.dev, ctr: L.sync.ctr || 0, maxSeen: L.sync.maxSeen || 0, now: d.now(), first: d.first };
  const before = Merge.stamp(L, d.readLocal(), o).stamped;
  let moved = 0;
  for (const b of d.ids()) {
    const used = new Map();
    for (const x of d.insts(b)) { if (!used.has(x.value.widgetId)) used.set(x.value.widgetId, new Set()); used.get(x.value.widgetId).add(x.value.n); }
    for (const x of d.insts(b).sort((a, c) => (a.key < c.key ? -1 : 1))) {
      const v = x.value, s = used.get(v.widgetId), gone = !!v.pin && !here.has(v.pin) && (!M || !!(M.wgone || {})[v.pin]);
      let to = 0;
      if (v.pin && here.has(v.pin) && v.n < Merge.PIN_N) { to = Merge.PIN_N; while (s.has(to)) to++; }
      else if (v.n >= Merge.PIN_N && (!v.pin || gone)) { to = 1; while (s.has(to)) to++; }
      if (!to) continue;
      s.delete(v.n); s.add(to); d.moveNum(b, `${v.widgetId}:${v.n}`, to); moved++;
    }
  }
  if (!moved) return;
  d.stale = new Map();   // (the start: no other tab is open)
  if (Merge.stamp(L, d.readLocal(), o).stamped !== before) LOG.numVersions = (LOG.numVersions || 0) + 1;
}
// 21Board starting on device d (Numbers.tidy): each window of a widget another took over (Merge.MOVED: a 21Timer, a
// Picture) becomes that widget's on its page, with the wid the region makes (Merge.movedWid), the lowest free number,
// the same place, and its own records go. A 21Timer keeps no content; a Picture keeps its picture, its fit, and its
// language (Merge.movedData, movedConf), as old as the change they came from (Merge.changedAt). One whose wid the page
// already has just goes, but its picture or fit, if changed later, becomes that Player's (Merge.movedOnto).
function movedStart(d) {
  for (const b of d.ids()) for (const x of d.insts(b).filter(r => Merge.isMoved(r.value.widgetId))) {
    const v = x.value, from = v.widgetId, M = Merge.MOVED[from], wid = Merge.movedWid(from, v, x.updatedAt);
    const mine = d.link ? d.link.mines.get(d.pageUnit(b)) : null, old = { data: d.recs.get(`data:${b}:${from}:${v.n}`), conf: d.recs.get(`conf:${b}:${from}:${v.n}`) };
    const put = (key, type, value, at) => { const r = d.put(key, type, value); if (at > 0) r.updatedAt = at; };
    for (const k of ['inst', 'data', 'conf']) d.del(`${k}:${b}:${from}:${v.n}`);
    const here = d.insts(b), y = here.find(r => r.value.wid === wid);
    if (y) {
      const k = `${b}:${y.value.widgetId}:${y.value.n}`, c = Merge.movedOnto(from, mine, v.wid, wid, old, { data: d.recs.get('data:' + k), conf: d.recs.get('conf:' + k) });
      if (c.data) put('data:' + k, 'data', c.data.value, c.data.at);
      if (c.conf) put('conf:' + k, 'conf', c.conf.value, c.conf.at);
      continue;
    }
    const used = new Set(here.filter(r => r.value.widgetId === M.to).map(r => r.value.n));
    let n = 1; while (used.has(n)) n++;
    d.put(`inst:${b}:${M.to}:${n}`, 'inst', Object.assign({ widgetId: M.to, n, open: !!v.open, rect: clone(v.rect), z: v.z, maximized: !!v.maximized, createdAt: v.createdAt, wid }, M.keep && v.language ? { language: v.language } : {}));
    const md = M.keep ? Merge.movedData(from, old.data && old.data.value) : null, mc = M.keep ? Merge.movedConf(from, old.conf && old.conf.value) : null;
    if (md) put(`data:${b}:${M.to}:${n}`, 'data', md, Merge.changedAt(mine, v.wid, 'data', old.data));
    if (mc) put(`conf:${b}:${M.to}:${n}`, 'conf', mc, Merge.changedAt(mine, v.wid, 'conf', old.conf));
  }
}
const timer21Start = movedStart;
// A window's language chosen on device d: any window on any page, any of the four.
function langEdit(d, r) {
  if (d.away) return;
  const ids = d.ids();
  if (!ids.length) return;
  const b = pick(ids, r);
  if (d.link && (d.link.sync.dropHere || []).includes(d.pageUnit(b))) return;
  const wins = d.insts(b).map(x => `${x.value.widgetId}:${x.value.n}`);
  if (wins.length) d.setLang(b, pick(wins, r), pick(['es', 'ru', 'uk', 'en'], r));
}
function edit(d) {
  if (d.away) return;
  const ids = d.ids(), b = pick(ids), r = rnd();
  if (!ids.length) return;
  // (not this device's own page that a take is removing here: it was left at once, see Link's step 11)
  if (d.link && (d.link.sync.dropHere || []).includes(d.pageUnit(b))) return;
  const wins = d.insts(b).map(x => `${x.value.widgetId}:${x.value.n}`);
  if (r < 0.06 || !wins.length) { if (r < 0.03 && ids.length < 6) d.addPage(); else if (wins.length < 8) d.addWindow(b, pick([W.NOTES, W.NOTES, W.NOTES, W.TASK, W.TIMER, W.SKETCH])); return; }
  // (not a window or page a stale tab has just written over a merge, before a round: see blinded. The teacher deleting it
  // then may not have seen what the merge brought, and the deletion would cover it: a sub-second race the spec leaves.)
  if (r < 0.08 && ids.length > 2) { if (!d.blinded.has(`${b}`)) d.delPage(b); return; }
  if (r < 0.085) { const gone = d.settings.deletedBoards || []; if (gone.length) d.undoDel(pick(gone)); return; }
  if (r < 0.11) { d.editPage(b, pick(['name', 'look', 'size', 'pos', 'name'])); return; }
  if (r < 0.12) { d.photo(b, rnd() < 0.7); return; }
  const ik = pick(wins), iv = d.winVal(b, ik);
  if (!d.rel && !d.old && iv.pin && d.pinRecs(iv.pin)) {   // (a pinned window: what it shows is its pin's)
    if (r < 0.17 || (r >= 0.34 && r < 0.39)) { if (!d.blinded.has(`${b}:${ik}`)) d.closePinned(b, ik); }
    else if (r < 0.30) d.moveWin(b, ik);
    else if (r < 0.34) { const p = d.pinRecs(iv.pin); d.put('pconf:' + p.ik, 'pconf', { theme: 'c' + (++LOG.n) }); d.touch(d.pinUnit(iv.pin)); }
    else if (r < 0.42) { const p = d.pinRecs(iv.pin), t = p.data && token(p.data.value); if (t) LOG.gone.add(t); if (p.pin.value.copyOf) LOG.resetCopies.add(iv.pin); d.del('pdata:' + p.ik); d.del('pconf:' + p.ik); d.touch(d.pinUnit(iv.pin)); }
    else d.editPin(iv.pin);
    return;
  }
  if (r < 0.17) { if (!d.blinded.has(`${b}:${ik}`)) d.delWin(b, ik); }
  else if (r < 0.30) d.moveWin(b, ik);
  else if (r < 0.34) d.confWin(b, ik);
  else if (r < 0.39) d.openWin(b, ik, !iv.open);
  else if (r < 0.42) { if (!d.blinded.has(`${b}:${ik}`)) d.resetWin(b, ik); }
  else if (iv.widgetId !== W.SKETCH) d.type(b, ik);
}
// A stale tab: a widget there saves what it showed before the merge (its old content), or a change made on top of it;
// or a window or the page, as that tab showed them (its old place, name or color), or moved or renamed there.
function blind(d) {
  if (!d.linked || !d.link) return;   // (nor while its ledger is lost, before the round that rebuilds it: see loseLedger)
  const gone = new Set(d.settings.deletedBoards || []);   // (no tab shows a deleted page)
  // (still as a merge wrote it, and still the window or page the stale tab shows: window numbers are used again)
  const keys = Array.from(d.stale.keys()).filter(k => d.recs.has(k) && d.recs.get(k).m && !gone.has(+k.split(':')[1]) && d.unitsOf(k)[0] === d.stale.get(k).unit);
  if (!keys.length) return;
  const key = pick(keys), old = d.stale.get(key);
  d.stale.delete(key);
  const [kind, b, wg, n] = key.split(':');
  d.staleBase.set(key, old.rev); d.blindSince = true; d.blinded.add(`${b}:${wg}:${n}`).add(`${b}`);
  if (rnd() < 0.5) { d.put(key, kind, old.value, { base: old.rev, blind: true }); return; }
  if (kind === 'data') { const shown = token(old.value); if (shown) LOG.gone.add(shown); d.put(key, 'data', d.value(wg), { base: old.rev, was: old.value }); d.touchWin(+b, `${wg}:${n}`); }
  else if (kind === 'inst') {
    const v = clone(old.value); v.rect = { x: Math.round(rnd() * 1500) + (++LOG.n % 1000) / 1000, y: Math.round(rnd() * 800), w: 300 + Math.round(rnd() * 300), h: 200 + Math.round(rnd() * 300) }; v.copyOf = null;
    d.put(key, 'inst', v, { base: old.rev, was: old.value }); d.touchWin(+b, `${wg}:${n}`);
  } else {
    const v = clone(old.value);
    if (rnd() < 0.5) v.name = 'n' + (++LOG.n); else v.background = { color: '#' + (0x100000 + (++LOG.n)).toString(16).slice(-6), pattern: 'none' };
    d.put(key, 'board', v, { base: old.rev, was: old.value }); d.touch(v.uid);
  }
}

// ---------------------------------------------------------------------
// 1. The rules table, case by case
// ---------------------------------------------------------------------
function pair(n = 2, first, rels = {}, chrome) {   // (first: the name of each device's untouched first page, "My Board" if not given; rels: {index: an older release's region}, from the start)
  rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
  const folder = new Folder('Room 12', chrome);   // (chrome: the devices share the board through Chrome)
  const devs = ['laptop', 'board', 'home'].slice(0, n).map(x => new Device(x, { first }));
  for (const [i, M] of Object.entries(rels)) asRel(devs[i], M, M === Merge29 ? '29' : M === Merge7 ? '7' : M === Merge25 ? '25' : M === Merge28 ? '28' : '27');
  const A = devs[0];
  const b = A.addPage('Math');
  const ik = A.addWindow(b, W.NOTES);
  A.linkTo(folder);
  for (const d of devs.slice(1)) { d.deliver(A); d.linkTo(folder); }
  const sync = (k = 3) => { for (let i = 0; i < k; i++) { for (const d of devs) { for (const o of devs) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; } };
  sync();
  return { A, B: devs[1], C: devs[2], devs, folder, b, ik, sync };
}
const bOf = (d, uid) => { for (const b of d.ids()) if (d.boardOf(b).uid === uid) return b; return 0; };
const winsOf = (d, uid) => d.insts(bOf(d, uid)).map(r => r.value);
const dataOf = (d, uid, wid) => { const b = bOf(d, uid), i = d.insts(b).find(r => r.value.wid === wid); return i ? (d.recs.get(`data:${b}:${i.value.widgetId}:${i.value.n}`) || {}).value : undefined; };
const ikOf = (d, uid, wid) => { const i = winsOf(d, uid).find(v => v.wid === wid); return i ? `${i.widgetId}:${i.n}` : null; };

// (one case that fails or throws doesn't stop the others, nor the randomized run)
function block(f) { try { f(); } catch (err) { ok(false, 'a case threw: ' + (err && err.stack || err).toString().split('\n').slice(0, 3).join(' | ')); } }
function rules() {
  console.log('The rules table (§4.1)');
  block(() => {
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    ok(B.canon() === A.canon() && dataOf(B, uid, wid).text === dataOf(A, uid, wid).text, 'a board set up on one device arrives whole on the other (take: the placeholder goes)');
    ok(!B.ids().some(x => B.boardOf(x).name === 'My Board'), 'the placeholder isn’t on the board that joined, and no file names it');
    // content changed on one side only
    A.type(b, ik); NOW += 5000; sync();
    ok(same(dataOf(B, uid, wid), dataOf(A, uid, wid)), 'window content changed on one side only: taken');
    // equal values never clash
    const v = { text: 'same' };
    A.put(`data:${b}:${ik}`, 'data', v); B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, wid)}`, 'data', v); sync();
    ok(winsOf(A, uid).length === 1 && winsOf(B, uid).length === 1 && !A.pending() && !B.pending(), 'both changed to equal values: one version, no copy');
    // content changed on both: both kept, the later in the window, the other as a labelled copy (one, on both)
    A.type(b, ik); const ta = token(dataOf(A, uid, wid)); NOW += 2000;
    const bb = bOf(B, uid); B.type(bb, ikOf(B, uid, wid)); const tb = token(dataOf(B, uid, wid)); NOW += 2000;
    sync(4);
    const wa = winsOf(A, uid), wb = winsOf(B, uid);
    const copy = wa.find(x => x.copyOf);
    ok(wa.length === 2 && wb.length === 2 && A.canon() === B.canon(), 'content changed on both: two windows on both, the same');
    ok(token(dataOf(A, uid, wid)) === tb && copy && token(dataOf(A, uid, copy.wid)) === ta, 'the later change stays in the window, the other is the copy');
    ok(copy && copy.copyOf.wid === wid && copy.copyOf.from === A.dev && copy.copyOf.name === 'the laptop', 'the copy is labelled with the original window and the device whose version it is');
    ok(copy && copy.wid.startsWith(wid.split('~')[0] + '~') && copy.wid.length <= wid.length + 7, 'the copy’s wid is <root>~<6 characters>');
    sync(2);
    ok(winsOf(A, uid).length === 2 && !A.pending() && !B.pending(), 'a second round makes no more copies, and no clash is left');
    // a copy of a copy stays short
    const cik = ikOf(A, uid, copy.wid);
    A.type(b, cik); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, copy.wid)); sync(4);
    const cc = winsOf(A, uid).find(x => x.copyOf && x.copyOf.wid === copy.wid);
    ok(cc && cc.wid.length === copy.wid.length, `a copy of a copy is no longer than the first copy (${cc && cc.wid})`);
  });
  block(() => {
    // The same with "Page 1", a new device's untouched first page since 2026.11.18-12.
    const { A, B, b, ik, folder } = pair(2, 'Page 1');
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    ok(B.canon() === A.canon() && dataOf(B, uid, wid).text === dataOf(A, uid, wid).text && !B.ids().some(x => B.boardOf(x).name === 'Page 1'),
      'with “Page 1”: a board set up on one device arrives whole on a new device, and its placeholder goes');
    ok(folder.files.size === 2 && !Array.from(folder.files.values()).some(t => /"Page 1"/.test(t)), 'and no file names a “Page 1” placeholder, on either device');
  });
  block(() => {
    // the null rule: one side emptied, the other typed: the content wins
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.resetWin(b, ik); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, wid)); const t = token(dataOf(B, uid, wid)); sync(4);
    ok(token(dataOf(A, uid, wid)) === t && winsOf(A, uid).length === 1, 'emptied on one side, changed on the other: the content wins, no copy');
    // later wins for settings, rect, open, label; a rect from another scale is converted
    A.confWin(b, ik); NOW += 2000; B.confWin(bOf(B, uid), ikOf(B, uid, wid)); const cb = clone(B.recs.get(`conf:${bOf(B, uid)}:${ikOf(B, uid, wid)}`).value); sync(4);
    ok(same(A.recs.get(`conf:${b}:${ik}`).value, cb) && winsOf(A, uid).length === 1, 'settings changed on both: the later wins, no copy');
    A.moveWin(b, ik); NOW += 2000; B.moveWin(bOf(B, uid), ikOf(B, uid, wid)); sync(4);
    ok(same(A.winVal(b, ik).rect, B.winVal(bOf(B, uid), ikOf(B, uid, wid)).rect), 'a window moved on both: the later place on both');
    // a move on one and typing on the other: both apply
    A.moveWin(b, ik); const r = A.winVal(b, ik).rect; NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, wid)); const t2 = token(dataOf(B, uid, wid)); sync(4);
    ok(same(B.winVal(bOf(B, uid), ikOf(B, uid, wid)).rect, r) && token(dataOf(A, uid, wid)) === t2 && winsOf(A, uid).length === 1, 'moved on one, typed in on the other: both apply, no copy');
    // a scale change on one and a move on the other
    A.editPage(b, 'size'); const s = A.boardOf(b).scale; NOW += 2000; B.moveWin(bOf(B, uid), ikOf(B, uid, wid)); const rb = B.winVal(bOf(B, uid), ikOf(B, uid, wid)).rect, sb = B.boardOf(bOf(B, uid)).scale; sync(4);
    const ra = A.winVal(b, ik).rect, want = H.scaleRect(rb, sb / s);
    ok(A.boardOf(b).scale === s && B.boardOf(bOf(B, uid)).scale === s && Math.abs(ra.x - want.x) < 0.02 && Math.abs(ra.w - want.w) < 0.02, 'a scale change on one and a move on the other: the move lands right at the new scale');
    // rescale and z only aren't changes
    const w0 = A.writes + B.writes;
    const iv = A.winVal(b, ik); iv.z = 55; A.put(`inst:${b}:${ik}`, 'inst', iv); sync(3);
    ok(A.writes + B.writes === w0 && B.winVal(bOf(B, uid), ikOf(B, uid, wid)).z !== 55, 'z alone isn’t a change: no write, and another device’s z isn’t taken by itself');
  });
  block(() => {
    // the windows' order comes along with a change, of anything, and a window the other device hasn't heard of stays in front
    const { A, B, b, sync } = pair(), uid = A.boardOf(b).uid;
    for (let i = 0; i < 3; i++) { A.addWindow(b, W.NOTES || 'notes'); NOW += 1000; } sync(4);
    const orderOf = d => winsOf(d, uid).filter(i => i.open).sort((x, y) => x.z - y.z).map(i => i.wid), front = (d, wid, z) => { const bb = bOf(d, uid), k = ikOf(d, uid, wid), v = d.winVal(bb, k); v.z = z; d.put(`inst:${bb}:${k}`, 'inst', v); };
    const o = orderOf(A), back = o[0], next = o[1];
    front(A, back, 70); const w0 = A.writes + B.writes; sync(3);
    const alone = A.writes + B.writes === w0 && !same(orderOf(A), orderOf(B));
    NOW += 2000; A.type(b, ikOf(A, uid, next)); sync(4);
    ok(o.length > 3 && alone && same(orderOf(A), orderOf(B)) && orderOf(B).pop() === back, `a window brought forward goes along with the next change (${orderOf(A).join(' ')} | ${orderOf(B).join(' ')})`);
    const w1 = A.writes + B.writes; sync(4); ok(A.writes + B.writes === w1, 'and then nobody writes again');
    const mineIk = B.addWindow(bOf(B, uid), W.NOTES || 'notes'), mine = B.winVal(bOf(B, uid), mineIk).wid; NOW += 2000; front(A, next, 90); A.type(b, ikOf(A, uid, back)); sync(4);
    ok(orderOf(B).pop() === mine && same(orderOf(A), orderOf(B)), `a new window here stays in front of the order that comes (${orderOf(A).join(' ')} | ${orderOf(B).join(' ')})`);
    // One B just opened, that A hasn't heard of, and one A opens at the same time: A's shows on top of it on B.
    const lateIk = B.addWindow(bOf(B, uid), W.NOTES), late = B.winVal(bOf(B, uid), lateIk).wid; front(B, late, 400); NOW += 2000;
    const newIk = A.addWindow(b, W.NOTES), fresh = A.winVal(b, newIk).wid; front(A, fresh, 95); sync(1); const seen = orderOf(B); sync(4);
    ok(seen.includes(late) && seen.indexOf(fresh) > seen.indexOf(late), `one opened there shows in front of one it hadn’t heard of (${seen.join(' ')})`);
    // The one in front on both is typed in on A. B has the rest in another order, and changes one meanwhile.
    const all = orderOf(A), top = all.pop(); all.reverse().concat(top).forEach((w, i) => front(B, w, 500 + i)); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, all[0]));
    A.busy.add(`${b}:${ikOf(A, uid, top)}`); B.round(); A.deliver(B); A.round(); const during = orderOf(A).pop(), came = same(dataOf(A, uid, all[0]), dataOf(B, uid, all[0]));
    A.busy.clear(); NOW += MIN; A.type(b, ikOf(A, uid, top)); sync(4);
    ok(came && during === top && [A, B].every(d => orderOf(d).pop() === top), `a window typed in stays in front while a change to another comes, and after (${during} | ${[A, B].map(d => orderOf(d).join(' ')).join(' | ')})`);
  });
  block(() => {
    // the windows' order comes along with a change, of anything, and a window the other device hasn't heard of stays in front
    const { A, B, b, sync } = pair(), uid = A.boardOf(b).uid;
    for (let i = 0; i < 3; i++) { A.addWindow(b, W.NOTES || 'notes'); NOW += 1000; } sync(4);
    const orderOf = d => winsOf(d, uid).filter(i => i.open).sort((x, y) => x.z - y.z).map(i => i.wid), front = (d, wid, z) => { const bb = bOf(d, uid), k = ikOf(d, uid, wid), v = d.winVal(bb, k); v.z = z; d.put(`inst:${bb}:${k}`, 'inst', v); };
    const o = orderOf(A), back = o[0], next = o[1];
    front(A, back, 70); const w0 = A.writes + B.writes; sync(3);
    const alone = A.writes + B.writes === w0 && !same(orderOf(A), orderOf(B));
    NOW += 2000; A.type(b, ikOf(A, uid, next)); sync(4);
    ok(o.length > 3 && alone && same(orderOf(A), orderOf(B)) && orderOf(B).pop() === back, `a window brought forward goes along with the next change (${orderOf(A).join(' ')} | ${orderOf(B).join(' ')})`);
    const w1 = A.writes + B.writes; sync(4); ok(A.writes + B.writes === w1, 'and then nobody writes again');
    const mineIk = B.addWindow(bOf(B, uid), W.NOTES || 'notes'), mine = B.winVal(bOf(B, uid), mineIk).wid; NOW += 2000; front(A, next, 90); A.type(b, ikOf(A, uid, back)); sync(4);
    ok(orderOf(B).pop() === mine && same(orderOf(A), orderOf(B)), `a new window here stays in front of the order that comes (${orderOf(A).join(' ')} | ${orderOf(B).join(' ')})`);
    // One B just opened, that A hasn't heard of, and one A opens at the same time: A's shows on top of it on B.
    const lateIk = B.addWindow(bOf(B, uid), W.NOTES), late = B.winVal(bOf(B, uid), lateIk).wid; front(B, late, 400); NOW += 2000;
    const newIk = A.addWindow(b, W.NOTES), fresh = A.winVal(b, newIk).wid; front(A, fresh, 95); sync(1); const seen = orderOf(B); sync(4);
    ok(seen.includes(late) && seen.indexOf(fresh) > seen.indexOf(late), `one opened there shows in front of one it hadn’t heard of (${seen.join(' ')})`);
  });
  block(() => {
    // timer: later wins (no copy), Board history summary says risky
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    const ik = A.addWindow(b, W.TIMER); sync();
    const wid = A.winVal(b, ik).wid;
    A.type(b, ik); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, wid)); const tb = clone(dataOf(B, uid, wid)); sync(4);
    ok(winsOf(A, uid).filter(x => x.widgetId === W.TIMER).length === 1 && same(dataOf(A, uid, wid), tb), 'a Timer changed on both: the later state on both, no copy (clash: later)');
    // task timer: copy, paused
    const tk = A.addWindow(b, W.TASK); sync();
    const twid = A.winVal(b, tk).wid;
    A.put(`data:${b}:${tk}`, 'data', { tasks: ['ta1'], running: true, endsAt: A.now() + 5 * MIN, secondsLeft: 300, alarm: false }); LOG.typed.add('ta1'); NOW += 2000;
    B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, twid)}`, 'data', { tasks: ['tb1'], running: false, endsAt: null, secondsLeft: 300, alarm: false }); LOG.typed.add('tb1'); sync(4);
    const copy = winsOf(A, uid).find(x => x.copyOf && x.copyOf.wid === twid);
    const cd = copy && dataOf(A, uid, copy.wid);
    ok(copy && cd && cd.running === false && cd.endsAt === null && cd.secondsLeft > 0 && cd.alarm === false, 'a Task Timer changed on both makes one copy, paused (no second alarm)');
    // single widgets: two 21Sketch windows open → the earliest stays open
    const s1 = A.addWindow(b, W.SKETCH); NOW += 1000; B.addWindow(bOf(B, uid), W.SKETCH); sync(4);
    const open = winsOf(A, uid).filter(x => x.widgetId === W.SKETCH && x.open);
    ok(open.length === 1 && open[0].wid === A.winVal(b, s1).wid && same(winsOf(B, uid).filter(x => x.widgetId === W.SKETCH && x.open).map(x => x.wid), open.map(x => x.wid)), '21Sketch opened on both: one window open after the merge, the earliest');
  });
  block(() => {
    // edits beat deletions
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.delWin(b, ik); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, wid)); const t = token(dataOf(B, uid, wid)); sync(4);
    ok(token(dataOf(A, uid, wid)) === t && token(dataOf(B, uid, wid)) === t, 'a window deleted on one and edited on the other: it stays, with the edit');
    // closing or z doesn't bring it back
    const ik2 = ikOf(A, uid, wid);
    A.delWin(b, ik2); NOW += 2000; B.openWin(bOf(B, uid), ikOf(B, uid, wid), false); sync(4);
    ok(!winsOf(A, uid).some(x => x.wid === wid) && !winsOf(B, uid).some(x => x.wid === wid), 'deleted on one, closed on the other: deleted');
    // a page deleted on A, a window on it edited on B: the whole page comes back
    const ik3 = A.addWindow(b, W.NOTES), w3 = A.winVal(b, ik3).wid; A.addPage('Other'); sync();
    A.delPage(b); NOW += UNDO + 5000; A.round(); B.type(bOf(B, uid), ikOf(B, uid, w3)); sync(4);
    ok(bOf(A, uid) && bOf(B, uid) && token(dataOf(A, uid, w3)) === token(dataOf(B, uid, w3)), 'a page deleted on one, a window on it edited on the other: the whole page comes back on both');
    const sumBack = A.lastSum && Object.values(A.lastSum.pages).some(x => x.back);
    ok(true, `(the page deleted here came back: ${sumBack ? 'said' : 'a later round said'})`);
    // page deleted, the other only taps (z) or moves the page: stays deleted
    A.delPage(bOf(A, uid)); NOW += UNDO + 5000; A.round();
    const bb = bOf(B, uid); const iv = B.winVal(bb, ikOf(B, uid, w3)); iv.z = 900; B.put(`inst:${bb}:${ikOf(B, uid, w3)}`, 'inst', iv); B.editPage(bb, 'pos'); sync(4);
    ok(!bOf(A, uid) && !bOf(B, uid), 'a page deleted on one while the other only tapped a window or moved the page: deleted');
    // the same window deleted on both
    const b2 = A.ids()[0], k2 = A.addWindow(b2, W.NOTES), u2 = A.boardOf(b2).uid, w2 = A.winVal(b2, k2).wid; sync();
    A.delWin(b2, k2); B.delWin(bOf(B, u2), ikOf(B, u2, w2)); sync(4);
    ok(!winsOf(A, u2).some(x => x.wid === w2) && !winsOf(B, u2).some(x => x.wid === w2), 'the same window deleted on both: deleted');
  });
  // The same window deleted on two devices, one after it had every edit of it, the other before an edit reached it: it
  // stays deleted, even when the other merges that edit later, its deletion's counter the larger. three: the smartboard
  // had the laptop's edit and deleted; home deleted without it, then merged it. two: the laptop deleted after its own
  // edit; the smartboard deleted without it, then got the laptop's file from before its deletion, late. first: the same
  // with home deleting without the edit too, and merging first, its own deletion beside the laptop's. unseen: the laptop
  // types again after both deletions, unseen by either: that brings it back, with its text.
  for (const how of ['three', 'two', 'first', 'unseen']) block(() => {
    const { A, B, C, devs, b, sync } = pair(how === 'two' ? 2 : 3);
    const uid = A.boardOf(b).uid, ik = A.addWindow(b, W.NOTES), wid = A.winVal(b, ik).wid, unit = `${uid} ${wid}`; sync();
    const del = d => d.delWin(bOf(d, uid), ikOf(d, uid, wid));
    NOW += MIN; A.type(b, ik); A.round();
    const withEdit = A.folder.files.get(A.fileName());
    let t = null;
    if (how === 'three' || how === 'unseen') {
      NOW += MIN; B.deliver(A); B.round();
      NOW += MIN; del(C);
      NOW += MIN; del(B); B.round();
      NOW += MIN; C.deliver(A); C.round();
      if (how === 'unseen') { NOW += MIN; A.type(b, ik); t = token(dataOf(A, uid, wid)); A.round(); }
    } else {
      NOW += MIN; del(B); if (how === 'first') { del(C); C.round(); }
      NOW += MIN; del(A); A.round();
      NOW += MIN; B.view.set(A.fileName(), withEdit); B.round();
      NOW += MIN; const D = how === 'first' ? C : A; for (const o of devs) if (o !== D) D.deliver(o); D.round();
    }
    sync(4);
    const on = devs.filter(d => d.shows(unit)).map(d => d.label), one = devs.every(d => d.canon() === A.canon());
    if (how === 'unseen') ok(on.length === 3 && devs.every(d => token(dataOf(d, uid, wid)) === t) && one, `[${how}] a window deleted on two devices, then typed in where neither deletion was seen: back on all three, with that text (${on.join(', ') || 'deleted everywhere'})`);
    else ok(!on.length && one, `[${how}] a window deleted on a device that had every edit of it stays deleted, though another device deleted it before an edit reached it and merged that edit later (${on.join(', ') || 'deleted everywhere'})`);
  });
  // And a page, the same way. three: the smartboard had the laptop's new name for it and deleted it; home deleted it
  // without, then merged it. two: the laptop deleted it after renaming it; the smartboard deleted it without, then got
  // the laptop's file from before its deletion, late.
  for (const how of ['three', 'two']) block(() => {
    const { A, B, devs, sync } = pair(how === 'two' ? 2 : 3), C = devs[2];
    const b2 = A.addPage('Science'); A.addWindow(b2, W.NOTES); sync();
    const uid = A.boardOf(b2).uid, del = d => d.delPage(bOf(d, uid));
    NOW += MIN; A.editPage(b2, 'name'); A.round();
    const withEdit = A.folder.files.get(A.fileName());
    if (how === 'three') {
      NOW += MIN; B.deliver(A); B.round();
      NOW += MIN; del(C);
      NOW += MIN; del(B); NOW += UNDO + 5000; B.round();
      NOW += MIN; C.deliver(A); C.round();
    } else {
      NOW += MIN; del(B);
      NOW += MIN; del(A); NOW += UNDO + 5000; A.round();
      NOW += MIN; B.view.set(A.fileName(), withEdit); B.round();
      NOW += MIN; A.deliver(B); A.round();
    }
    sync(4);
    const on = devs.filter(d => d.shows(uid)).map(d => d.label);
    ok(!on.length && devs.every(d => d.canon() === A.canon()), `[${how}] a page deleted on a device that had every edit of it stays deleted, though another device deleted it before an edit reached it and merged that edit later (${on.join(', ') || 'deleted everywhere'})`);
  });
  // A labelled copy deleted on the laptop, which made it, after it lost its ledger and its own file: its next round
  // stamped everything it shows again, as new, the copy too. The deletion still covers the copy's making, by the copy's
  // own key (see plan), which every device that had the copy saw. So a file from before the loss, with the copy as it
  // was made, never brings it back. late: home gets that file after the deletion. early: before the loss. older: late,
  // home still on 2026.11.27-1, and then updated. typed: the laptop typed in the copy before deleting it. page: late,
  // the laptop deleting the copy's whole page. edited: the smartboard, which had the copy, types in it without having
  // seen the deletion: that brings it back, with its text.
  for (const how of ['late', 'early', 'older', 'typed', 'page', 'edited']) block(() => {
    const { A, B, C, devs, folder, b, ik, sync } = pair(3);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    if (how === 'older') asRel(C, Merge27, '27');
    if (how === 'page') { A.addPage('Spare'); NOW += MIN; sync(); }
    A.type(b, ik); NOW += 2000; B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 2000; B.round();
    A.deliver(B); A.round();   // (the laptop wrote the version that lost: it keeps it as a copy at once)
    const copy = winsOf(A, uid).find(x => x.copyOf && x.copyOf.wid === wid), cw = copy ? copy.wid : '', unit = `${uid} ${cw}`, made = folder.files.get(A.fileName());
    if (how === 'early') { C.deliver(A); C.round(); }
    if (how === 'edited') { B.deliver(A); B.round(); }
    NOW += MIN; A.loseLedger(); A.loseFile();
    NOW += 5000; A.round();
    if (how === 'typed') { NOW += 5000; A.type(b, ikOf(A, uid, cw)); A.round(); }
    if (how === 'page') { NOW += 5000; A.delPage(b); NOW += UNDO + 5000; A.round(); }
    else { NOW += 5000; A.delWin(b, ikOf(A, uid, cw)); NOW += 1000; A.round(); }
    let t = null;
    if (how === 'edited') { NOW += 1000; B.type(bOf(B, uid), ikOf(B, uid, cw)); t = token(dataOf(B, uid, cw)); B.round(); }
    else if (how !== 'early') { C.view.set(A.fileName(), made); C.round(); }
    NOW += 5 * MIN; sync(6);
    if (how === 'older') { asRel(C, null); NOW += 1000; sync(4); }
    const on = devs.filter(d => d.shows(how === 'page' ? uid : unit)).map(d => d.label), one = devs.every(d => d.canon() === A.canon());
    if (how === 'edited') ok(cw && on.length === 3 && devs.every(d => token(dataOf(d, uid, cw)) === t) && one, `[${how}] a copy deleted on the laptop after it lost its ledger and its own file, then typed in on the smartboard, which hadn't seen the deletion: back on all three, with that text (${on.join(', ') || 'deleted everywhere'})`);
    else ok(cw && !on.length && one, `[${how}] a copy${how === 'page' ? '’s page' : ''} deleted on the laptop after it lost its ledger and its own file stays deleted, though a file from before still has the copy (${on.join(', ') || 'deleted everywhere'})`);
  });
  block(() => {
    // A note typed in on two devices at once while one clears it. The laptop clears its text, then merges the
    // smartboard's first text, which shows there (a cleared note gives way to text). The smartboard's second text loses
    // to the laptop's and goes to a copy. Each version then includes a later change by the other's device, so by that
    // rule neither would be left: the note is cleared on both, and the smartboard's second text stays in its copy.
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, bb = bOf(B, uid), bik = ikOf(B, uid, wid);
    NOW += MIN; B.type(bb, bik); B.round();                     // the smartboard's first text, in its file
    NOW += 5000; B.type(bb, bik); const t2 = token(dataOf(B, uid, wid));   // its second, before its next round
    NOW += 5000; A.type(b, ik); A.round();                      // the laptop's, later, without the smartboard's file
    A.deliver(B); B.deliver(A);
    NOW += 5000; A.resetWin(b, ik); A.round();                  // the laptop clears the note: the smartboard's first text shows
    NOW += 1000; B.round();                                     // the smartboard: the laptop's text wins, its second goes to a copy
    sync(4);
    const on = d => winsOf(d, uid).map(w => token(dataOf(d, uid, w.wid)));
    ok(A.canon() === B.canon() && dataOf(A, uid, wid) == null && on(A).length === 2 && on(A).includes(t2) && !A.pending() && !B.pending(),
      `a note typed in on two devices at once, then cleared on one: cleared on both, the smartboard's newest text in its copy (${JSON.stringify(on(A))} / ${JSON.stringify(on(B))})`);
  });
  block(() => {
    // pages: rename on one, color on the other; both renamed: the later, summary names it; order
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    A.editPage(b, 'name'); const nm = A.boardOf(b).name; NOW += 1000; B.editPage(bOf(B, uid), 'look'); const lk = B.boardOf(bOf(B, uid)).background; sync(3);
    ok(A.boardOf(b).name === nm && B.boardOf(bOf(B, uid)).name === nm && same(A.boardOf(b).background, lk), 'renamed on one, recolored on the other: both apply');
    A.editPage(b, 'name'); NOW += 1000; B.editPage(bOf(B, uid), 'name'); const later = B.boardOf(bOf(B, uid)).name;
    B.round('send'); A.deliver(B);
    const p = A.round();
    ok(A.boardOf(b).name === later && p && p.summary.pages[uid] && p.summary.pages[uid].renamed && p.summary.pages[uid].renamed.name === later && p.summary.pages[uid].risky,
      'renamed on both: the later name, and the summary says so (a Board history version first)');
    sync(3);
    // order: different pages moved on both apply; two pages added at the end: both, one order
    for (let i = 0; i < 3; i++) A.addPage(); sync(3);
    const order = d => d.ids().map(x => d.boardOf(x).uid);
    ok(same(order(A), order(B)), 'the page order is the same on both');
    A.editPage(A.ids()[1], 'pos'); NOW += 1000; B.editPage(B.ids()[3], 'pos'); sync(3);
    ok(same(order(A), order(B)), 'pages moved on both: one order on both');
    A.addPage(); B.addPage(); sync(3);
    ok(same(order(A), order(B)) && A.ids().length === 6, `a page added on both: both pages, one order (${A.ids().length} pages)`);
    // settings.boards is rebuilt from pos, never the reverse
    const st = clone(A.settings); st.boards = st.boards.slice().reverse(); A.put('settings', 'settings', st); sync(3);
    ok(same(order(A), order(B)), 'a stale settings.boards is put right from pos, and reorders nothing elsewhere');
  });
  block(() => {
    // n and maxSeen; the blind-write rule; skipped parts
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    const before = A.link.sync.ctr;
    A.type(b, ik); const at = A.recs.get(`data:${b}:${ik}`).updatedAt; NOW += 30 * MIN; A.round();
    const v = A.link.mines.get(uid).w[wid].p.data.v;
    ok(v[1][A.dev] >= at && v[2] === at && v[1][A.dev] > before, 'a version’s counter and time are the record’s edit time, not the stamp’s');
    // a device a year ahead: maxSeen within a day
    const F = new Device('far', { skew: 365 * DAY }); F.folder = A.folder; F.view = new Map(A.folder.files); F.linkTo(A.folder);
    F.type(bOf(F, uid), ikOf(F, uid, wid)); F.round(); A.deliver(F); A.round();
    ok(A.link.sync.maxSeen <= A.now() + DAY, `a device a year ahead: maxSeen stays within a day of this clock (${((A.link.sync.maxSeen - A.now()) / DAY).toFixed(2)} days)`);
    // blind write, same old value (h == prevH): not an edit
    sync(3);
    B.type(bOf(B, uid), ikOf(B, uid, wid)); const tb = token(dataOf(B, uid, wid)); sync(2);
    const key = `data:${b}:${ikOf(A, uid, wid)}`;
    const old = A.stale.get(key);
    ok(old && A.recs.get(key).m, '(a merge wrote the content, and a stale tab still shows the old one)');
    A.put(key, 'data', old.value, { base: old.rev }); sync(3);
    ok(token(dataOf(A, uid, wid)) === tb && winsOf(A, uid).length === 1, 'a stale tab saving its old content after a merge isn’t an edit: the merged content is put back, no copy');
    // blind write with new content: a clash, both kept
    B.type(bOf(B, uid), ikOf(B, uid, wid)); const tb2 = token(dataOf(B, uid, wid)); sync(2);
    const old2 = A.stale.get(key);
    A.put(key, 'data', { text: 'stale-edit' }, { base: old2.rev }); LOG.typed.add('stale-edit'); sync(4);
    const toks = winsOf(A, uid).map(x => token(dataOf(A, uid, x.wid)));
    ok(toks.includes(tb2) && toks.includes('stale-edit'), 'a change from a stale tab after a merge: both kept (the merge’s and the tab’s)');
  });
  block(() => {
    // first rounds: no tombstones; join keeps the folder's values; take deletes nothing elsewhere
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    B.unlink(); A.round();
    const bb = bOf(B, uid); B.delWin(bb, ikOf(B, uid, wid)); B.addPage('Unlinked');
    NOW += DAY; B.view = new Map(folder.files); B.linkTo(folder); sync(3);
    ok(B.mode === null && winsOf(A, uid).some(x => x.wid === wid) && winsOf(B, uid).some(x => x.wid === wid), 'linked again (carry): a window deleted while unlinked comes back, nothing is deleted elsewhere');
    ok(A.ids().some(x => A.boardOf(x).name === 'Unlinked'), 'and a page added while unlinked reaches the other device');
    // join: a device with its own pages, one of them the same page (same import)
    const C = new Device('cart');
    const exp = clone(A.boardOf(b));
    const cb = C.nextB(); C.put(`board:${cb}`, 'board', Object.assign({}, exp, { id: cb, name: 'Old name', pos: 1 }));
    const ci = clone(A.winVal(b, ik)); C.put(`inst:${cb}:${ik}`, 'inst', ci); C.put(`data:${cb}:${ik}`, 'data', { text: 'old import' }); LOG.typed.add('old import');
    C.addPage('Mine'); C.patch({ set: { boards: C.ids() } });
    C.view = new Map(folder.files); C.folder = folder; C.linkTo(folder);
    ok(C.boardOf(bOf(C, uid)).name === A.boardOf(b).name, 'join: for a page both have, the folder’s values stay (its name)');
    const cwins = winsOf(C, uid), copy = cwins.find(x => x.copyOf);
    ok(copy && token(dataOf(C, uid, copy.wid)) === 'old import' && token(dataOf(C, uid, wid)) === token(dataOf(A, uid, wid)), 'join: this device’s different content becomes a labelled copy, made at once');
    const posC = C.ids().map(x => C.boardOf(x).name);
    ok(posC[posC.length - 1] === 'Mine', `join: this device’s own pages go after the folder’s (${posC.join(', ')})`);
    // take: a placeholder device
    const D = new Device('cart2'); D.view = new Map(folder.files); D.folder = folder; D.linkTo(folder);
    D.round();   // (the placeholder was the page shown: it goes once another page is shown)
    ok(D.mode === null && bOf(D, uid) && !D.ids().some(x => D.boardOf(x).name === 'My Board'), 'take: a device with only the placeholder shows the folder’s board, and the placeholder goes');
    const n0 = folder.files.size, D1 = new Device('cart3', { first: 'Page 1' }); D1.view = new Map(folder.files); D1.folder = folder; D1.linkTo(folder);
    D1.round();
    ok(D1.mode === null && bOf(D1, uid) && !D1.ids().some(x => D1.boardOf(x).name === 'Page 1') && folder.files.size === n0 + 1 && !/"Page 1"/.test(folder.files.get(D1.fileName())),
      'take: a new device with only “Page 1” shows the folder’s board, the placeholder goes, and its file doesn’t name it');
  });
  block(() => {
    // A window both devices deleted while unlinked, the smartboard first, in no other file: the smartboard's was removed
    // 60 days after it left. Linking again brings it back nowhere, since each device deleted it itself.
    const { A, B, b, ik, sync, folder } = pair(), was = global.__devs;
    global.__devs = [A, B];   // (which devices show it: see showing)
    try {
      const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, unit = `${uid} ${wid}`;
      B.unlink(); sync(1);
      NOW += 61 * DAY; A.deliver(B); A.round();
      ok(!folder.files.has(B.fileName()), '(the laptop removes the smartboard’s file, 61 days after it left)');
      A.unlink();
      NOW += MIN; B.delWin(bOf(B, uid), ikOf(B, uid, wid));
      ok(LOG.udels[0].elsewhere, '(the smartboard deletes the window while unlinked, and the laptop still shows it)');
      NOW += MIN; A.delWin(bOf(A, uid), ikOf(A, uid, wid));
      NOW += DAY; for (const d of [A, B]) { d.view = new Map(folder.files); d.linkTo(folder); }
      sync(3);
      ok(!A.shows(unit) && !B.shows(unit) && !unlinkedOf(A, folder).length, `a window each device deleted while unlinked, and no other file has: it stays deleted on both, and oracle 8 lets it go (${unlinkedOf(A, folder).join(', ') || 'none'})`);
    } finally { global.__devs = was; }
  });
  for (const lose of [false, true]) block(() => {
    // A window deleted on the laptop while linked, whose deletion no other device has had yet. Then the laptop unlinks,
    // loses its own file from the folder (lose), and deletes the page. Linking again (carry), a first round deletes
    // nothing, so the page comes back from the smartboard's file. The window the laptop deleted while linked stays
    // deleted: its tombstone is still in the laptop's ledger.
    const { A, B, b, sync, folder } = pair();
    const uid = A.boardOf(b).uid, ik2 = A.addWindow(b, W.TIMER), wid2 = A.winVal(b, ik2).wid;
    A.addPage('Other'); NOW += 1000; sync();
    ok(winsOf(B, uid).some(w => w.wid === wid2), '(the smartboard has the second window)');
    NOW += MIN; A.delWin(b, ik2); NOW += 1000; A.round();
    NOW += MIN; A.unlink();
    if (lose) A.loseFile();
    NOW += MIN; A.delPage(b); NOW += UNDO + 5000;
    NOW += MIN; A.view = new Map(folder.files); A.linkTo(folder);
    sync(4);
    const back = [A, B].map(d => winsOf(d, uid).some(w => w.wid === wid2) ? 'back' : 'gone');
    ok(A.linkedAs === 'carry' && bOf(A, uid) && bOf(B, uid) && back.every(x => x === 'gone') && A.canon() === B.canon(),
      `[${lose ? 'its own file lost' : 'its own file kept'}] a window deleted while linked, then its page deleted while unlinked: linked again, the page comes back, and the window stays deleted (${A.linkedAs}; page ${bOf(A, uid) ? 'back' : 'gone'} / ${bOf(B, uid) ? 'back' : 'gone'}; window ${back.join(' / ')})`);
  });
}

// The review's cases (CORE-1…6, CORR-2, CORR-6), one block each.
function review() {
  console.log('\nThe review’s cases');
  const ver = (by, vv, t) => [by, vv, t];
  block(() => {
    // CORE-1: the later device keeps typing after the other made the copy: no second copy of its own older text
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.type(b, ik); const a1 = token(dataOf(A, uid, wid)); NOW += 1000; A.round();
    const bb = bOf(B, uid), bik = ikOf(B, uid, wid);
    B.type(bb, bik); NOW += 1000; B.round();
    A.deliver(B); A.round();                       // A, a1's author, keeps a1 as a copy
    B.type(bb, bik); NOW += 1000; B.round();       // B keeps typing before A's file arrives
    B.deliver(A); B.round(); A.deliver(B); A.round();
    NOW += 3 * MIN; sync(4);
    const copies = winsOf(A, uid).filter(w => w.copyOf);
    ok(copies.length === 1 && token(dataOf(A, uid, copies[0].wid)) === a1 && !A.pending() && !B.pending() && A.canon() === B.canon(),
      `a clash, then the device whose text stayed keeps typing: one copy, of the other device’s text (${copies.map(c => token(dataOf(A, uid, c.wid))).join(', ')})`);
  });
  for (const mode of ['same', 'new']) block(() => {
    // CORE-2: a stale tab saves twice within the race guard: once over the merge, once over the round's put-back
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, key = `data:${b}:${ik}`;
    B.type(bOf(B, uid), ikOf(B, uid, wid)); const tb = token(dataOf(B, uid, wid)); NOW += 1000;
    B.round(); A.deliver(B); A.round();
    const pre = A.stale.get(key);
    const w1 = A.put(key, 'data', pre.value, { base: pre.rev, blind: true }); NOW += 1000;
    A.round();
    const v2 = mode === 'same' ? pre.value : { text: 'tab2-typing' };
    if (mode !== 'same') LOG.typed.add('tab2-typing');
    A.put(key, 'data', v2, { base: w1.rev, blind: true }); NOW += 1000;   // (Raced: based on its own first save)
    A.round(); sync(4);
    const shown = winsOf(A, uid).map(w => token(dataOf(A, uid, w.wid)));
    ok(shown.includes(tb) && (mode === 'same' || shown.includes('tab2-typing')) && A.canon() === B.canon(),
      `a stale tab saving ${mode === 'same' ? 'its old text' : 'new text'} twice, the second time over the round’s put-back: the other device’s text is kept (${shown.join(', ')})`);
  });
  block(() => {
    // CORE-3: a stale tab's change to the page lands after two merges wrote its record (a rename, then a move)
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid, key = `board:${b}`;
    A.addPage('Other'); sync(3);
    const before = clone(A.recs.get(key)), bb = bOf(B, uid);
    B.editPage(bb, 'name'); const newName = B.boardOf(bb).name; NOW += 1000; B.round(); A.deliver(B); A.round();
    const mv = clone(B.boardOf(bb)); mv.pos = (mv.pos || 0) + 50; B.put(`board:${bb}`, 'board', mv); B.patch({ order: B.orderNow() });   // (moved to the end)
    NOW += 1000; B.round(); A.deliver(B); A.round();
    ok(A.boardOf(b).pos === mv.pos && A.recs.get(key).rev > before.rev, '(two merges wrote the page’s record)');
    const v = clone(before.value); v.background = { color: '#123456', pattern: 'none' };
    A.put(key, 'board', v, { base: before.rev, blind: true }); NOW += 1000;
    A.round(); sync(4);
    ok(A.boardOf(b).name === newName && B.boardOf(bb).name === newName && A.boardOf(b).background.color === '#123456' && B.boardOf(bb).background.color === '#123456',
      `a stale tab’s color change after two merges wrote the page: the other device’s rename stays, and the color applies (${A.boardOf(b).name}, ${A.boardOf(b).background.color})`);
  });
  block(() => {
    // CORE-4: rescaling a page is never a move, however its places round
    const A = new Device('scale', { pages: false }); A.addPage('Big'); const b = A.ids()[0];
    A.folder = new Folder('Room 12'); A.view = new Map(); A.linkTo(A.folder);
    const r2 = v => Math.round(v * 100) / 100;
    for (let i = 0; i < 20; i++) { const k = A.addWindow(b, W.NOTES), iv = A.winVal(b, k); iv.rect = { x: r2(rnd() * 1800), y: r2(rnd() * 900), w: r2(200 + rnd() * 500), h: r2(150 + rnd() * 400) }; A.put(`inst:${b}:${k}`, 'inst', iv); }
    const setScale = s1 => { const v = clone(A.boardOf(b)), s0 = v.scale || 0.8; for (const r of A.insts(b)) { const iv = clone(r.value); iv.rect = H.scaleRect(iv.rect, s0 / s1); A.put(r.key, 'inst', iv, { rescale: true }); } v.scale = s1; v.layout = H.canvasFor(s1); A.put(`board:${b}`, 'board', v); };
    NOW += 1000; A.round();
    const versions = () => { const M = A.link.mines.get(A.boardOf(b).uid); return JSON.stringify(Object.values(M.w).map(w => w.p.rect.v)); };
    const v0 = versions(), scales = [0.5, 0.6, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
    let moved = 0;
    for (let i = 0; i < 40; i++) { setScale(scales[i % scales.length]); if (i % 3) setScale(scales[(i * 7) % scales.length]); NOW += 1000; A.round(); if (versions() !== v0) moved++; }
    ok(!moved, `a page rescaled 60 times, sometimes twice between rounds: no window gets a new place version (${moved} rounds did)`);
  });
  block(() => {
    // CORE-4: a window moved on one device while the other rescales its page: the move lands
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    const set = (d, k, f) => { const v = clone(d.recs.get(k).value); f(v); d.put(k, k.split(':')[0], v, { rescale: true }); };
    set(A, `board:${b}`, v => { v.scale = 0.67; v.layout = H.canvasFor(0.67); });
    set(A, `inst:${b}:${ik}`, v => { v.rect = { x: 246.9, y: 467.9, w: 330.19, h: 243.92 }; });
    NOW += 1000; sync(3);
    const bb = bOf(B, uid), bik = ikOf(B, uid, wid);
    B.put(`inst:${bb}:${bik}`, 'inst', Object.assign(B.winVal(bb, bik), { rect: { x: 600, y: 300, w: 330.19, h: 243.92 } })); NOW += 2000;
    set(A, `board:${b}`, v => { v.scale = 1.75; v.layout = H.canvasFor(1.75); });
    set(A, `inst:${b}:${ik}`, v => { v.rect = H.scaleRect(v.rect, 0.67 / 1.75); });
    NOW += 1000; sync(4);
    const ra = A.winVal(b, ik).rect, want = H.scaleRect({ x: 600, y: 300, w: 330.19, h: 243.92 }, 0.67 / 1.75);
    ok(Math.abs(ra.x - want.x) < 1 && Math.abs(ra.y - want.y) < 1, `a page rescaled on one device while the other moved a window on it: the move lands (${ra.x}, ${ra.y})`);
  });
  block(() => {
    // CORE-5: a version the plan makes (closing a second 21Sketch) never reuses a counter already published
    const { A, B, b } = pair();
    const uid = A.boardOf(b).uid;
    B.addWindow(bOf(B, uid), W.SKETCH); NOW += 1000; B.round();
    const k = A.addWindow(b, W.SKETCH), sk = A.winVal(b, k).wid; NOW += 1000; A.round();
    const fileOf = d => JSON.parse(d.folder.files.get(d.fileName()));
    const verOf = f => { for (const p of [f].concat((f.pages || []).filter(x => !x.main))) for (const i of p.instances || []) if (i.wid === sk) return { open: i.open, vv: JSON.stringify(i.v.open[1]) }; return null; };
    const before = verOf(fileOf(A));
    NOW += 1000; A.deliver(B); A.round();
    const after = verOf(fileOf(A));
    ok(before && after && before.open && !after.open && before.vv !== after.vv, `a window the plan closes gets a version of its own, not the stamp’s counter (${before && before.vv} → ${after && after.vv})`);
  });
  block(() => {
    // CORE-6: includes() never calls a file included when merging it would bring a deleted page back
    const uid = 'page00000001', wid = 'notes@100', a = 'aaaaaaaaaaaa';
    const L = Merge.ledger({ v: 1, dev: a, peers: {} }, [{ uid, b: 1, p: {}, w: {}, hist: { at: 0, local: false }, quiet: null, wgone: {},
      gone: { exists: ver(a, { [a]: 9 }, 9), cover: { name: { [a]: 1 }, look: { [a]: 1 }, size: { [a]: 1 }, pos: { [a]: 1 }, [`${wid}/exists`]: { [a]: 1 }, [`${wid}/rect`]: { [a]: 1 },
        [`${wid}/open`]: { [a]: 1 }, [`${wid}/data`]: { [a]: 2 }, [`${wid}/conf`]: { [a]: 1 }, [`${wid}/label`]: { [a]: 1 } }, seq: 5, seen: 0 } }]);
    const v1 = ver(a, { [a]: 1 }, 1);
    const file = (pending, exists) => ({ format: '21board', formatVersion: 1, kind: 'full',
      board: { name: 'P', background: { color: null, pattern: 'none' }, scale: 0.8, shape: '16:9', uid, pos: 1, v: { exists: v1, name: v1, look: v1, size: v1, pos: v1 } },
      instances: [{ widgetId: 'notes', instance: 1, wid, open: true, maximized: false, z: 1, rect: { x: 1, y: 1, w: 300, h: 200 }, createdAt: 100, data: { text: 'a2' },
        v: { exists: exists || v1, rect: v1, open: v1, data: ver(a, { [a]: 2 }, 2) }, pending: pending ? { data: [{ v: ver('cccccccccccc', { cccccccccccc: 3 }, 3), val: { text: 'only in this file' } }] } : undefined }],
      sync: { v: 1, dev: 'bbbbbbbbbbbb', folder: 'f', name: 'the board', seq: 7, write: 'w', at: 7, merged: {}, gone: { pages: [], windows: [] }, left: { at: 1 }, sum: '' } });
    const verdict = f => { const peer = Merge.decode(f, H).peer; return [Merge.shown(Merge.join(L, [peer], { dev: a, now: 10 })).pages.has(uid), Merge.includes(L, peer)]; };
    const [back1, inc1] = verdict(file(true)), [back2, inc2] = verdict(file(false, ver('cccccccccccc', { cccccccccccc: 1 }, 1))), [back3, inc3] = verdict(file(false));
    ok(back1 && !inc1 && back2 && !inc2 && !back3 && inc3, `a file with a pending version, or a window version, that the deletion didn’t cover isn’t “included”; one within it is (${[back1, inc1, back2, inc2, back3, inc3]})`);
  });
  block(() => {
    // CORR-6: a device that never synced joins with an old copy of a page and a window the folder deleted
    const { A, b, ik, sync, folder } = pair(1);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    const b2 = A.addPage('Week 0'), k2 = A.addWindow(b2, W.NOTES), uid2 = A.boardOf(b2).uid; sync();
    const C = new Device('cart');   // (it imported both pages before they were deleted)
    for (const [pb, pk] of [[b, ik], [b2, k2]]) {
      const cb = C.nextB(); C.put(`board:${cb}`, 'board', Object.assign(clone(A.boardOf(pb)), { id: cb }));
      C.put(`inst:${cb}:${pk}`, 'inst', clone(A.winVal(pb, pk))); C.put(`data:${cb}:${pk}`, 'data', clone(A.recs.get(`data:${pb}:${pk}`).value));
    }
    C.patch({ set: { boards: C.ids() } });
    A.delWin(b, ik); NOW += 1000; A.round();
    A.delPage(b2); NOW += UNDO + 5000; A.round(); A.round();
    C.view = new Map(folder.files); C.folder = folder; C.linkTo(folder); C.round();
    A.deliver(C); A.round(); NOW += 3 * MIN; C.deliver(A); C.round(); A.deliver(C); A.round();
    ok(!winsOf(A, uid).some(w => w.wid === wid) && !bOf(A, uid2) && !winsOf(C, uid).some(w => w.wid === wid) && !bOf(C, uid2),
      'a device joining with an old copy of a window and a page the folder deleted: both stay deleted, there and everywhere');
    // (the same, with that page shown on the joining device, and its windows given new ids by the import)
    const D = new Device('desk');
    const db2 = D.nextB(); D.put(`board:${db2}`, 'board', Object.assign(clone(A.recs.get(`board:${b}`) ? { name: 'x' } : {}), { id: db2, name: 'Week 0', background: { color: null, pattern: 'none' }, scale: 0.8, shape: '16:9', uid: uid2, pos: 9 }));
    const dk = 'notes:1'; D.put(`inst:${db2}:${dk}`, 'inst', { widgetId: 'notes', n: 1, open: true, rect: { x: 5, y: 5, w: 300, h: 200 }, z: 1, createdAt: 77, wid: 'notes@77' }); D.put(`data:${db2}:${dk}`, 'data', { text: 'old week 0' }); LOG.typed.add('old week 0'); LOG.gone.add('old week 0');
    D.patch({ set: { boards: D.ids(), activeBoard: db2 } });
    D.view = new Map(folder.files); D.folder = folder; D.linkTo(folder);
    for (let i = 0; i < 3; i++) { D.round(); A.deliver(D); A.round(); C.deliver(D); C.round(); D.deliver(A); D.deliver(C); NOW += MIN; }
    ok(!bOf(A, uid2) && !bOf(C, uid2) && !bOf(D, uid2), `and with that page shown on the joining device, its windows imported under new ids: still deleted everywhere (${[A, C, D].map(d => !!bOf(d, uid2))})`);
  });
  block(() => {
    // CORR-2: Change… to a folder with a board: the second round stamps, and this device's old page goes there only
    const { A, B, b, sync, folder } = pair();
    const other = new Folder('Room 14'), D = new Device('desk', { pages: false });
    D.addPage('Room 14 page'); const db = D.ids()[0]; D.addWindow(db, W.NOTES); D.patch({ set: { activeBoard: db } });
    D.folder = other; D.view = new Map(); D.linkTo(other); D.round();
    D.view = new Map(folder.files); D.linkTo(folder);   // (take: its page was shown; the round goes to another page first)
    const ub = A.boardOf(b).uid, mb = bOf(D, ub);
    const nk = D.addWindow(mb, W.NOTES), nt = token(dataOf(D, ub, D.winVal(mb, nk).wid));
    const gone = winsOf(D, ub).find(w => w.wid !== D.winVal(mb, nk).wid); D.delWin(mb, `${gone.widgetId}:${gone.n}`);
    NOW += 1000; D.round(); A.deliver(D); B.deliver(D); sync(3);
    ok(token(dataOf(A, ub, D.winVal(mb, nk).wid)) === nt && !winsOf(A, ub).some(w => w.wid === gone.wid) && !A.ids().some(x => A.boardOf(x).name === 'Room 14 page'),
      'Change… to a folder with a board, then a window opened and one deleted right away: both reach the other devices, and the old page doesn’t');
    ok(!D.ids().some(x => D.boardOf(x).name === 'Room 14 page'), 'and the old page is gone here (it is still in the other folder)');
  });
  block(() => {
    // FIN-2: a round that brings only a copy made on the other device names that device (Board history's "Before
    // changes from …", the quiet note of a page not shown)
    const { A, B, b, ik } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.type(b, ik); NOW += 1000; A.round();
    B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; B.round();
    A.deliver(B); A.round();                     // the laptop's text lost: the laptop, its author, makes the copy
    NOW += 1000; B.deliver(A); const p = B.round();
    const P = p && p.summary.pages[uid];
    ok(P && P.clashes.some(c => c.arrived) && winsOf(B, uid).some(w => w.copyOf), 'the copy made on the laptop arrives on the smartboard');
    ok(P && P.from.includes(A.dev) && p.summary.from.includes(A.dev), `and the round names the laptop as where it came from (${P && JSON.stringify(P.from)}; ${JSON.stringify(p && p.summary.from)})`);
  });
  block(() => {
    // FIN-3: a page deleted here comes back. Brought back on the other device (its Undo, Bring back): 'returned'; by an
    // edit made there before the deletion arrived: 'edit'.
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.addPage('Other'); sync();
    const bB = () => +Array.from(B.recs.keys()).find(k => k.startsWith('board:') && B.recs.get(k).value.uid === uid).split(':')[1];
    for (const purged of [false, true]) {
      // (a deletion goes out once its Undo is over here; the page's records go 3 s later)
      A.delPage(bOf(A, uid)); NOW += UNDO + 500; A.round(); B.deliver(A); B.round(); B.round();
      ok(!bOf(B, uid) && B.undoDel(bB()), 'deleted on the laptop, then its Undo on the smartboard');
      NOW += 500; B.round(); A.deliver(B);
      if (purged) NOW += 5000;                   // (the page's records are gone on the laptop by then)
      const p = A.round(), P = p && p.summary.pages[uid];
      ok(bOf(A, uid) && P && P.back === 'returned', `the laptop gets it back, as brought back on the smartboard${purged ? ' (gone here already)' : ' (its Undo still offered here)'} (${P && P.back})`);
      sync();
    }
    A.delPage(bOf(A, uid)); NOW += UNDO + 5000; A.round();
    B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; B.round(); A.deliver(B);
    const p = A.round(), P = p && p.summary.pages[uid];
    ok(bOf(A, uid) && P && P.back === 'edit', `deleted on the laptop and edited on the smartboard before the deletion arrived: back, as an edit (${P && P.back})`);
  });
  // (found by the runs where several devices set up one folder at once; 2026.11.16-3 had them too)
  for (const what of ['name', 'text', 'place', 'name, after two merges']) block(() => {
    // the smartboard goes to an empty folder with its board (the same page and window) and works there, then uses
    // Change… to come back (a take). Just after the take writes a record, a tab that hadn't seen it (or a widget saving
    // within LINK_RACE_MS) saves what it showed in the other folder: an old value, not a change, so the folder's stays
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, part = what.split(',')[0];
    const keyOf = d => { const bb = bOf(d, uid), k = ikOf(d, uid, wid); return part === 'name' ? `board:${bb}` : `${part === 'text' ? 'data' : 'inst'}:${bb}:${k}`; };
    const edit = (d, val) => {
      const key = keyOf(d), r = d.recs.get(key), v = clone(r.value);
      if (part === 'name') v.name = val; else if (part === 'text') v.text = val; else v.rect = Object.assign({}, v.rect, { x: val });
      d.put(key, r.type, v);
    };
    const shown = d => { const v = d.recs.get(keyOf(d)).value; return part === 'name' ? v.name : part === 'text' ? v.text : v.rect.x; };
    const want = part === 'place' ? 12 : `Room 12 ${part}`, other = new Folder('Room 14');
    B.farewell(); B.linkTo(other); NOW += MIN; edit(B, part === 'place' ? 14 : `Room 14 ${part}`); B.round();
    NOW += MIN; edit(A, want); A.round();
    NOW += DAY; B.farewell(); B.view = new Map(folder.files);
    const key = keyOf(B), old = clone(B.recs.get(key));
    B.linkTo(folder);
    ok(shown(B) === want, `(the take shows the folder's ${part} on the smartboard: ${shown(B)})`);
    let last = want;
    if (what !== part) { NOW += 1000; edit(A, last = `${want}, again`); A.round(); B.deliver(A); B.round(); }   // (a second merge writes it before the save lands)
    NOW += 1000; B.put(key, old.type, old.value, { base: old.rev, blind: true });   // (based on the revision before the take's write)
    sync();
    ok([A, B].every(d => shown(d) === last && winsOf(d, uid).length === 1), `a ${part} saved by a tab that showed the other folder, just after Change… back${what !== part ? ' and a second merge' : ''}, is put back: ${last} on both, and no copy (${[A, B].map(d => `${shown(d)}, ${winsOf(d, uid).length} window${winsOf(d, uid).length === 1 ? '' : 's'}`).join(' / ')})`);
  });
  block(() => {
    // a page deleted on the laptop comes back with the smartboard's text (typed at the same time as the laptop's),
    // and the laptop then deletes a window on it. Its own earlier text, still in the home computer's file, doesn't bring
    // the window back: the laptop had seen it.
    const { A, B, C, b, ik, sync } = pair(3);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.addPage('Other'); sync();
    B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; B.round();
    A.type(b, ik); const ta = token(dataOf(A, uid, wid)); NOW += 1000; A.round();   // (the later: the laptop's text shows)
    A.deliver(B); A.round(); C.deliver(A); C.round();     // the home computer has the laptop's text; the smartboard doesn't yet
    A.delPage(bOf(A, uid)); NOW += UNDO + 500; A.round(); NOW += 5000; A.round();
    ok(bOf(A, uid) && token(dataOf(A, uid, wid)) !== ta, `(the page comes back on the laptop, the smartboard's text not seen there yet: ${token(dataOf(A, uid, wid))})`);
    const bb = bOf(A, uid); A.delWin(bb, ikOf(A, uid, wid)); NOW += 1000; A.round();
    A.deliver(C); A.round(); sync(4);
    ok([A, B, C].every(d => !winsOf(d, uid).some(w => w.wid === wid)), `then the laptop deletes the window: it stays deleted on all three, though the home computer’s file still had the laptop’s own earlier ${ta} (${[A, B, C].map(d => winsOf(d, uid).some(w => w.wid === wid) ? 'back' : 'gone').join(', ')})`);
  });
  for (const how of ['closed', 'race', 'window']) block(() => {
    // A page deleted on the smartboard, which showed the laptop's text in a note and then the home computer's, typed
    // later without having seen the laptop's. Home's text won, and the laptop's waited there for the laptop to keep it
    // as a copy. closed: the laptop opens after the deletion and merges home's text and the deletion at once. race: the
    // laptop gets home's text first and keeps its own as a copy before the deletion reaches it. window: as closed, with
    // the note deleted instead of its page. The smartboard had seen both texts, so it stays deleted on all three.
    const { A, B, C, b, ik, sync } = pair(3);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.addPage('Other'); sync();
    A.type(b, ik); const ta = token(dataOf(A, uid, wid)); NOW += 1000; A.round();
    B.deliver(A); B.round();                                   // the smartboard shows the laptop's text
    NOW += 1000; C.type(bOf(C, uid), ikOf(C, uid, wid)); const tc = token(dataOf(C, uid, wid)); C.round();   // home hasn't had it: a clash, home's the later
    NOW += 1000; B.deliver(C); B.round();                      // the smartboard: home's text, the laptop's waiting for its copy
    if (how === 'window') B.delWin(bOf(B, uid), ikOf(B, uid, wid)); else B.delPage(bOf(B, uid));
    if (how === 'race') { A.deliver(C); A.round(); }           // the laptop keeps its own text as a copy
    NOW += UNDO + 5000; B.round(); C.deliver(B); C.round();
    A.deliver(B); A.deliver(C); A.round(); B.deliver(A); B.round(); sync(4);
    const on = [A, B, C].filter(d => how === 'window' ? winsOf(d, uid).length : bOf(d, uid)).map(d => d.label);
    ok(!on.length, `[${how}] a ${how === 'window' ? 'note' : 'page'} deleted on the smartboard, which had shown the laptop's ${ta} and then home's ${tc}, stays deleted (${on.length ? 'back on ' + on.join(', ') : 'deleted everywhere'})`);
  });
  block(() => {
    // Change… back to the first folder (a take) while showing a page deleted there, with a window deleted there
    // before it. An edit made here to the page brings it back, but not that window.
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, w1 = A.winVal(b, ik).wid, ik2 = A.addWindow(b, W.NOTES), w2 = A.winVal(b, ik2).wid;
    A.addPage('Other'); A.patch({ set: { activeBoard: b } }); NOW += 1000; sync();
    const other = new Folder('Room 14');
    A.farewell(); A.linkTo(other); NOW += 60000;
    const bb = bOf(B, uid); B.delWin(bb, ikOf(B, uid, w2)); NOW += 1000; B.round();
    B.delPage(bb); NOW += UNDO + 500; B.round(); NOW += 5000; B.round();
    A.farewell(); A.view = new Map(folder.files); A.linkTo(folder);
    ok(bOf(A, uid) && A.lastSum && A.lastSum.leave === uid, `(the take keeps the page shown on the laptop, deleted in the folder: ${A.lastSum && A.lastSum.leave === uid})`);
    A.addWindow(bOf(A, uid), W.NOTES); NOW += 1000; A.round(); sync(4);
    ok([A, B].every(d => bOf(d, uid) && winsOf(d, uid).some(w => w.wid === w1) && !winsOf(d, uid).some(w => w.wid === w2)),
      `a window added to it there brings the page back on both, with its other window, but not the one deleted in the folder (${[A, B].map(d => winsOf(d, uid).map(w => w.wid === w2 ? 'w2' : w.wid === w1 ? 'w1' : 'new').join('+')).join(' / ')})`);
  });
  block(() => {
    // a page deleted, then Change… to another folder before its Undo is over: the folder left still hears of it
    // (Link.farewell's round stamps it, as readLocal(leaving) does here)
    const { A, B, b, sync, folder } = pair();
    const uid = A.boardOf(b).uid;
    A.addPage('Other'); sync();
    A.delPage(b); NOW += 3000;
    A.farewell(); A.linkTo(new Folder('Room 14')); NOW += UNDO + 5000;
    B.deliver(A); B.round(); sync();
    ok(!bOf(B, uid), `the smartboard deletes it too (${bOf(B, uid) ? 'still there' : 'deleted'})`);
    A.farewell(); A.view = new Map(folder.files); A.linkTo(folder); sync();
    ok(!bOf(A, uid) && !bOf(B, uid), `and it doesn’t come back when the laptop switches back (${[A, B].map(d => (bOf(d, uid) ? 'back' : 'gone')).join(', ')})`);
  });
  block(() => {
    // the same with Unlink. Its Undo, tapped after Unlink, brings it back here, and linking the folder again brings it
    // back on the other devices too, as brought back on this one
    const { A, B, b, sync, folder } = pair();
    const uid = A.boardOf(b).uid;
    A.addPage('Other'); sync();
    A.delPage(b); NOW += 3000;
    A.unlink(); B.deliver(A); B.round(); B.round();   // (the page shown there is left first)
    ok(!bOf(B, uid), `the smartboard deletes it too (${bOf(B, uid) ? 'still there' : 'deleted'})`);
    ok(A.undoDel(b) && bOf(A, uid), '(its Undo, after Unlink, brings it back on the laptop)');
    NOW += UNDO + 5000; B.round();
    A.view = new Map(folder.files); A.linkTo(folder); B.deliver(A);
    const p = B.round(), P = p && p.summary.pages[uid];
    sync();
    ok(bOf(A, uid) && bOf(B, uid) && P && P.back === 'returned', `linked again, it is back on the smartboard, as brought back on the laptop (${P && P.back}; ${[A, B].map(d => (bOf(d, uid) ? 'there' : 'gone')).join(', ')})`);
  });
  for (const how of ['take', 'carry']) for (const via of ['Board history', 'Undo']) block(() => {
    // a window's text emptied on the smartboard (Reset) reaches the laptop, by a take after Change… back or by an
    // ordinary merge; the laptop puts the text back: Board history's Put back two minutes later (Writer.put, based on
    // the revision the merge deleted, Raced.gone), or the merge toast's Undo 3 s later (MergeUI.undo: based on Known, 1).
    // A change made after seeing the deletion, not a stale tab's save: it stays
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.type(b, ik); const t1 = token(dataOf(A, uid, wid)); NOW += 1000; sync();
    if (how === 'take') { A.farewell(); A.linkTo(new Folder('Room 14')); NOW += 60000; }
    B.resetWin(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; B.round();
    if (how === 'take') { NOW += 60000; A.farewell(); A.view = new Map(folder.files); A.linkTo(folder); } else { A.deliver(B); A.round(); }
    const key = `data:${bOf(A, uid)}:${ikOf(A, uid, wid)}`;
    ok(!A.recs.has(key), `[${how}, ${via}] (the laptop's window is empty now: ${JSON.stringify(dataOf(A, uid, wid))})`);
    if (via === 'Undo') { NOW += 3000; A.put(key, 'data', { text: t1 }, { base: 1, u: true }); } else { NOW += 120000; A.put(key, 'data', { text: t1 }); }
    NOW += 1000; A.round(); sync(4);
    ok([A, B].every(d => token(dataOf(d, uid, wid)) === t1), `[${how}] the text put back with ${via} after a merge emptied the window stays, on both (${[A, B].map(d => JSON.stringify(token(dataOf(d, uid, wid)))).join(' / ')})`);
  });
  for (const how of ['Change… back', 'no Change…']) block(() => {
    // the smartboard deletes a window on a page, then the page. The laptop (in another folder, or asleep) gets both in
    // one round, which deletes the page there; its Undo, tapped within 20 s, brings the page back on both, but not the
    // window the smartboard had deleted first (keepW, noted when the round deletes the page)
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, w1 = A.winVal(b, ik).wid, ik2 = A.addWindow(b, W.NOTES), w2 = A.winVal(b, ik2).wid;
    const bo = A.addPage('Other'); A.patch({ set: { activeBoard: how === 'no Change…' ? bo : b } }); NOW += 1000; sync();
    if (how === 'Change… back') { A.farewell(); A.linkTo(new Folder('Room 14')); NOW += 60000; }
    const bb = bOf(B, uid); B.delWin(bb, ikOf(B, uid, w2)); NOW += 1000; B.round();
    B.delPage(bb); NOW += UNDO + 500; B.round(); NOW += 5000; B.round();
    const bA = bOf(A, uid);
    if (how === 'Change… back') { A.farewell(); A.view = new Map(folder.files); A.linkTo(folder); NOW += 1000; } else A.deliver(B);   // (the take keeps the page shown, and Link leaves it at once)
    const p = A.round(), P = p && p.summary.pages[uid];
    ok(P && P.deleted && !bOf(A, uid), `[${how}] (the laptop's round deletes the page there: ${JSON.stringify(P && { deleted: P.deleted, from: P.from })})`);
    NOW += 3000;
    ok(A.undoDel(bA) && bOf(A, uid) && winsOf(A, uid).some(w => w.wid === w2), `[${how}] (its Undo brings it back on the laptop, with both windows as it had them)`);
    NOW += 1000; A.round(); sync(4);
    ok([A, B].every(d => bOf(d, uid) && winsOf(d, uid).some(w => w.wid === w1) && !winsOf(d, uid).some(w => w.wid === w2)),
      `[${how}] the page’s Undo brings it back on both with its other window, but not the window the smartboard deleted first (${[A, B].map(d => winsOf(d, uid).map(w => w.wid === w2 ? 'w2' : w.wid === w1 ? 'w1' : 'new').join('+') || 'no page').join(' / ')})`);
  });
  block(() => {
    // as keepW's case above, but the page is the laptop's only one after the take, so it stays shown, and is edited
    // only after 31 days: Merge.gc, which keeps the page's tombstone (keep), keeps its windows' kept by keepW too
    const { A, B, b, ik, sync, folder } = pair();
    const uid = A.boardOf(b).uid, w1 = A.winVal(b, ik).wid, ik2 = A.addWindow(b, W.NOTES), w2 = A.winVal(b, ik2).wid;
    NOW += 1000; sync();
    A.farewell(); A.linkTo(new Folder('Room 14')); NOW += 60000;
    const bb = bOf(B, uid); B.delWin(bb, ikOf(B, uid, w2)); NOW += 1000; B.round();
    B.delPage(bb); NOW += UNDO + 500; B.round(); NOW += 5000; B.round();
    A.leave = function () {};   // (Link: no other page to show)
    A.farewell(); A.view = new Map(folder.files); A.linkTo(folder);
    ok(bOf(A, uid) && A.ids().length === 1, `(the take keeps the laptop's only page shown: ${A.ids().map(x => A.boardOf(x).name).join(', ')})`);
    for (let d = 0; d < 31; d += 5) { NOW += 5 * DAY; sync(1); }
    A.addWindow(bOf(A, uid), W.NOTES); NOW += 1000; A.round(); sync(4);
    ok([A, B].every(d => bOf(d, uid) && winsOf(d, uid).some(w => w.wid === w1) && !winsOf(d, uid).some(w => w.wid === w2)),
      `a window added to it 31 days later brings the page back on both, but not the window deleted in the folder (${[A, B].map(d => winsOf(d, uid).map(w => w.wid === w2 ? 'w2' : w.wid === w1 ? 'w1' : 'new').join('+') || 'no page').join(' / ')})`);
  });
  // A page rescaled on the laptop reaches the home, and a tab there that still shows the page as it was saves it at its
  // old scale. The home's next round puts the new scale back, and no window on the page was moved there: every window
  // stays where it was, and a move made on the smartboard meanwhile lands everywhere, though the home types in that
  // window (or picks its language) before it merges the move. send: the home's round after the save only sends; lang:
  // the same, the home picking Español; full: a full round; still: a full round, and nobody moves the window; older:
  // send, with the home on 2026.11.27-1 until after that round.
  const rescale = (d, k, f) => { const v = clone(d.recs.get(k).value); f(v); d.put(k, k.split(':')[0], v, { rescale: true }); };
  const near = (r, w) => Math.abs(r.x - w.x) < 1 && Math.abs(r.y - w.y) < 1 && Math.abs(r.w - w.w) < 1;
  for (const how of ['send', 'lang', 'full', 'still', 'older']) block(() => {
    const { A, B, C, devs, b, ik, sync } = pair(3);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, at = d => [bOf(d, uid), ikOf(d, uid, wid)];
    if (how === 'older') asRel(C, Merge27, '27');
    NOW += 1000; rescale(A, `board:${b}`, v => { v.scale = 1.25; v.layout = H.canvasFor(1.25); });
    rescale(A, `inst:${b}:${ik}`, v => { v.rect = H.scaleRect(v.rect, 0.8 / 1.25); });
    NOW += 1000; A.round();
    const kC = `board:${at(C)[0]}`, before = clone(C.recs.get(kC));
    NOW += 1000; C.deliver(A); C.round();
    NOW += 1000; C.put(kC, 'board', before.value, { base: before.rev, blind: true });   // (the stale tab: the page at 0.8)
    NOW += 1000; C.round(how === 'full' || how === 'still' ? 'full' : 'send');
    if (how === 'older') asRel(C, null);
    NOW += 1000; B.deliver(A); B.round();
    if (how !== 'still') { NOW += 1000; B.moveWin(...at(B)); }
    const want = clone(B.winVal(...at(B)).rect); NOW += 1000; B.round();
    NOW += 1000; if (how === 'lang') C.setLang(...at(C), 'es'); else C.type(...at(C));
    NOW += 1000; sync(4);
    const got = devs.map(d => d.winVal(...at(d)).rect);
    ok(got.every(r => near(r, want)) && devs.every(d => d.canon() === A.canon()), `[${how}] a page saved at its old scale by a tab on the home that hadn't seen the new one: the window ${how === 'still' ? 'stays where it was' : 'goes where the smartboard moved it'}, on all three (${got.map(r => `${r.x},${r.y},${r.w}`).join(' / ')}; want ${want.x},${want.y},${want.w})`);
  });
  // The same stale tab writes more than the page. move: it also moves the window, in its old coordinates, which stays
  // where that tab showed it, converted to the scale put back. both: it also writes the window's old place back. rename:
  // it renames the page, the window untouched. otherwin: the page has a second window, which the tab never wrote.
  for (const how of ['move-full', 'move-send', 'both-full', 'rename-full', 'otherwin-full']) block(() => {
    const { A, B, C, devs, b, ik, sync } = pair(3);
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, at = d => [bOf(d, uid), ikOf(d, uid, wid)];
    const [kind, rk] = how.split('-');
    let wid2 = null;
    if (kind === 'otherwin') { const ik2 = A.addWindow(b, W.NOTES); wid2 = A.winVal(b, ik2).wid; NOW += 1000; sync(2); }
    NOW += 1000; rescale(A, `board:${b}`, v => { v.scale = 1.25; v.layout = H.canvasFor(1.25); });
    for (const r of A.insts(b)) rescale(A, r.key, v => { v.rect = H.scaleRect(v.rect, 0.8 / 1.25); });
    NOW += 1000; A.round();
    const [cb, cik] = at(C), kC = `board:${cb}`, kW = `inst:${cb}:${cik}`, before = clone(C.recs.get(kC)), beforeW = clone(C.recs.get(kW));
    NOW += 1000; C.deliver(A); C.round();
    let want;
    NOW += 1000;
    if (kind === 'rename') { const v = clone(before.value); v.name = 'Stale name'; C.put(kC, 'board', v, { base: before.rev, was: before.value }); }
    else C.put(kC, 'board', before.value, { base: before.rev, blind: true });
    if (kind === 'move') {
      const v = clone(beforeW.value); v.rect = { x: 100, y: 120, w: 300, h: 250 };
      C.put(kW, 'inst', v, { base: beforeW.rev, was: beforeW.value });
      want = H.scaleRect(v.rect, 0.8 / 1.25);   // (the place it showed at 0.8, on the page at 1.25)
    } else if (kind === 'both') C.put(kW, 'inst', beforeW.value, { base: beforeW.rev, blind: true });
    NOW += 1000; C.round(rk);
    if (!want) want = clone(A.winVal(b, ik).rect);
    const want2 = wid2 && clone(A.winVal(b, ikOf(A, uid, wid2)).rect);
    NOW += 1000; sync(4);
    const got = devs.map(d => d.winVal(...at(d)).rect), got2 = wid2 ? devs.map(d => d.winVal(bOf(d, uid), ikOf(d, uid, wid2)).rect) : [];
    const scales = devs.map(d => d.boardOf(bOf(d, uid)).scale), names = devs.map(d => d.boardOf(bOf(d, uid)).name);
    ok(got.every(r => near(r, want)) && got2.every(r => near(r, want2)) && scales.every(s => s === 1.25) && devs.every(d => d.canon() === A.canon()) && (kind !== 'rename' || names.every(n => n === 'Stale name')),
      `[${how}] a page saved at its old scale by a stale tab that also ${{ move: 'moved its window', both: 'wrote its window’s old place', rename: 'renamed it', otherwin: 'left its second window alone' }[kind]}: the new scale on all three, and each window where it should be (${scales.join('/')}; ${got.map(r => `${r.x},${r.y},${r.w}`).join(' / ')}; want ${want.x},${want.y},${want.w}${wid2 ? `; second ${got2.map(r => `${r.x},${r.y},${r.w}`).join(' / ')}; want ${want2.x},${want2.y},${want2.w}` : ''})`);
  });
  block(() => {
    // An edit on the smartboard, then its page deleted there before a round: the round that runs while the page's Undo
    // is offered sends no version for the edit, since none was stamped. The page stays deleted everywhere, and the
    // folder goes quiet.
    const { A, B, C, b, ik, devs, sync } = pair(3), was = global.__devs;
    global.__devs = devs;
    try {
      const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, at = d => [bOf(d, uid), ikOf(d, uid, wid)];
      const instIn = (o, w) => instsOf(o).find(i => i.wid === w) || null;
      C.type(...at(C)); NOW += 1000; sync();
      const home = C.shownValue(`data:${at(C).join(':')}`), V = instIn(fileOf(C), wid).v.data;
      NOW += 1000; B.type(...at(B)); const board = B.shownValue(`data:${at(B).join(':')}`);
      NOW += 2000; B.delPage(at(B)[0]);
      NOW += 3000; B.round();
      const f = instIn(fileOf(B), wid);
      ok(!(f && f.v.data && same(f.v.data, V) && f.data && f.data.text === board),
        `the smartboard's file never puts its own unsent text under the home's version (${f ? JSON.stringify([f.data && f.data.text, f.v.data && f.v.data[0]]) : 'no window'})`);
      A.deliver(B); A.round();
      NOW += UNDO + 5000; sync(6);
      const shows = devs.filter(d => d.shows(uid)).map(d => `${d.label}: ${winsOf(d, uid).map(w => `${(dataOf(d, uid, w.wid) || {}).text}${w.copyOf ? ' (copy)' : ''}`).join(' + ')}`);
      ok(!shows.length && A.canon() === B.canon() && B.canon() === C.canon(), `the page the smartboard deleted just after an edit stays deleted on every device (${shows.join('; ') || 'gone everywhere'}; home ${home}, smartboard ${board})`);
      const w0 = LOG.writes; sync(2);
      ok(LOG.writes === w0, `and two more rounds each write nothing (${LOG.writes - w0} writes)`);
    } finally { global.__devs = was; }
  });
  for (const what of ['type', 'rename', 'move']) block(() => {
    // the same, then the page's Undo: the edit is stamped as new and reaches every device, with no copy
    const { A, B, C, b, ik, devs, sync } = pair(3), was = global.__devs;
    global.__devs = devs;
    try {
      const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid, at = d => [bOf(d, uid), ikOf(d, uid, wid)];
      C.type(...at(C)); NOW += 1000; sync();
      NOW += 1000; const bB = at(B)[0];
      if (what === 'type') B.type(...at(B)); else if (what === 'rename') B.editPage(bB, 'name'); else B.moveWin(...at(B));
      const want = what === 'type' ? B.shownValue(`data:${at(B).join(':')}`) : what === 'rename' ? B.boardOf(bB).name : JSON.stringify(B.winVal(...at(B)).rect);
      NOW += 2000; B.delPage(bB);
      NOW += 3000; B.round(); A.deliver(B); A.round();
      NOW += 3000; const undone = B.undoDel(bB);
      NOW += 1000; sync(4);
      const got = d => what === 'type' ? (dataOf(d, uid, wid) || {}).text : what === 'rename' ? d.boardOf(bOf(d, uid)).name : JSON.stringify(d.winVal(...at(d)).rect);
      const copies = devs.reduce((a, d) => a + winsOf(d, uid).filter(w => w.copyOf).length, 0);
      const w0 = LOG.writes; sync(2);
      ok(undone && devs.every(d => d.shows(uid) && got(d) === want) && !copies && LOG.writes === w0 && A.canon() === C.canon(), `[${what}] an edit, its page deleted before a round, then Undo: the smartboard's edit on every device, no copy, and quiet (${devs.map(got).join(' / ')}; want ${want}; ${copies} copies; ${LOG.writes - w0} writes)`);
    } finally { global.__devs = was; }
  });
  block(() => {
    // The page the laptop shows, deleted on the smartboard just before Drive catches up. The laptop shows another page
    // and deletes it at once, as Link does, and two more exchanges write nothing. (Home shows another page, or its own
    // round would keep the exchanges going.)
    const { A, B, C, devs, folder, b, sync } = pair(3);
    const uid = A.boardOf(b).uid, rid = A.boardOf(A.addPage('Reading')).uid; sync();
    A.patch({ set: { activeBoard: bOf(A, uid) } }); C.patch({ set: { activeBoard: bOf(C, rid) } });
    NOW += MIN; B.delPage(bOf(B, uid)); NOW += UNDO + 5000;
    const ex = () => exchangeAll(devs, folder, d => d.round('full'));
    for (let k = 0; k < 12 && (ex() > 0 || k < 1); k++);
    const w0 = LOG.writes; ex(); ex();
    const shown = devs.filter(d => d.shows(uid)).map(d => d.label);
    ok(LOG.writes === w0 && !shown.length && A.canon() === B.canon() && B.canon() === C.canon(),
      `the page the laptop shows, deleted on the smartboard as Drive catches up: gone everywhere, and two more exchanges write nothing (${LOG.writes - w0} writes; shown on ${shown.join(', ') || 'none'})`);
  });
}

// Theme, accent color and text style: the board's, on every device linked to the folder (Tyler's decision 5: synced
// like everything else; the text style from 2026.11.17-2), the later change winning as for a page's name. One block each.
function styles() {
  console.log('\nTheme, accent color and text style (§4.6)');
  const fileOf = d => JSON.parse(d.folder.files.get(d.fileName()));
  const resum = o => { o.sync.sum = ''; o.sync.sum = crypto.createHash('sha256').update(Merge.sumText(o)).digest('hex').slice(0, 32); return JSON.stringify(o); };
  block(() => {
    const { A, B, sync } = pair();
    ok(A.styleNow() === 'system blue' && B.styleNow() === 'system blue', '(both start with Auto and Blue)');
    A.setStyle({ theme: 'dark', accent: 'green' }); NOW += 2000; A.round(); B.deliver(A);
    const plan = B.round();
    ok(B.styleNow() === 'dark green', `the theme and accent changed on the laptop: the smartboard takes them at its next round (${B.styleNow()})`);
    ok(plan && same(plan.summary.style, [{ by: A.dev, theme: 'dark', accent: 'green' }]), `and its summary says which device changed what (${plan && JSON.stringify(plan.summary.style)})`);
    sync();
    ok(A.styleNow() === 'dark green' && B.styleNow() === 'dark green' && A.canon() === B.canon(), 'both show them, and nothing changes back');
    const quiet = B.round();
    ok(quiet && same(quiet.summary.style, []), 'a round with nothing new says nothing about them');
    B.setStyle({ theme: 'system' }); NOW += 2000; sync();
    ok(A.styleNow() === 'system green' && B.styleNow() === 'system green', `then Auto chosen on the smartboard reaches the laptop, and the accent stays (${A.styleNow()})`);
    const f = fileOf(A);
    ok(f.theme === 'system' && f.accent === 'green' && f.sync.style && f.sync.style.theme[0] === B.dev && f.sync.style.accent[0] === A.dev,
      `a device file has them as any export does, and their versions in sync.style (${JSON.stringify(f.sync.style)})`);
  });
  block(() => {
    // From 2026.11.18-2 the accent is kept in two parts (board.js accentShown): accent, which every release knows (Blue
    // for a custom color), and accentColor, the color chosen. The laptop is on this release, the smartboard still on
    // 2026.11.17-6, which knows only accent.
    const { A, B, folder, sync } = pair();
    asRel(B, Merge6, '6', H6);
    A.setStyle(accentSet('green')); NOW += 2000; sync();
    ok(A.accentNow() === 'green' && B.accentNow() === 'green', `(both green: ${A.accentNow()} / ${B.accentNow()})`);
    A.setStyle(Object.assign({ theme: 'dark' }, accentSet('#8040c0'))); NOW += 2000; A.round(); B.deliver(A);
    const pb = B.round(); sync();
    ok(A.accentNow() === '#8040c0' && B.styleNow() === 'dark blue' && pb && same(pb.summary.style, [{ by: A.dev, theme: 'dark', accent: 'blue' }]),
      `a custom color on the laptop: the older smartboard shows Blue in its place, and says so (${A.accentNow()} / ${B.styleNow()}; ${pb && JSON.stringify(pb.summary.style)})`);
    ok(fileOf(A).accent === 'blue' && fileOf(A).accentColor === '#8040c0' && fileOf(A).sync.style.accentColor[0] === A.dev && !('accentColor' in fileOf(B)) && !fileOf(B).sync.style.accentColor,
      `their files: the laptop’s says Blue and the custom color, with its version; the smartboard’s knows nothing of the color (${JSON.stringify([fileOf(A).accent, fileOf(A).accentColor, fileOf(B).accent])})`);
    B.setStyle({ accent: 'orange' }); NOW += 2000; sync();
    ok(A.accentNow() === 'orange' && B.accentNow() === 'orange' && A.settings.accentColor === '#8040c0',
      `Orange chosen later on the older smartboard shows on both: on the laptop it goes over the custom color (${A.accentNow()} / ${B.accentNow()})`);
    B.setStyle({ accent: 'pink' }); NOW += 2000; sync();
    ok(A.accentNow() === 'blue' && A.settings.accent === 'pink' && B.settings.accent === 'pink', `Pink chosen there: the laptop has it too, and shows Blue (${A.accentNow()})`);
    A.setStyle(accentSet('#0d9488')); NOW += 2000; sync();
    ok(A.accentNow() === '#0d9488' && B.styleNow() === 'dark blue', `a custom color again on the laptop: Blue on the smartboard (${A.accentNow()} / ${B.styleNow()})`);
    asRel(B, null); NOW += 2000; sync();
    ok(A.accentNow() === '#0d9488' && B.accentNow() === '#0d9488' && A.canon() === B.canon(), `updated, the smartboard shows the laptop’s custom color (${B.accentNow()})`);
    const files = JSON.stringify([...folder.files]);
    NOW += 2000; sync();
    ok(JSON.stringify([...folder.files]) === files, 'and nobody writes again');
  });
  block(() => {
    // Both on Pink, before 2026.11.18-2. The laptop updates: it shows Blue, and changes nothing. Its file still says
    // Pink, and the older smartboard keeps it, told nothing. Updated too, the smartboard shows Blue, and nobody writes.
    const { A, B, folder, sync } = pair();
    asRel(A, Merge6, '6', H6); asRel(B, Merge6, '6', H6);
    A.setStyle({ accent: 'pink' }); NOW += 2000; sync();
    const v0 = JSON.stringify(fileOf(A).sync.style.accent);
    ok(A.settings.accent === 'pink' && B.settings.accent === 'pink', `(both pink: ${A.settings.accent} / ${B.settings.accent})`);
    asRel(A, null); NOW += 2000;
    A.round(); B.deliver(A); const pb = B.round();
    ok(A.accentNow() === 'blue' && fileOf(A).accent === 'pink' && JSON.stringify(fileOf(A).sync.style.accent) === v0 && B.settings.accent === 'pink' && pb && same(pb.summary.style, []),
      `the laptop updated: it shows Blue, its file still says Pink at the same version, and the smartboard keeps Pink, told nothing (${A.accentNow()}; ${fileOf(A).accent}; ${B.settings.accent}; ${pb && JSON.stringify(pb.summary.style)})`);
    sync(); asRel(B, null); NOW += 2000; sync();
    const files = JSON.stringify([...folder.files]);
    NOW += 2000; sync();
    ok(A.accentNow() === 'blue' && B.accentNow() === 'blue' && JSON.stringify([...folder.files]) === files, `both updated: Blue on both, and nobody writes again (${A.accentNow()} / ${B.accentNow()})`);
  });
  block(() => {
    // One device, two tabs on two releases (one still on 2026.11.17-6 during an update), taking turns at its rounds, as
    // any tab may. Each reads the same settings and keeps the same versions of them. A custom color, then Pink: the older
    // tab finds an accent it knows, never takes it for a choice of its own, and nothing flips on either device.
    for (const [what, set, older] of [['a custom color chosen in the new tab', accentSet('#8040c0'), false], ['Pink, from before the update', { accent: 'pink' }, true]]) {
      const { A, B, sync } = pair();
      if (older) { asRel(A, Merge6, '6', H6); asRel(B, Merge6, '6', H6); }
      A.setStyle(set); NOW += 2000; sync();
      if (older) { asRel(A, null); NOW += 2000; sync(); }
      const was = JSON.stringify([A.accentNow(), B.accentNow(), A.settings, B.settings.accent, fileOf(A).accent, fileOf(A).sync.style.accent]), told = [], seen = new Set();
      for (let i = 0; i < 6; i++) {
        asRel(A, i % 2 ? null : Merge6, '6', H6); NOW += 6000;
        A.round(); B.deliver(A); NOW += 1000;
        const pb = B.round(); A.deliver(B);
        if (pb && pb.summary.style.length) told.push(JSON.stringify(pb.summary.style));
        seen.add(JSON.stringify([A.accentNow(), B.accentNow(), A.settings, B.settings.accent, fileOf(A).accent, fileOf(A).sync.style.accent]));
      }
      asRel(A, null);
      ok(!told.length && seen.size === 1 && [...seen][0] === was, `${what}, the laptop’s two tabs taking turns: the same accent everywhere for six rounds, the same version of it, and the smartboard told nothing (${told.join(' | ') || [...seen].length + ' state'})`);
    }
  });
  block(() => {
    // the same version, its vector's devices in another order in another device's file (two or more devices that set
    // up one folder at once join their first versions in different orders): nobody writes again for it
    const { A, B, sync } = pair();
    A.setStyle({ accent: 'green' }); NOW += 2000; sync();
    const o = fileOf(B), v = o.sync.style.accent;
    v[1] = Object.fromEntries(Object.entries(v[1]).concat([[B.dev, 1]]).reverse());   // (B's default, joined in, first)
    B.folder.write(B.fileName(), resum(o)); A.deliver(B); A.round(); B.deliver(A); B.round();
    const v2 = clone(v); v2[1] = Object.fromEntries(Object.entries(v2[1]).reverse());
    const o2 = fileOf(B); o2.sync.style.accent = v2; B.folder.write(B.fileName(), resum(o2));
    const w1 = A.folder.revs.get(A.fileName()).length; A.deliver(B); A.round(); A.deliver(B); A.round();
    ok(A.folder.revs.get(A.fileName()).length === w1, `a version whose vector lists the devices in another order is the same version: no new write (${A.folder.revs.get(A.fileName()).length - w1} more)`);
  });
  for (const first of ['earlier', 'later']) block(() => {
    // changed on both before either has the other's: the later change, on both, whichever round runs first
    const { A, B, sync } = pair();
    A.setStyle({ theme: 'dark' }); NOW += 5000; B.setStyle({ theme: 'light' }); NOW += 1000;
    const [x, y] = first === 'earlier' ? [A, B] : [B, A];
    x.round(); y.deliver(x); y.round(); x.deliver(y); x.round(); sync();
    ok(A.styleNow() === 'light blue' && B.styleNow() === 'light blue', `the theme changed on both, the ${first} change’s round first: the later change on both (${A.styleNow()} / ${B.styleNow()})`);
  });
  block(() => {
    // made apart: one while unlinked, stamped when linked again together with a later page change; the later wins
    const { A, B, sync, folder } = pair();
    B.unlink(); NOW += 1000;
    B.setStyle({ accent: 'pink' }); NOW += 60000;
    A.setStyle({ accent: 'teal' }); NOW += 1000; A.round();
    NOW += 60000; B.addPage('After both'); NOW += 1000;   // (a change later than both, stamped with B's accent when it links again)
    B.view = new Map(folder.files); B.linkTo(folder); sync();
    ok(A.styleNow() === 'system teal' && B.styleNow() === 'system teal', `an accent chosen while unlinked, then one on the other device: the later wins on both, though the first was stamped with a later change (${A.styleNow()} / ${B.styleNow()})`);
    B.unlink(); NOW += 1000;
    A.setStyle({ accent: 'green' }); NOW += 1000; A.round(); NOW += 60000;
    B.setStyle({ accent: 'red' }); NOW += 1000;
    B.view = new Map(folder.files); B.linkTo(folder); sync();
    ok(A.styleNow() === 'system red' && B.styleNow() === 'system red', `and the other way round: the one chosen while unlinked is the later, and wins on both (${A.styleNow()} / ${B.styleNow()})`);
  });
  block(() => {
    // a device that never changed them never overwrites: its own before it joined, or a value it only received
    const { A, B, folder } = pair();
    A.setStyle({ theme: 'dark' });
    const C = new Device('cart'); C.setStyle({ theme: 'light', accent: 'pink' }); C.addPage('Mine');   // (chosen before it ever synced)
    const D = new Device('desk'); D.setStyle({ accent: 'teal' });   // (only the untouched first page: a take)
    const all = [A, B, C, D], each = () => { for (let k = 0; k < 3; k++) { for (const d of all) { if (!d.linked) continue; for (const o of all) if (o !== d && o.linked) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    C.view = new Map(folder.files); C.folder = folder; C.linkTo(folder);
    D.view = new Map(folder.files); D.folder = folder; D.linkTo(folder);
    each();
    ok(C.mode === null && D.mode === null && all.every(d => d.styleNow() === 'dark blue'), `a device joining (pages of its own) and one taking (only its first page) show the folder’s theme and accent, and change nobody’s (${all.map(d => d.styleNow()).join(', ')})`);
    ok(same(C.sums[0].style, []) && same(D.sums[0].style, []), `and say nothing about them: nobody has just changed them (${JSON.stringify([C.sums[0].style, D.sums[0].style])})`);
    ok(!!bOf(A, C.boardOf(C.ids().find(x => C.boardOf(x).name === 'Mine')).uid), '(the joining device’s own page was added)');
    for (let i = 0; i < 4; i++) { B.addPage(); NOW += 1000; each(); }
    const v = B.link.sync.style || {};
    ok(v.theme && v.theme.v[0] === A.dev && v.accent && v.accent.v[0] === A.dev && fileOf(B).sync.style.theme[0] === A.dev,
      'a device that only received them makes no version of its own, however many rounds it runs');
  });
  block(() => {
    // an empty folder: this device's go there; a device set up after it takes them
    const D = new Device('desk', { pages: false }); D.addPage('Home'); D.setStyle({ theme: 'dark', accent: 'teal' });
    const f = new Folder('Room 9'); D.folder = f; D.view = new Map(); D.linkTo(f);
    const o = fileOf(D);
    ok(o.theme === 'dark' && o.accent === 'teal' && o.sync.style.theme[0] === D.dev && o.sync.style.accent[0] === D.dev, 'an empty folder (seed): this device’s theme and accent go there');
    const E = new Device('wall', { pages: false }); E.addPage('Wall page'); E.setStyle({ theme: 'light' });
    E.view = new Map(f.files); E.folder = f; E.linkTo(f); E.round(); D.deliver(E); D.round();
    ok(E.styleNow() === 'dark teal' && D.styleNow() === 'dark teal', `and a device set up there after it takes them (${E.styleNow()})`);
  });
  for (const first of ['laptop', 'smartboard']) block(() => {
    // two devices set up one empty folder at once, neither having the other's file yet, so each sends its board there:
    // only the laptop ever chose a theme and accent (the smartboard, started a day later, has the defaults, and its
    // settings changed since the laptop chose). The chooser's win on both, and nobody is told otherwise.
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 5'), A = new Device('laptop');
    A.addWindow(A.ids()[0], W.NOTES); A.setStyle({ theme: 'dark', accent: 'green' });
    NOW += DAY;
    const B = new Device('board'); B.addPage('Smartboard page');
    const [x, y] = first === 'laptop' ? [A, B] : [B, A];
    x.linkTo(f, { atOnce: true }); NOW += 1000; y.linkTo(f, { atOnce: true });
    const each = () => { for (let k = 0; k < 3; k++) { for (const d of [A, B]) { for (const o of [A, B]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    ok(A.linkedAs === 'seed' && B.linkedAs === 'seed' && A.styleNow() === 'dark green' && B.styleNow() === 'dark green',
      `two devices set up one empty folder at once (the ${first} first), and only the laptop had chosen a theme and accent: the laptop’s on both (${A.styleNow()} / ${B.styleNow()})`);
    ok(A.sums.every(sm => !sm.style.length), `and the laptop isn’t told the smartboard changed them (${JSON.stringify(A.sums.map(sm => sm.style))})`);
    B.setStyle({ theme: 'light' }); NOW += 1000; each();
    ok(A.styleNow() === 'light green' && B.styleNow() === 'light green', `once the smartboard chooses one, it is a change like any other (${A.styleNow()} / ${B.styleNow()})`);
  });
  block(() => {
    // the same, neither having chosen one (the laptop's theme from before 2026.11.16-4, with no time it was chosen):
    // the same on both
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 6'), A = new Device('laptop'); A.patch({ set: { theme: 'dark' } }); NOW += DAY;
    const B = new Device('board'); B.addPage('Smartboard page');
    A.linkTo(f, { atOnce: true }); NOW += 1000; B.linkTo(f, { atOnce: true });
    for (let k = 0; k < 3; k++) { for (const d of [A, B]) { for (const o of [A, B]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; }
    ok(A.styleNow() === B.styleNow(), `two set up at once and neither chose one: the same on both (${A.styleNow()} / ${B.styleNow()})`);
  });
  for (const first of ['laptop', 'smartboard']) block(() => {
    // the same, the laptop coming from another folder (Change…) where it was in use for days: its counters carry on
    // from there, but its choice is as old as it is, so the smartboard's later one wins on both
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const X = new Folder('Room 3'), Y = new Folder('Room 4'), A = new Device('laptop'), B = new Device('board');
    A.addWindow(A.ids()[0], W.NOTES); A.setStyle({ theme: 'dark' });   // (day 0)
    A.linkTo(X);
    for (let i = 1; i <= 10; i++) { NOW += DAY; A.addPage('Day ' + i); A.round(); if (i === 5) B.setStyle({ theme: 'light' }); }
    B.addPage('Smartboard page'); NOW += 1000; A.round('send');
    const [x, y] = first === 'laptop' ? [A, B] : [B, A];
    x.linkTo(Y, { atOnce: true }); NOW += 1000; y.linkTo(Y, { atOnce: true });
    for (let k = 0; k < 3; k++) { for (const d of [A, B]) { for (const o of [A, B]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; }
    ok(A.linkedAs === 'seed' && B.linkedAs === 'seed' && A.styleNow() === 'light blue' && B.styleNow() === 'light blue' && B.sums.every(sm => !sm.style.length),
      `two set up an empty folder at once (the ${first} first), the laptop coming from another folder: the smartboard’s Light, chosen 5 days after the laptop’s Dark, on both, and the smartboard isn’t told otherwise (${A.styleNow()} / ${B.styleNow()}; the laptop’s version ${JSON.stringify(((A.link.sync.style || {}).theme || {}).v)})`);
  });
  block(() => {
    // Change… to a folder with another board: that board's theme and accent apply here, and nothing there changes
    const { A, B, sync, folder } = pair();
    A.setStyle({ theme: 'light', accent: 'red' }); sync();
    const other = new Folder('Room 14'), D = new Device('desk', { pages: false }); D.addPage('Room 14 page'); D.setStyle({ theme: 'dark', accent: 'teal' });
    D.folder = other; D.view = new Map(); D.linkTo(other); D.round();
    D.round('send'); D.view = new Map(folder.files); D.linkTo(folder); D.round();
    A.deliver(D); A.round(); B.deliver(D); B.round(); sync();
    ok([A, B, D].every(d => d.styleNow() === 'light red'), `switching to a folder with another board: its theme and accent here, and the others keep theirs (${[A, B, D].map(d => d.styleNow()).join(', ')})`);
  });
  block(() => {
    // a device file from 2026.11.16-3 (no sync.style): read without error, and nothing about the theme changes
    const { A, B, sync } = pair();
    A.setStyle({ theme: 'dark' }); sync();
    const old = fileOf(A); delete old.sync.style; old.theme = 'light'; old.accent = 'pink'; old.sync.seq += 1000;
    const text = resum(old), r = Merge.decode(JSON.parse(text), H);
    ok(r && r.peer && !r.newer && !r.skipped.length && !Object.keys(r.peer.style || {}).length, 'a 2026.11.16-3 device file (no sync.style) reads without error, with no version of the theme or accent');
    B.view.set(A.fileName(), text); B.round();
    ok(B.styleNow() === 'dark blue', `merged, it changes nothing about them, whatever its own theme and accent say (${B.styleNow()})`);
    // and both devices as 2026.11.16-3 left them: their own theme each, no versions anywhere
    const C = new Device('cart', { pages: false }), E = new Device('wall', { pages: false }), f = new Folder('Room 3');
    C.addPage('C page'); C.folder = f; C.view = new Map(); C.linkTo(f);
    E.view = new Map(f.files); E.folder = f; E.linkTo(f);
    for (const d of [C, E]) { delete d.link.sync.style; d.peers.clear(); }
    for (const [n, t] of Array.from(f.files)) { const o = JSON.parse(t); delete o.sync.style; f.write(n, resum(o)); }
    for (const d of [C, E]) d.view = new Map(f.files);
    C.patch({ set: { theme: 'light' } }); E.patch({ set: { theme: 'dark', accent: 'green' } });
    const each = () => { for (let k = 0; k < 3; k++) { for (const d of [C, E]) { for (const o of [C, E]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    ok(C.styleNow() === 'light blue' && E.styleNow() === 'dark green', `two devices that synced with 2026.11.16-3 keep their own until one is changed (${C.styleNow()} / ${E.styleNow()})`);
    C.setStyle({ accent: 'slate' }); each();
    ok(C.styleNow() === 'light slate' && E.styleNow() === 'dark slate', `then that change reaches the other, and only it (${C.styleNow()} / ${E.styleNow()})`);
  });
  block(() => {
    // a lost ledger is rebuilt from this device's file with the versions it held
    const { A, B, sync } = pair();
    B.setStyle({ accent: 'pink' }); sync();
    const rb = Merge.rebuild(Merge.decode(fileOf(A), H).peer, { now: NOW });
    ok(rb.sync.style && rb.sync.style.accent.v[0] === B.dev && rb.sync.style.accent.h === Merge.read([], { settings: { accent: 'pink' } }).style.accent.h,
      'a ledger rebuilt from a device file has the theme and accent versions in it');
    ok(Merge.includes(A.ledger(), Merge.decode(fileOf(B), H).peer) && !Merge.includes(Merge.ledger({ v: 1, dev: A.dev }, Array.from(A.link.mines.values())), Merge.decode(fileOf(B), H).peer),
      'a file is “included” only if the ledger has its theme and accent versions too');
  });
  for (const restore of [true, false]) block(() => {
    // a lost ledger rebuilt from this device's own file, written before its last merge (a write waits up to
    // LINK_GAP_MS): a theme it only received there is no choice of its own, though the settings were written back with
    // the time they were (Writer.restore), so the laptop's later choice stays, and nobody hears otherwise
    const { A, B, folder, sync } = pair();
    A.setStyle({ theme: 'dark' }); NOW += 1000; A.round();
    const before = folder.files.get(B.fileName());
    B.deliver(A); B.round();
    folder.files.set(B.fileName(), before); B.view.set(B.fileName(), before);   // (its file not written yet)
    NOW += 4000; A.setStyle({ theme: 'light' }); NOW += 1000; A.round();
    NOW += 3000; B.loseLedger();
    if (restore) B.put('settings', 'settings', B.settings, { quiet: true });   // (Writer.restore)
    const heard = A.sums.length;
    NOW += 1000; B.round(); sync();
    const said = A.sums.slice(heard).flatMap(sm => sm.style);
    ok(A.styleNow() === 'light blue' && B.styleNow() === 'light blue' && !said.length,
      `a lost ledger rebuilt from a file older than the last merge${restore ? ', the settings written back' : ''}: the laptop’s later Light stays on both, and the laptop hears nothing about the theme (${A.styleNow()} / ${B.styleNow()}; ${JSON.stringify(said)})`);
  });

  // ---- the text style (settings.letters, Settings › Text style), from 2026.11.17-2: as the theme and accent
  block(() => {
    const { A, B, sync } = pair();
    ok(A.textNow() === 'standard' && B.textNow() === 'standard', '(both start with Standard)');
    A.setStyle({ letters: 'early' }); NOW += 2000; A.round(); B.deliver(A);
    const plan = B.round();
    ok(B.textNow() === 'early' && B.styleNow() === 'system blue', `the text style changed on the laptop: the smartboard takes it at its next round, and only it (${B.textNow()}, ${B.styleNow()})`);
    ok(plan && same(plan.summary.style, [{ by: A.dev, letters: 'early' }]), `and its summary says which device changed it (${plan && JSON.stringify(plan.summary.style)})`);
    sync();
    const f = fileOf(A), keys = Object.keys(f);
    ok(f.letters === 'early' && keys.indexOf('letters') === keys.indexOf('accent') + 1 && f.sync.style.letters && f.sync.style.letters[0] === A.dev,
      `a device file has it beside the theme and accent, and its version in sync.style (${f.letters}; ${JSON.stringify(f.sync.style.letters)})`);
    A.setStyle({ theme: 'dark', accent: 'green', letters: 'legible' }); NOW += 2000; A.round(); B.deliver(A);
    const p2 = B.round();
    ok(B.styleNow() === 'dark green' && B.textNow() === 'legible' && p2 && same(p2.summary.style, [{ by: A.dev, theme: 'dark', accent: 'green', letters: 'legible' }]),
      `all three changed at once: the smartboard takes them, one entry for the laptop with all three (${p2 && JSON.stringify(p2.summary.style)})`);
    B.setStyle({ letters: 'standard' }); NOW += 2000; sync();
    ok(A.textNow() === 'standard' && B.textNow() === 'standard' && A.styleNow() === 'dark green', `then Standard chosen on the smartboard reaches the laptop, and the theme and accent stay (${A.textNow()}, ${A.styleNow()})`);
    const quiet = B.round();
    ok(quiet && same(quiet.summary.style, []) && A.canon() === B.canon(), 'a round with nothing new says nothing about it, and both show the same');
    B.unlink();
    ok(B.textNow() === 'standard', 'Unlink keeps it');
  });
  for (const first of ['earlier', 'later']) block(() => {
    // changed on both before either has the other's: the later change, on both, whichever round runs first
    const { A, B, sync } = pair();
    A.setStyle({ letters: 'legible' }); NOW += 5000; B.setStyle({ letters: 'early' }); NOW += 1000;
    const [x, y] = first === 'earlier' ? [A, B] : [B, A];
    x.round(); y.deliver(x); y.round(); x.deliver(y); x.round(); sync();
    ok(A.textNow() === 'early' && B.textNow() === 'early', `the text style changed on both, the ${first} change’s round first: the later change on both (${A.textNow()} / ${B.textNow()})`);
  });
  block(() => {
    // carry: one chosen while unlinked counts, the later winning, though stamped with a later change
    const { A, B, sync, folder } = pair();
    B.unlink(); NOW += 1000;
    A.setStyle({ letters: 'legible' }); NOW += 1000; A.round(); NOW += 60000;
    B.setStyle({ letters: 'early' }); NOW += 1000;
    B.view = new Map(folder.files); B.linkTo(folder); sync();
    ok(B.linkedAs === 'carry' && A.textNow() === 'early' && B.textNow() === 'early', `a text style chosen while unlinked, later than the laptop’s: it wins on both (${B.linkedAs}: ${A.textNow()} / ${B.textNow()})`);
    B.unlink(); NOW += 1000;
    B.setStyle({ letters: 'standard' }); NOW += 60000;
    A.setStyle({ letters: 'legible' }); NOW += 1000; A.round();
    NOW += 60000; B.addPage('After both'); NOW += 1000;
    B.view = new Map(folder.files); B.linkTo(folder); sync();
    ok(A.textNow() === 'legible' && B.textNow() === 'legible', `one chosen while unlinked, earlier than the laptop’s: the laptop’s on both (${A.textNow()} / ${B.textNow()})`);
  });
  block(() => {
    // join and take: the folder's; a device that never chose one never overwrites, however many rounds it runs
    const { A, B, folder } = pair();
    A.setStyle({ letters: 'early' });
    const C = new Device('cart'); C.setStyle({ letters: 'legible' }); C.addPage('Mine');   // (chosen before it ever synced: a join)
    const D = new Device('desk'); D.setStyle({ letters: 'legible' });   // (only the untouched first page: a take)
    const all = [A, B, C, D], each = () => { for (let k = 0; k < 3; k++) { for (const d of all) { if (!d.linked) continue; for (const o of all) if (o !== d && o.linked) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    C.view = new Map(folder.files); C.folder = folder; C.linkTo(folder);
    D.view = new Map(folder.files); D.folder = folder; D.linkTo(folder);
    each();
    ok(C.linkedAs === 'join' && D.linkedAs === 'take' && all.every(d => d.textNow() === 'early'), `a device joining and one taking show the folder’s text style, and change nobody’s (${all.map(d => d.textNow()).join(', ')})`);
    ok(same(C.sums[0].style, []) && same(D.sums[0].style, []), `and say nothing about it (${JSON.stringify([C.sums[0].style, D.sums[0].style])})`);
    for (let i = 0; i < 4; i++) { B.addPage(); NOW += 1000; each(); }
    const v = (B.link.sync.style || {}).letters;
    ok(v && v.v[0] === A.dev && fileOf(B).sync.style.letters[0] === A.dev && fileOf(C).sync.style.letters[0] === A.dev, 'a device that only received it makes no version of its own');
  });
  block(() => {
    // an empty folder: this device's goes there; a device set up after it takes it
    const D = new Device('desk', { pages: false }); D.addPage('Home'); D.setStyle({ letters: 'legible' });
    const f = new Folder('Room 9'); D.folder = f; D.view = new Map(); D.linkTo(f);
    const o = fileOf(D);
    ok(o.letters === 'legible' && o.sync.style.letters[0] === D.dev, 'an empty folder (seed): this device’s text style goes there');
    const E = new Device('wall', { pages: false }); E.addPage('Wall page'); E.setStyle({ letters: 'early' });
    E.view = new Map(f.files); E.folder = f; E.linkTo(f); E.round(); D.deliver(E); D.round();
    ok(E.textNow() === 'legible' && D.textNow() === 'legible', `and a device set up there after it takes it (${E.textNow()})`);
  });
  for (const first of ['laptop', 'smartboard']) block(() => {
    // two set up one empty folder at once, only the laptop having chosen one: the laptop's on both, nobody told otherwise
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 5'), A = new Device('laptop');
    A.addWindow(A.ids()[0], W.NOTES); A.setStyle({ letters: 'early' });
    NOW += DAY;
    const B = new Device('board'); B.addPage('Smartboard page');
    const [x, y] = first === 'laptop' ? [A, B] : [B, A];
    x.linkTo(f, { atOnce: true }); NOW += 1000; y.linkTo(f, { atOnce: true });
    const each = () => { for (let k = 0; k < 3; k++) { for (const d of [A, B]) { for (const o of [A, B]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    ok(A.linkedAs === 'seed' && B.linkedAs === 'seed' && A.textNow() === 'early' && B.textNow() === 'early' && A.sums.every(sm => !sm.style.length),
      `two set up one empty folder at once (the ${first} first), only the laptop having chosen a text style: the laptop’s on both, and it isn’t told otherwise (${A.textNow()} / ${B.textNow()})`);
  });
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) block(() => {
    // three at once: the laptop chose Easier to read, the cart Early readers a day later, the smartboard none: the
    // cart's on all three, and the cart isn't told otherwise
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 7'), A = new Device('laptop');
    A.addWindow(A.ids()[0], W.NOTES); A.setStyle({ letters: 'legible' }); NOW += DAY;
    const C = new Device('cart'); C.addPage('Cart page'); C.setStyle({ letters: 'early' }); NOW += DAY;
    const B = new Device('board'); B.addPage('Smartboard page');
    const all = [A, B, C];
    for (const i of order) { all[i].linkTo(f, { atOnce: true }); NOW += 1000; }
    for (let k = 0; k < 4; k++) { for (const d of all) { for (const o of all) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; }
    ok(all.every(d => d.linkedAs === 'seed' && d.textNow() === 'early') && C.sums.every(sm => !sm.style.some(x => x.letters)),
      `three set up one empty folder at once (${order.map(i => all[i].label).join(', ')}): the later choice on all three, and the cart isn’t told otherwise (${all.map(d => d.textNow()).join(' / ')})`);
  });
  block(() => {
    // a device file from 2026.11.16-4 (sync.style without the text style): read without error, and it changes nothing
    const { A, B, sync } = pair();
    A.setStyle({ letters: 'early', theme: 'dark' }); NOW += 1000; sync();
    const old = fileOf(A); delete old.letters; delete old.sync.style.letters; old.sync.seq += 1000;
    const text = resum(old), r = Merge.decode(JSON.parse(text), H);
    ok(r && r.peer && !r.newer && !r.skipped.length && r.peer.style.theme && !r.peer.style.letters, 'a 2026.11.16-4 device file (no text style) reads without error, with the theme’s version and none of the text style');
    B.view.set(A.fileName(), text); const plan = B.round();
    ok(B.textNow() === 'early' && (B.link.sync.style.letters || {}).v && plan && !plan.summary.style.length, `merged, it changes nothing about the text style, nor says anything (${B.textNow()})`);
    // and two devices that synced on 2026.11.16-4, each with its own text style (no time it was chosen), then updated:
    // their own each, until one is chosen
    const C = new Device('cart', { pages: false, old: true }), E = new Device('wall', { pages: false, old: true }), f = new Folder('Room 3');
    C.addPage('C page'); C.folder = f; C.view = new Map(); C.linkTo(f);
    E.view = new Map(f.files); E.folder = f; E.linkTo(f);
    C.patch({ set: { letters: 'legible' } }); E.patch({ set: { letters: 'early' } });
    const each = () => { for (let k = 0; k < 3; k++) { for (const d of [C, E]) { for (const o of [C, E]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    for (const d of [C, E]) as4(d, false);
    each();
    ok(C.textNow() === 'legible' && E.textNow() === 'early', `two devices that synced on 2026.11.16-4, updated, keep their own text style until one is chosen (${C.textNow()} / ${E.textNow()})`);
    C.setStyle({ letters: 'standard' }); each();
    ok(C.textNow() === 'standard' && E.textNow() === 'standard', `then that choice reaches the other (${C.textNow()} / ${E.textNow()})`);
  });
  block(() => {
    // a device still on 2026.11.16-4 in the folder: it doesn't know the text style, so it keeps its own and never sends
    // one; its file, without one, resets nobody's; and its rounds stay quiet
    ok(!!Merge4, `(the stand-in for 2026.11.16-4: tests/fixtures/merge-2026.11.27-1.js has “${PARTS_NOW}”)`);
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 8'), A = new Device('laptop'), B = new Device('board', { old: true }), C = new Device('cart');
    A.addWindow(A.ids()[0], W.NOTES); A.linkTo(f); B.linkTo(f); C.linkTo(f);
    const all = [A, B, C], each = () => { const w = LOG.writes; for (let k = 0; k < 3; k++) { for (const d of all) { for (const o of all) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } return LOG.writes - w; };
    each();
    B.setStyle({ letters: 'legible' }); NOW += 1000; A.setStyle({ letters: 'early' }); NOW += 1000; each();
    ok(A.textNow() === 'early' && C.textNow() === 'early' && B.textNow() === 'legible', `the text style chosen on one new device reaches the other; the 2026.11.16-4 smartboard keeps its own (${all.map(d => d.textNow()).join(' / ')})`);
    ok(each() === 0, 'then nobody writes again');
    B.setStyle({ theme: 'dark' }); NOW += 1000; each();
    ok(all.every(d => d.styleNow() === 'dark blue') && A.textNow() === 'early' && C.textNow() === 'early', `a theme chosen on the 2026.11.16-4 smartboard reaches every device, and its file, with no text style, resets nobody’s (${all.map(d => d.styleNow() + ' ' + d.textNow()).join(' / ')})`);
    const fb = fileOf(B);
    ok(!('letters' in fb) && !('letters' in fb.sync.style) && fileOf(A).letters === 'early', '(its file has no text style; the laptop’s has it)');
    C.setStyle({ letters: 'standard' }); NOW += 1000; each();
    ok(A.textNow() === 'standard' && C.textNow() === 'standard' && B.textNow() === 'legible' && each() === 0, `Standard on the cart reaches the laptop, the smartboard keeps its own, and all is quiet again (${all.map(d => d.textNow()).join(' / ')})`);
    const said = A.sums.concat(C.sums).flatMap(sm => sm.style).filter(x => x.letters);
    ok(said.every(x => x.by !== B.dev) && B.sums.every(sm => sm.style.every(x => !('letters' in x))), `nobody hears that the smartboard changed the text style, and it hears of none (${JSON.stringify(said)})`);
    // the smartboard updated: its own text style, from before, is no choice; it takes the folder's, and changes nobody's
    as4(B, false); NOW += 1000; each();
    ok(all.every(d => d.textNow() === 'standard'), `updated, the smartboard takes the folder’s text style (the cart’s Standard), and changes nobody’s (${all.map(d => d.textNow()).join(' / ')})`);
    A.setStyle({ letters: 'early' }); NOW += 1000; each();
    ok(all.every(d => d.textNow() === 'early'), `then the laptop’s next choice reaches it too (${all.map(d => d.textNow()).join(' / ')})`);
  });
  // Updated from 2026.11.16-4: a ledger from before the text style. A choice made on the new release before its first
  // round (Chrome asking to Reconnect the folder after the update, offline, or just quick) is a change like any other.
  const linked4 = (labels, folderName) => {
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder(folderName), devs = labels.map(l => new Device(l, { old: true }));
    devs[0].addWindow(devs[0].ids()[0], W.NOTES);
    for (const d of devs) { if (d !== devs[0]) d.deliver(devs[0]); d.linkTo(f); }
    const each = (list = devs) => { const w = LOG.writes; for (let k = 0; k < 3; k++) { for (const d of list) { if (!d.linked) continue; for (const o of list) if (o !== d && o.folder) d.deliver(o); d.round(); } NOW += MIN; } return LOG.writes - w; };
    each();
    return { f, devs, each };
  };
  const toldOf = d => (d.sums || []).flatMap(sm => sm.style).filter(x => x.letters).map(x => [x.by, x.letters]);
  block(() => {
    const { devs: [A, B], each } = linked4(['laptop', 'board'], 'Room 21');
    as4(A, false); as4(B, false);
    NOW += 1000; A.setStyle({ letters: 'early' }); NOW += 1000;
    each();
    ok(A.textNow() === 'early' && B.textNow() === 'early' && !toldOf(A).length,
      `updated from 2026.11.16-4, Early readers chosen on the laptop before its first round: on both, and the laptop isn’t told otherwise (${A.textNow()} / ${B.textNow()}; ${JSON.stringify(toldOf(A))})`);
    A.setStyle({ letters: 'legible' }); NOW += 1000; each();
    ok(A.textNow() === 'legible' && B.textNow() === 'legible' && each() === 0, `then the laptop’s next choice reaches the smartboard too, and all is quiet (${A.textNow()} / ${B.textNow()})`);
  });
  block(() => {
    // the cart, updated first, chose Easier to read; a minute later Early readers is chosen on the smartboard, just
    // updated, before its first round: the later choice, on every device
    const { devs: [A, B, C], each } = linked4(['laptop', 'board', 'cart'], 'Room 22');
    as4(A, false); as4(C, false); each();
    C.setStyle({ letters: 'legible' }); NOW += 1000; each();
    ok(A.textNow() === 'legible' && C.textNow() === 'legible' && B.textNow() === 'standard', `(the cart’s Easier to read on the laptop; the smartboard, still on 2026.11.16-4, keeps its own: ${[A, B, C].map(d => d.textNow()).join(' / ')})`);
    as4(B, false); NOW += MIN; B.setStyle({ letters: 'early' }); NOW += 1000;
    each();
    ok([A, B, C].every(d => d.textNow() === 'early') && !toldOf(B).length && each() === 0,
      `the smartboard’s later Early readers, chosen before its first round on the new release, wins on every device, and it isn’t told otherwise (${[A, B, C].map(d => d.textNow()).join(' / ')}; ${JSON.stringify(toldOf(B))})`);
  });
  block(() => {
    // unlinked while still on 2026.11.16-4, updated, Early readers chosen while unlinked, linked again (carry)
    const { f, devs: [A, B], each } = linked4(['laptop', 'board'], 'Room 23');
    as4(A, false); each();
    B.unlink(); NOW += 1000;
    as4(B, false); NOW += MIN; B.setStyle({ letters: 'early' }); NOW += 1000;
    B.view = new Map(f.files); B.linkTo(f); each();
    ok(B.linkedAs === 'carry' && A.textNow() === 'early' && B.textNow() === 'early', `unlinked on 2026.11.16-4, updated, Early readers chosen while unlinked, linked again: it counts (${B.linkedAs}: ${A.textNow()} / ${B.textNow()})`);
  });
  block(() => {
    // the theme in the same place (the ledger has its entry): the same
    const { devs: [A, B], each } = linked4(['laptop', 'board'], 'Room 24');
    as4(A, false); as4(B, false);
    NOW += 1000; A.setStyle({ theme: 'dark' }); NOW += 1000;
    each();
    ok(A.styleNow() === 'dark blue' && B.styleNow() === 'dark blue', `and the theme, chosen at the same moment, the same (${A.styleNow()} / ${B.styleNow()})`);
  });
  block(() => {
    // a ledger from 2026.11.16-3 (no sync.style at all; that device skipped 2026.11.16-4): a theme and text style chosen
    // before the first round on the new release reach the other device
    const { A, B, folder, sync } = pair();
    for (const d of [A, B]) { delete d.link.sync.style; d.peers.clear(); }
    for (const [n, t] of Array.from(folder.files)) { const o = JSON.parse(t); delete o.sync.style; delete o.letters; folder.write(n, resum(o)); }
    for (const d of [A, B]) d.view = new Map(folder.files);
    NOW += 1000; A.setStyle({ theme: 'dark', letters: 'early' }); NOW += 1000;
    sync();
    ok(A.styleNow() === 'dark blue' && B.styleNow() === 'dark blue' && A.textNow() === 'early' && B.textNow() === 'early',
      `a ledger from 2026.11.16-3, the theme and text style chosen before the first round on the new release: on both (${A.styleNow()} ${A.textNow()} / ${B.styleNow()} ${B.textNow()})`);
  });
  for (const joins of [true, false]) block(() => {
    // the laptop, on 2026.11.17-2 and never having chosen a text style, sets up an empty folder (its Standard there as
    // the oldest version there can be); the smartboard, on 2026.11.16-4 with Early readers, joins it, then updates. Nobody
    // chose a text style for this folder: the smartboard keeps its own, and isn't told the laptop changed it.
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 25'), A = new Device('laptop'), B = new Device('board', { old: true, pages: !joins });
    if (joins) B.addPage('Smartboard page');
    A.addWindow(A.ids()[0], W.NOTES); B.patch({ set: { letters: 'early' } }); NOW += 1000;   // (2026.11.16-4 notes no lettersAt)
    A.linkTo(f); B.linkTo(f);
    const all = [A, B], each = () => { const w = LOG.writes; for (let k = 0; k < 3; k++) { for (const d of all) { for (const o of all) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } return LOG.writes - w; };
    each();
    ok(A.linkedAs === 'seed' && B.linkedAs === (joins ? 'join' : 'take') && A.textNow() === 'standard' && B.textNow() === 'early', `(the laptop set up the folder; the smartboard ${B.linkedAs}s it on 2026.11.16-4, and keeps its Early readers: ${A.textNow()} / ${B.textNow()})`);
    as4(B, false); NOW += 1000; each();
    ok(A.textNow() === 'standard' && B.textNow() === 'early' && !toldOf(B).length && each() === 0,
      `updated, the smartboard (${joins ? 'joined' : 'took'} on 2026.11.16-4) keeps its Early readers over the laptop’s never-chosen Standard, isn’t told the laptop changed it, and all is quiet (${A.textNow()} / ${B.textNow()}; ${JSON.stringify(toldOf(B))})`);
    B.setStyle({ letters: 'legible' }); NOW += 1000; each();
    ok(A.textNow() === 'legible' && B.textNow() === 'legible', `then a choice on the smartboard reaches the laptop (${A.textNow()} / ${B.textNow()})`);
    A.setStyle({ letters: 'early' }); NOW += 1000; each();
    ok(A.textNow() === 'early' && B.textNow() === 'early' && each() === 0, `and the laptop’s later one the smartboard (${A.textNow()} / ${B.textNow()})`);
  });
  for (const own of ['early', 'none', 'chosen']) block(() => {
    // the same, then the laptop unlinks: two months on, the smartboard removes its file (Link.daily), whether it keeps
    // its own Early readers (no version of the text style: the laptop's never-chosen Standard is nobody's change, so
    // that file holds nothing it lacks), has none of its own, or chose one after the update
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 27'), A = new Device('laptop'), B = new Device('board', { old: true, pages: false });
    B.addPage('Smartboard page'); A.addWindow(A.ids()[0], W.NOTES);
    if (own !== 'none') B.patch({ set: { letters: 'early' } });
    NOW += 1000; A.linkTo(f); B.linkTo(f);
    const all = [A, B], each = () => { const w = LOG.writes; for (let k = 0; k < 3; k++) { for (const d of all) { if (!d.linked) continue; for (const o of all) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } return LOG.writes - w; };
    each(); as4(B, false); NOW += 1000; each();
    if (own === 'chosen') { B.setStyle({ letters: 'legible' }); NOW += 1000; each(); }
    const want = { early: 'early', none: 'standard', chosen: 'legible' }[own], E = (B.link.sync.style || {}).letters;
    A.unlink(); NOW += 1000; B.deliver(A); B.round();
    const peer = B.peers.get(A.dev);
    ok(!!(peer && peer.left) && Merge.includes(B.ledger(), peer), `(the laptop unlinked; the smartboard, its text style ${B.textNow()} ${E && E.v ? 'with' : 'without'} a version, has everything in its file)`);
    for (let d = 0; d < 13; d++) { NOW += 5 * DAY; B.round(); }
    ok(!f.files.has(A.fileName()) && B.textNow() === want, `the laptop unlinked 65 days ago, the smartboard ${{ early: 'keeping its own Early readers', none: 'with no text style of its own', chosen: 'having chosen Easier to read after the update' }[own]}: its file is removed (${f.files.has(A.fileName()) ? 'still there' : 'removed'}; ${B.textNow()})`);
  });
  for (const first of ['laptop', 'smartboard']) block(() => {
    // two set up one empty folder at once, neither having chosen a text style, but the smartboard has one from before
    // 2026.11.17-2: one of the two never-chosen values on both (by device id), and nobody is told someone changed it
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const f = new Folder('Room 26'), A = new Device('laptop'), B = new Device('board', { pages: false });
    A.addWindow(A.ids()[0], W.NOTES); B.addPage('Smartboard page'); B.patch({ set: { letters: 'early' } });
    const [x, y] = first === 'laptop' ? [A, B] : [B, A];
    x.linkTo(f, { atOnce: true }); NOW += 1000; y.linkTo(f, { atOnce: true });
    const each = () => { for (let k = 0; k < 3; k++) { for (const d of [A, B]) { for (const o of [A, B]) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; } };
    each();
    ok(A.textNow() === B.textNow() && !toldOf(A).length && !toldOf(B).length,
      `two set up one empty folder at once (the ${first} first), neither having chosen a text style: the same on both, and nobody is told it changed (${A.textNow()} / ${B.textNow()}; ${JSON.stringify(toldOf(A).concat(toldOf(B)))})`);
  });
  block(() => {
    // Change… back to a folder that holds only this device's own file. Link.decide counts every good file, its own
    // too, so the laptop takes the board there from that file. It never sends the board and theme it took from the other
    // folder, as if the folder were empty.
    const { A, B, sync, folder } = pair(), other = new Folder('Room 14');
    NOW += MIN; B.farewell(); B.linkTo(other); NOW += 1000; B.setStyle({ theme: 'dark' }); NOW += 1000; B.round();   // (the smartboard picks Dark in Room 14)
    A.deliver(B); A.round(); NOW += KEEP + DAY; A.round();   // (two months on, the laptop removes the smartboard's file)
    const only = Array.from(folder.files.keys());
    NOW += MIN; A.farewell(); A.linkTo(other);
    const took = A.linkedAs === 'take' && A.styleNow() === 'dark blue';
    NOW += MIN; A.farewell(); A.linkTo(folder);
    const back = A.linkedAs;
    NOW += MIN; B.farewell(); B.linkTo(folder); sync();
    ok(only.length === 1 && only[0] === A.fileName() && took && back === 'take' && A.styleNow() === 'system blue' && B.styleNow() === 'system blue' && A.canon() === B.canon(),
      `Change… back to a folder that holds only the laptop’s own file: the laptop takes the board there, and both keep its Auto, not the Dark picked in the other folder (${only.length} file there; ${back}; ${A.styleNow()} / ${B.styleNow()})`);
  });
  block(() => {
    // Reduce motion (settings.motion, 'auto' or 'less'): the board's, like the theme, the later choice winning. Until
    // someone turns it on, no file names it.
    const { A, B, sync } = pair();
    A.addWindow(A.ids()[0], W.NOTES); NOW += 1000; sync();
    const f0 = fileOf(A);
    ok(!('motion' in f0) && !('motion' in f0.sync.style), `nobody turned on Reduce motion: the files don’t name it (${Object.keys(f0.sync.style).join(', ')})`);
    A.setStyle({ motion: 'less' }); NOW += 2000; sync();
    const f = fileOf(A);
    ok(B.settings.motion === 'less' && f.motion === 'less' && !!f.sync.style.motion && f.sync.style.motion[0] === A.dev,
      `Reduce motion turned on on the laptop: on on the smartboard, and in the laptop’s file with its version (${B.settings.motion}; ${JSON.stringify(f.sync.style.motion)})`);
    B.setStyle({ motion: 'auto' }); NOW += 2000; sync();
    ok(A.settings.motion === 'auto' && B.settings.motion === 'auto' && fileOf(A).motion === 'auto', `turned off later on the smartboard: off on both (${A.settings.motion} / ${B.settings.motion})`);
  });
  block(() => {
    // A device on 2026.11.29-4 doesn't know it. Updated, it takes the laptop's, and its own Off, never chosen, doesn't win.
    const { A, B, sync } = pair();
    asRel(B, Merge29, '29');
    A.setStyle({ motion: 'less' }); NOW += 2000; sync();
    const old = B.settings.motion;
    asRel(B, null); NOW += 2000; sync();
    ok(old === undefined && A.settings.motion === 'less' && B.settings.motion === 'less', `a smartboard on 2026.11.29-4 ignores Reduce motion; updated, it takes the laptop’s (${old}; ${A.settings.motion} / ${B.settings.motion})`);
  });
  for (const how of ['join', 'take']) block(() => {
    // Turned on before a cart first links, and nobody else has chosen it. With pages of its own it joins, with none it
    // takes. No file named it, so the cart's choice is the only one: on on every device.
    const { A, B, folder } = pair();
    const C = new Device('cart');
    if (how === 'join') C.addPage('Cart');
    C.setStyle({ motion: 'less' }); NOW += 1000;
    C.linkTo(folder);
    const all = [A, B, C];
    for (let k = 0; k < 3; k++) { for (const d of all) { for (const o of all) if (o !== d) d.deliver(o); d.round(); } NOW += MIN; }
    const got = all.map(d => d.settings.motion).join(' / ');
    ok(C.linkedAs === how && got === 'less / less / less', `Reduce motion turned on before the cart ${how === 'join' ? 'joins' : 'takes'} the folder: on on every device (${C.linkedAs}; ${got})`);
  });
}

// ---------------------------------------------------------------------
// 2. Reading device files
// ---------------------------------------------------------------------
function files() {
  console.log('\nReading device files (§6.3)');
  const { A, b, ik, sync } = pair();
  A.type(b, ik); sync();
  const text = A.folder.files.get(A.fileName()), obj = JSON.parse(text);
  const sum = crypto.createHash('sha256').update(Merge.sumText(obj)).digest('hex').slice(0, 32);
  ok(sum === obj.sync.sum, 'sumText reproduces the writer’s text: the checksum matches');
  const checks = t => { try { const o = JSON.parse(t); return crypto.createHash('sha256').update(Merge.sumText(o)).digest('hex').slice(0, 32) === o.sync.sum && !!Merge.decode(o, H); } catch (e) { return false; } };
  ok(checks(text), 'a whole file is accepted');
  ok(!checks(text.slice(0, Math.floor(text.length / 2))), 'a cut-short file is refused');
  const older = A.folder.revs.get(A.fileName())[0];
  ok(!checks(text.slice(0, Math.floor(text.length / 2)) + older.slice(Math.floor(older.length / 2))), 'a file mixing new and old bytes is refused');
  ok(!checks(text.replace(/"text":"t/, '"text":"x')), 'an edited file is refused (its checksum doesn’t match)');
  const bad = clone(obj);
  bad.instances.push({ widgetId: 'notes', instance: 9, wid: 'bad wid!', v: {} });
  bad.instances.push({ widgetId: 'notes', instance: 8, wid: 'notes@1', v: { exists: ['zz', {}, 1] } });
  const r = Merge.decode(bad, H);
  ok(r && r.peer && r.skipped.length === 2 && Array.from(r.peer.pages.values()).some(p => p.wins.size >= 1), 'one malformed unit is skipped and the rest is read');
  const nv = clone(obj); nv.sync.v = (Merge.SYNC_V || 2) + 1;
  ok(same(Merge.decode(nv, H), { peer: null, skipped: [], newer: true }), 'a newer sync.v is reported as newer');
  const ns = clone(obj); ns.instances[0].v.data = [ns.instances[0].v.data[0], ns.instances[0].v.data[1], 5, 'x', 'y'];
  ok(Merge.decode(ns, H).newer === true, 'a version shape this release doesn’t know is reported as newer');
  ok(Merge.decode({ format: '21board', board: {} }, H) === null, 'an export (no sync block) isn’t a device file');
  // the device file is an all-pages backup: Import's reader finds every page
  ok(obj.format === '21board' && obj.kind === 'full' && obj.board && obj.board.uid && Array.isArray(obj.instances) && obj.instances[0].wid, 'a device file is an all-pages export with wid and pos');
  // a skipped part is left out of encode, and isn't null to a reader
  const L = A.ledger(), local = A.readLocal();
  const P = Array.from(local.pages.values()).find(p => p.all.length);
  P.all[0].parts.data.skipped = true;
  const enc = Merge.encode(L, local, { dev: A.dev, name: A.name, at: A.now(), seq: 1 }).obj;
  const allPages = [enc].concat((enc.pages || []).filter(p => !p.main));
  const inst = allPages.flatMap(p => p.instances).find(i => i.wid === P.all[0].wid);
  ok(inst && !('data' in inst) && !inst.v.data, 'a part this device couldn’t read is left out of its file (no value, no version)');
  const dec = Merge.decode(Object.assign({}, enc, { sync: Object.assign({}, enc.sync) }), H);
  const pw = Array.from(dec.peer.pages.values()).map(p => p.wins.get(P.all[0].wid)).find(Boolean);
  ok(pw && !pw.parts.data, 'and a reader sees no version of it, not an empty one');
  // a placeholder with a closed empty window isn't stamped
  const D = new Device('desk');
  const db = D.ids()[0];
  D.addWindow(db, W.TIMER); D.resetWin(db, `${W.TIMER}:1`); D.openWin(db, `${W.TIMER}:1`, false);
  const L0 = D.ledger(), st = Merge.stamp(L0, D.readLocal(), { dev: D.dev, now: D.now(), ctr: 0, maxSeen: 0 });
  ok(Object.keys(st.ledger.mine).length === 0 && st.stamped === 0, 'the untouched placeholder (even with a Timer opened and closed, empty) is never stamped');
  const D1 = new Device('desk1', { first: 'Page 1' }), d1b = D1.ids()[0];
  D1.addWindow(d1b, W.TIMER); D1.resetWin(d1b, `${W.TIMER}:1`); D1.openWin(d1b, `${W.TIMER}:1`, false);
  const st1 = Merge.stamp(D1.ledger(), D1.readLocal(), { dev: D1.dev, now: D1.now(), ctr: 0, maxSeen: 0 });
  ok(D1.boardOf(d1b).name === 'Page 1' && Object.keys(st1.ledger.mine).length === 0 && st1.stamped === 0, 'nor is a new device’s untouched “Page 1”');
  // An empty folder: a new device with only "Page 1" sends none of it.
  const F1 = new Folder('Room 15'), D2 = new Device('desk2', { first: 'Page 1' });
  D2.linkTo(F1); D2.round();
  const f2 = F1.files.get(D2.fileName());
  ok(D2.mode === null && (!f2 || !/"Page 1"/.test(f2)) && D2.ids().length === 1 && D2.boardOf(D2.ids()[0]).name === 'Page 1', 'an empty folder: a new device keeps its “Page 1” and sends none of it');
  // A new board's welcome (settings.welcome): its "Page 1" with a Size, shape, and color chosen on the welcome, and no
  // window, is untouched while the welcome is open or synced; once done (or on a device from before), it is the teacher's.
  const COLOR = '#fde68a';
  const welcomed = (name, welcome) => {
    const d = new Device(name, { first: 'Page 1' }), b = d.ids()[0], v = clone(d.boardOf(b));
    Object.assign(v, { scale: 2, shape: 'free', layout: H.canvasFor(2), background: { color: COLOR, pattern: 'none' } });
    d.put(`board:${b}`, 'board', v);
    if (welcome) d.put('settings', 'settings', Object.assign({}, d.settings, { welcome }));
    return d;
  };
  for (const [welcome, want] of [['open', 0], ['synced', 0], ['seeded', 0], ['done', 1], [undefined, 1]]) {
    const d = welcomed('wel' + (welcome || 'none'), welcome);
    const stw = Merge.stamp(d.ledger(), d.readLocal(), { dev: d.dev, now: d.now(), ctr: 0, maxSeen: 0 });
    ok(Object.keys(stw.ledger.mine).length === want, `a “Page 1” at Size 2, shape free, with a color, and the welcome ${welcome ? `“${welcome}”` : 'never there'}: ${want ? 'stamped, as the teacher’s own' : 'never stamped'}`);
  }
  const F3 = new Folder('Room 16'), O3 = new Device('other16', { first: 'Page 1' }), o3 = O3.addPage('Science');
  O3.addWindow(o3, W.NOTES); O3.linkTo(F3); O3.round();
  const D3 = welcomed('welcome16', 'open');
  D3.linkTo(F3); D3.round(); D3.deliver(O3); D3.round(); D3.round();
  const uids3 = D3.ids().map(b => D3.boardOf(b).uid), sci = O3.boardOf(o3).uid;
  ok(D3.mode === null && uids3.length === 1 && uids3[0] === sci && !Array.from(F3.files.values()).some(t => t.includes(COLOR)),
    `with the welcome open, linking to a folder with a board takes it whole: its own page goes, and no file names a page with its color (${uids3.join()})`);
  // wid defaults and de-duplication
  const E = new Device('wids', { pages: false }); E.addPage('X');
  const eb = E.ids()[0];
  E.put(`inst:${eb}:notes:1`, 'inst', { widgetId: 'notes', n: 1, open: true, rect: { x: 1, y: 1, w: 300, h: 200 }, z: 1, createdAt: 1000 });
  E.put(`inst:${eb}:notes:2`, 'inst', { widgetId: 'notes', n: 2, open: true, rect: { x: 1, y: 1, w: 300, h: 200 }, z: 1, createdAt: 1000 });
  E.put(`inst:${eb}:notes:3`, 'inst', { widgetId: 'notes', n: 3, open: true, rect: { x: 1, y: 1, w: 300, h: 200 }, z: 1, createdAt: 5, wid: 'notes@1000' });
  const el = E.readLocal(), es = Merge.stamp(E.ledger(), el, { dev: E.dev, now: E.now(), ctr: 0, maxSeen: 0 });
  const wids = ['notes:1', 'notes:2', 'notes:3'].map(k => (es.fixes.find(f => f.key === `inst:${eb}:${k}`) || { value: E.recs.get(`inst:${eb}:${k}`).value }).value.wid);
  ok(same(wids, ['notes@1000.2', 'notes@1000.3', 'notes@1000']), `a window without wid gets <widget>@<createdAt>, then .2, .3 (${wids.join(', ')})`);
  // copy ids are the same from the author and from a fallback device
  const vA = { by: 'aaaaaaaaaaaa', vv: { aaaaaaaaaaaa: 5, bbbbbbbbbbbb: 3 } };
  ok(Merge.copyWid('notes@1', vA) === Merge.copyWid('notes@1', JSON.parse(JSON.stringify(vA))), 'a copy’s id depends only on the window and the version, on every device');
  // patchSettings: set operations
  const s0 = { boards: [1, 2, 3], deletedBoards: [4], deletedAt: { 4: 10 }, lastBoard: 4, theme: 'dark' };
  const s1 = Merge.patchSettings(s0, { set: { theme: 'light' }, gone: [['add', 2, 99], ['remove', 4]] });
  ok(same(s1.deletedBoards, [2]) && same(s1.deletedAt, { 2: 99 }) && same(s1.boards, [1, 3]) && s1.theme === 'light', 'a settings patch adds and removes deleted pages as set operations');
  const s2 = Merge.patchSettings(Object.assign({}, s0, { boards: [3, 1, 2, 5] }), { order: { 1: [1, 'a'], 2: [2, 'b'], 3: [0.5, 'c'] } });
  ok(same(s2.boards, [3, 1, 2, 5]), 'the order is rebuilt from pos, with pages the patch doesn’t know kept after');
}

// ---------------------------------------------------------------------
// 2a. Ids no window, page, or device can have: the name of something every object has, and anything but text
// ---------------------------------------------------------------------
function ids() {
  console.log('\nIds no window, page, or device can have');
  const names = Object.getOwnPropertyNames(Object.prototype);
  const made = ['notes@1762713600000', 'notes@1762713600000.2', 'notes@1762713600000~a1b2c3', 'youtube-player@1794460416170.image', 'my-image@078e7b016699294cb70daee5'];
  ok(names.every(n => !Merge.WID_RE.test(n) && !H.UID_RE.test(n)) && made.every(w => Merge.WID_RE.test(w)) && ['7c1e0f52-3b7a-4c55-9d0e-1f2a3b4c5d6e', 'laptopxxxxxx-1-mhr2k3', Merge.PIN_UID].every(u => H.UID_RE.test(u)),
    'the name of something every object has is never a window’s id or a page’s, and every id 21Board makes is one');
  // A device's file with one of them in it, from this release and from the one before, beside two devices on this one.
  // (each spoils one thing in the file the home device wrote: pg is the page all three have, own its own new page)
  const V = o => clone(o.instances[0] ? o.instances[0].v.exists : o.board.v.exists);
  const kinds = {
    'a window named __proto__': (o, pg) => { pg.instances[0].wid = '__proto__'; },
    'a window named constructor': (o, pg) => { pg.instances[0].wid = 'constructor'; },
    'a window whose id is a list': (o, pg) => { pg.instances[0].wid = [pg.instances[0].wid]; },
    'a window on a new page named __proto__': (o, pg, own) => { own.instances[0].wid = '__proto__'; },
    'a page named toString': (o, pg, own) => { own.board.uid = 'toString'; },
    'a page whose id is a list': (o, pg) => { pg.board.uid = [pg.board.uid]; },
    'a pin named valueOf': o => { o.pinned.instances[0].wid = 'valueOf'; },
    'a pin whose id is a list': o => { o.pinned.instances[0].wid = [o.pinned.instances[0].wid]; },
    'a deleted page named toString': (o, pg) => { o.sync.gone.pages.push({ uid: 'toString', exists: V(pg), cover: {} }); },
    'deletions whose ids are lists': (o, pg, own) => { o.sync.gone.pages.push({ uid: [pg.board.uid], exists: V(pg), cover: {} }); o.sync.gone.windows.push({ page: [pg.board.uid], wid: [pg.instances[0].wid], exists: V(pg), cover: {} }); },
    'a deletion that covers __proto__': (o, pg) => { o.sync.gone.windows.push({ page: pg.board.uid, wid: 'notes@5', exists: V(pg), cover: JSON.parse(`{"__proto__":${JSON.stringify(V(pg)[1])}}`) }); },
    'a version by “constructor”': (o, pg) => { pg.instances[0].v.data = ['constructor', { constructor: 9e15 }, 1]; }
  };
  const units = d => d.liveWins().map(([b, , v]) => `${d.boardOf(b).uid} ${v.wid}`).concat(d.ids().map(b => d.boardOf(b).uid), d.pinList().map(v => v.wid)).sort();
  for (const [rel, M] of [['this release', null], ['2026.12.28-2', Merge28]]) for (const [what, spoil] of Object.entries(kinds)) block(() => {
    const { A, B, C, b, ik, folder } = pair(3, undefined, M ? { 2: M } : {}), uid = A.boardOf(b).uid;
    const meet = (k, ...ds) => { for (let i = 0; i < k; i++) { for (const d of ds) { for (const o of [A, B, C]) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; } };
    A.pinWin(b, A.addWindow(b, W.NOTES), 'Period 1'); meet(3, A, B, C);
    // The home device adds a page with a note, and moves the note all three have. Its file then has the id.
    const own = C.addPage('Home'); C.addWindow(own, W.NOTES); C.moveWin(bOf(C, uid), ikOf(C, uid, A.winVal(b, ik).wid)); C.round();
    const was = units(A), good = folder.files.get(C.fileName()), o = JSON.parse(good), pages = [o].concat((o.pages || []).filter(p => !p.main));
    spoil(o, pages.find(p => p.board.uid === uid), pages.find(p => p.board.uid === C.boardOf(own).uid));
    folder.files.set(C.fileName(), JSON.stringify(o));
    meet(3, A, B);
    const counts = [units(A).length, units(B).length];
    // The two go on: a note typed on each reaches the other, and each round adds nothing more of the file's.
    A.type(b, ik); const typed = B.addWindow(bOf(B, uid), W.NOTES); meet(3, A, B);
    const has = units(A), kept = was.every(u => has.includes(u)), agree = A.canon() === B.canon() && !A.pending() && !B.pending();
    const seen = dataOf(A, uid, B.winVal(bOf(B, uid), typed).wid), steady = has.length === counts[0] + 1 && counts[0] === counts[1];
    // The home device's own file, whole again: all three agree, and its page is on each.
    C.editPage(own, 'name'); folder.files.set(C.fileName(), good); meet(4, A, B, C);
    const all = A.canon() === B.canon() && A.canon() === C.canon() && units(A).length === was.length + 3;
    ok(kept && agree && !!seen && steady && all, `${what}, in a file from ${rel}: left out, two other devices agree and go on, and nothing is deleted (${JSON.stringify({ kept, agree, typed: !!seen, steady, all, counts })})`);
  });
  // A board that has such ids, as an import on the release before could leave it: that device was stuck. Updated, or on this
  // release from the start, it gives each a new id, and everything on it reaches the others, one of them on the release before.
  const spoiled = C => {
    const b = C.addPage('Room 12'), k1 = C.addWindow(b, W.NOTES), k2 = C.addWindow(b, W.NOTES), k3 = C.addWindow(b, W.NOTES), pin = C.pinWin(b, k3, 'Class list');
    const own = C.addPage('Lab'), k4 = C.addWindow(own, W.NOTES);
    const put = (key, type, x) => C.put(key, type, Object.assign(clone(C.recs.get(key).value), x), { quiet: true });
    put(`inst:${b}:${k1}`, 'inst', { wid: '__proto__' }); put(`inst:${b}:${k2}`, 'inst', { wid: 'constructor' }); put(`board:${own}`, 'board', { uid: 'toString' }); put(`pin:${C.pinRecs(pin).ik}`, 'pin', { wid: 'valueOf' });
    return [`data:${b}:${k1}`, `data:${b}:${k2}`, `data:${own}:${k4}`, `pdata:${C.pinRecs('valueOf').ik}`].map(k => C.shownValue(k));
  };
  const texts = d => Array.from(d.recs.values()).filter(r => /^p?data:/.test(r.key)).map(r => token(r.value)).filter(Boolean);
  for (const M of [null, Merge28]) block(() => {
    const { A, B, C, devs, sync } = pair(3, undefined, Object.assign({ 1: Merge28 }, M ? { 2: M } : {})), what = spoiled(C);
    let stuck = '';
    if (M) { try { C.round(); } catch (e) { stuck = e.name; } A.round(); asRel(C, null); }
    sync(4);
    const once = devs.map(d => what.map(t => texts(d).filter(x => x === t).length).join('')), bad = C.liveWins().map(([, , v]) => v.wid).concat(C.pinList().map(v => v.wid), C.ids().map(x => C.boardOf(x).uid)).filter(x => names.includes(x));
    ok((!M || stuck === 'TypeError') && once.every(x => x === '1111') && !bad.length && A.canon() === C.canon() && A.canon() === B.canon() && !C.pending(),
      `a board with such ids ${M ? 'that 2026.12.28-2 couldn’t sync, once updated' : 'on this release'}: each gets a new one, and its notes, page, and pin are on every device once (${JSON.stringify({ stuck, once, bad })})`);
  });
  // A window with such an id that two devices on the release before both took from a file, with its page: the first to
  // update gives it a new id. Its note stays on both all along, and they agree once both are updated.
  block(() => {
    const { A, B, C, folder } = pair(3, undefined, { 0: Merge28, 1: Merge28, 2: Merge28 });
    const meet = (k, ...ds) => { for (let i = 0; i < k; i++) { for (const d of ds) { for (const o of [A, B, C]) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; } };
    const own = C.addPage('Home'), k = C.addWindow(own, W.NOTES), text = C.shownValue(`data:${own}:${k}`), wid = C.winVal(own, k).wid, uid = C.boardOf(own).uid; C.round();
    folder.files.set(C.fileName(), folder.files.get(C.fileName()).split(`"${wid}"`).join('"constructor"'));
    meet(2, A, B);
    const named = d => winsOf(d, uid).some(v => v.wid === 'constructor'), took = named(A) && named(B), has = () => [A, B].map(d => texts(d).filter(x => x === text).length).join('');
    asRel(A, null); const steps = [has()];
    for (let i = 0; i < 3; i++) { meet(1, A, B); steps.push(has()); }
    asRel(B, null); meet(3, A, B); steps.push(has());
    ok(took && steps.every(x => x === '11') && A.canon() === B.canon() && !named(A) && !named(B),
      `a window named constructor on two devices, one updated before the other: its note stays on both, once (${JSON.stringify({ took, steps })})`);
  });
}

// ---------------------------------------------------------------------
// 2b. Pictures in windows (2026.11.18-15): each kept once in the folder's Photos, the device files only name them
// ---------------------------------------------------------------------
// A picture as a widget holds it: a base64 data: URL of n bytes, with the first bytes of its type (and noise after).
function picBytes(type, n, seed) {
  const head = { jpeg: [0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1], png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13],
    gif: Array.from(Buffer.from('GIF89a')).concat([1, 0, 1, 0, 0x80, 0]), webp: Array.from(Buffer.from('RIFF')).concat([0, 0, 0, 0]).concat(Array.from(Buffer.from('WEBPVP8X'))),
    avif: [0, 0, 0, 28].concat(Array.from(Buffer.from('ftypavif')), [0, 0, 0, 0], Array.from(Buffer.from('avifmif1miaf'))),
    heic: [0, 0, 0, 24].concat(Array.from(Buffer.from('ftypheic')), [0, 0, 0, 0], Array.from(Buffer.from('mif1heic'))) }[type];
  const b = Buffer.alloc(n);
  Buffer.from(head).copy(b);
  let x = seed || 1;
  for (let i = head.length; i < n; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; b[i] = x >>> 24; }
  return b;
}
const picURL = (type, n, seed, as = type) => `data:image/${as};base64,` + picBytes(type, n, seed).toString('base64');
const fileOf = d => JSON.parse(d.folder.files.get(d.fileName()));
const instsOf = obj => [obj].concat((obj.pages || []).filter(x => !x.main)).flatMap(p => p.instances || []);
const bigURL = text => /"data:[^"]{32768,}"/.test(text);
// The labeled copies a device shows: { wid, copyOf, data }.
const copiesOfD = d => d.liveWins().filter(([, , v]) => v.copyOf).map(([b, ik, v]) => ({ wid: v.wid, copyOf: v.copyOf, data: (d.recs.get(`data:${b}:${ik}`) || {}).value }));

function pictures() {
  console.log('\nPictures in windows: kept once in Photos, named by the device files');
  if (typeof Merge.picType !== 'function') { ok(false, 'Merge.picType: which content goes to Photos'); return; }
  block(() => {
    const T = Merge.picType;
    const jpg = picURL('jpeg', 40000, 1);
    ok(T(jpg) === 'jpeg' && T(picURL('png', 30000, 2)) === 'png' && T(picURL('gif', 30000, 3)) === 'gif' && T(picURL('webp', 30000, 4)) === 'webp' && T(picURL('avif', 30000, 5)) === 'avif',
      'a JPEG, PNG, GIF, WebP or AVIF data URL of 32,768 characters or more goes to Photos');
    ok(T(picURL('jpeg', 20000, 1)) === '' && T(picURL('png', 30000, 2, 'jpeg')) === '' && T(picURL('heic', 30000, 6, 'avif')) === '' && T('data:text/plain;base64,' + picBytes('jpeg', 40000, 1).toString('base64')) === '' &&
      T(jpg.slice(0, 1000) + '\n' + jpg.slice(1000)) === '' && T(jpg.slice(0, -2) + 'B=') === '' && T(123) === '' && T('x'.repeat(40000)) === '',
      'one under 32,768 characters, of a type its bytes aren’t, a HEIC, not a picture, not plain base64 or not as an encoder writes it, stays in the file');
  });
  block(() => {
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    const jpg = picURL('jpeg', 60000, 11), gif = picURL('gif', 30000, 12), icon = picURL('png', 3000, 13);
    const i1 = A.addWindow(b, 'image'), i2 = A.addWindow(b, 'image'), i3 = A.addWindow(b, 'image');
    A.put(`data:${b}:${i1}`, 'data', { src: jpg, w: 400, h: 300, name: 'Volcano.jpg', bytes: 60000 });
    A.put(`data:${b}:${i2}`, 'data', { src: gif, w: 1, h: 1, name: 'Spin.gif', bytes: 30000 });
    A.put(`data:${b}:${i3}`, 'data', { src: icon, w: 16, h: 16, name: 'Icon.png', bytes: 3000 });
    A.put(`conf:${b}:${i2}`, 'conf', { fit: 'fill' });
    const w1 = A.winVal(b, i1).wid, w2 = A.winVal(b, i2).wid, w3 = A.winVal(b, i3).wid;
    sync();
    const text = A.folder.files.get(A.fileName()), obj = JSON.parse(text), ins = instsOf(obj);
    const f1 = ins.find(i => i.wid === w1), f2 = ins.find(i => i.wid === w2), f3 = ins.find(i => i.wid === w3);
    const ref = i => i && i.data && i.data.src && i.data.src.b21photo;
    ok(!bigURL(text) && /^[0-9a-f]{32}\.jpg$/.test(ref(f1) || '') && /^[0-9a-f]{32}\.gif$/.test(ref(f2) || '') && PICS.get(ref(f1)) === jpg && PICS.get(ref(f2)) === gif,
      `the device file names each picture in Photos (<SHA-256>.jpg, .gif) and holds none (${ref(f1)}, ${ref(f2)})`);
    ok(f3 && f3.data.src === icon && !(f3.vh && f3.vh.data), 'a picture under 32,768 characters stays in the file, as before');
    const local = A.readLocal(), W1 = local.pages.get(uid).wins.get(w1);
    ok(f1.vh && f1.vh.data === W1.parts.data.h && f1.data.name === 'Volcano.jpg' && f1.data.w === 400, 'beside the name, the file gives the content’s fingerprint with the picture in it (vh.data); the other fields stay');
    ok(obj.formatVersion === 2 && obj.sync.v === 2, `a file that names pictures is formatVersion 2, sync.v 2 (${obj.formatVersion}, ${obj.sync.v})`);
    ok(text.length < 20000, `the file stays small: ${text.length} characters for a board with ${jpg.length + gif.length} characters of pictures`);
    ok(dataOf(B, uid, w1).src === jpg && dataOf(B, uid, w2).src === gif && dataOf(B, uid, w2).name === 'Spin.gif' && dataOf(B, uid, w3).src === icon,
      'the other device gets each picture whole, from Photos, with its other fields');
    const fB = instsOf(fileOf(B));
    ok(ref(fB.find(i => i.wid === w1)) === ref(f1) && ref(fB.find(i => i.wid === w2)) === ref(f2), 'and its own file names the same pictures');
    const lB = B.readLocal().pages.get(uid).wins.get(w1).parts.data;
    const mA = A.link.mines.get(uid).w[w1].p.data, mB = B.link.mines.get(uid).w[w1].p.data;
    ok(lB.h === W1.parts.data.h && same(mA.v, mB.v) && !mB.pending, 'a reference and the picture it stands for are one version, the same on both devices (no clash)');
    const wa = A.writes, wb = B.writes;
    sync(2);
    ok(A.writes === wa && B.writes === wb, `nobody writes again (${A.writes - wa}, ${B.writes - wb})`);
    // The same picture put in the same window on both devices before they synced: equal values, no clash, no copy.
    const pic2 = picURL('jpeg', 45000, 21), same2 = { src: pic2, w: 400, h: 300, name: 'Same.jpg', bytes: 45000 };
    A.put(`data:${b}:${i1}`, 'data', same2); NOW += 1000; A.round();
    const bb = bOf(B, uid), bi1 = ikOf(B, uid, w1);
    B.put(`data:${bb}:${bi1}`, 'data', same2); NOW += 1000; B.round();
    sync(2);
    ok(dataOf(A, uid, w1).src === pic2 && dataOf(B, uid, w1).src === pic2 && !copiesOfD(A).length && !copiesOfD(B).length && !(B.link.mines.get(uid).w[w1].p.data.pending || []).length,
      'the same picture chosen on both devices: one version, no copy');
  });
  block(() => {
    // The Player's picture, one field down (picture.src): named in Photos and filled in the same way.
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    const jpg = picURL('jpeg', 50000, 41), icon = picURL('png', 3000, 42);
    const i1 = A.addWindow(b, 'youtube-player'), i2 = A.addWindow(b, 'youtube-player');
    A.put(`data:${b}:${i1}`, 'data', { videoId: null, videoUrl: '', picture: { src: jpg, w: 400, h: 300, name: 'Lake.jpg', bytes: 50000 }, history: [] });
    A.put(`data:${b}:${i2}`, 'data', { videoId: null, videoUrl: '', picture: { src: icon, w: 16, h: 16, name: '', bytes: 3000 }, history: [] });
    const w1 = A.winVal(b, i1).wid, w2 = A.winVal(b, i2).wid;
    sync();
    const text = A.folder.files.get(A.fileName()), ins = instsOf(JSON.parse(text)), f1 = ins.find(i => i.wid === w1), f2 = ins.find(i => i.wid === w2);
    const ref = i => i && i.data && i.data.picture && i.data.picture.src && i.data.picture.src.b21photo;
    ok(!bigURL(text) && /^[0-9a-f]{32}\.jpg$/.test(ref(f1) || '') && PICS.get(ref(f1)) === jpg && f1.data.picture.name === 'Lake.jpg' && f1.vh && f1.vh.data && f2.data.picture.src === icon,
      `a Player’s picture is named in Photos too, with the fingerprint beside it; one under 32,768 characters stays in the file (${ref(f1)})`);
    ok(dataOf(B, uid, w1).picture.src === jpg && dataOf(B, uid, w1).picture.name === 'Lake.jpg' && dataOf(B, uid, w2).picture.src === icon, 'the other device gets it whole');
    const wa = A.writes, wb = B.writes; sync(2);
    ok(A.canon() === B.canon() && A.writes === wa && B.writes === wb, 'and the devices agree, with nothing written again');
  });
  block(() => {
    // A picture still on its way: the device file arrives before the picture.
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    const old = picURL('jpeg', 50000, 31), next = picURL('jpeg', 52000, 32), fresh = picURL('png', 40000, 33), oldRef = picOf(old);
    const i1 = A.addWindow(b, 'image');
    A.put(`data:${b}:${i1}`, 'data', { src: old, w: 400, h: 300, name: 'Old.jpg', bytes: 50000 });
    const w1 = A.winVal(b, i1).wid;
    sync();
    ok(dataOf(B, uid, w1).src === old, 'set up: the smartboard shows the picture');
    A.put(`data:${b}:${i1}`, 'data', { src: next, w: 400, h: 300, name: 'Next.jpg', bytes: 52000 });
    const i2 = A.addWindow(b, 'image');
    A.put(`data:${b}:${i2}`, 'data', { src: fresh, w: 400, h: 300, name: 'New.png', bytes: 40000 });
    const w2 = A.winVal(b, i2).wid;
    NOW += 1000; A.round();
    const refs = instsOf(fileOf(A)).map(i => i.data && i.data.src && i.data.src.b21photo).filter(Boolean);
    B.picMiss = new Set(refs);
    const bw = B.writes;
    B.deliver(A); const p1 = B.round();
    const kept = B.recs.get(`data:${bOf(B, uid)}:${ikOf(B, uid, w1)}`);
    ok(kept && kept.value.src === old && !ikOf(B, uid, w2), 'pictures not here yet: a window the smartboard has keeps its picture, and a new one waits');
    ok(p1 && p1.summary.held > 0, `the round says it held something back (${p1 && p1.summary.held}), so the next look runs another`);
    const fB = instsOf(fileOf(B));
    ok(!fB.some(i => i.wid === w2) && (fB.find(i => i.wid === w1).data.src || {}).b21photo === oldRef, 'its own file still names the picture it shows, and not the new window');
    const v1 = JSON.stringify(B.link.mines.get(uid).w[w1].p.data), bw1 = B.writes;
    NOW += 1000; B.round(); NOW += 1000; B.round();
    ok(B.recs.get(`data:${bOf(B, uid)}:${ikOf(B, uid, w1)}`).value.src === old && JSON.stringify(B.link.mines.get(uid).w[w1].p.data) === v1 && B.writes === bw1,
      `rounds while it waits never empty the window, nor stamp it as changed here, nor write (${B.writes - bw} writes in all)`);
    // A picture in Photos that isn't the one named (its bytes don't give the content's fingerprint): held too.
    B.picMiss = new Set();
    const realNext = PICS.get(refs[0]);
    PICS.set(refs[0], picURL('jpeg', 52000, 99));
    NOW += 1000; B.round();
    ok(B.recs.get(`data:${bOf(B, uid)}:${ikOf(B, uid, w1)}`).value.src === old, 'a picture that doesn’t match what the file says is never used');
    PICS.set(refs[0], realNext);
    NOW += 1000; B.round();
    ok(dataOf(B, uid, w1).src === next && dataOf(B, uid, w2).src === fresh, 'once the pictures are here, both windows fill in');
    sync(2);
    const wa = A.writes, wb = B.writes; sync(2);
    ok(A.canon() === B.canon() && A.writes === wa && B.writes === wb, 'and the devices agree, with nothing written again');
    // Changed here while the picture was on its way: this device's change wins, as any later change.
    const later = picURL('jpeg', 41000, 41), mine = picURL('jpeg', 42000, 42);
    A.put(`data:${b}:${i1}`, 'data', { src: later, w: 1, h: 1, name: 'Later.jpg', bytes: 41000 }); NOW += 1000; A.round();
    const r2 = instsOf(fileOf(A)).find(i => i.wid === w1).data.src.b21photo;
    B.picMiss = new Set([r2]); B.deliver(A); NOW += 1000; B.round();
    B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, w1)}`, 'data', { src: mine, w: 1, h: 1, name: 'Mine.jpg', bytes: 42000 }); NOW += 1000; B.round();
    B.picMiss = new Set(); sync(3);
    ok(dataOf(A, uid, w1).src === mine && dataOf(B, uid, w1).src === mine, 'a picture chosen here while another was on its way: the later one wins on both');
  });
  block(() => {
    // Content whose clashes are kept as copies (not "later"), with a picture in it: the copy has its picture, once here.
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid, ik = A.addWindow(b, W.NOTES), wid = A.winVal(b, ik).wid;
    sync();
    const pa = picURL('png', 40000, 51), pb = picURL('png', 40000, 52);
    A.put(`data:${b}:${ik}`, 'data', { text: 'from A', img: pa }); NOW += 1000; A.round();
    B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, wid)}`, 'data', { text: 'from B', img: pb }); NOW += 1000; B.round();
    const rb = instsOf(fileOf(B)).find(i => i.wid === wid).data.img.b21photo;
    A.picMiss = new Set([rb]);
    A.deliver(B); A.round(); B.deliver(A); B.round();
    A.picMiss = new Set(); sync(3);
    const cps = d => copiesOfD(d).filter(c => c.copyOf.wid === wid);
    const all = d => [dataOf(d, uid, wid)].concat(cps(d).map(c => c.data)).filter(Boolean);
    const imgs = d => all(d).map(x => x.img).sort().join('|');
    ok(cps(A).length === 1 && cps(B).length === 1 && imgs(A) === [pa, pb].sort().join('|') && imgs(B) === imgs(A), 'a clash on content with pictures: both kept, the copy with its picture whole, on both devices');
    const f = instsOf(fileOf(A));
    ok(!bigURL(A.folder.files.get(A.fileName())) && f.filter(i => i.data && i.data.img && i.data.img.b21photo).length === 2, 'and the files name both pictures');
  });
  block(() => {
    // Reading: a reference counts only in a file of sync.v 2, with the content's fingerprint.
    const { A, b, sync } = pair();
    const ik = A.addWindow(b, 'image'), wid = A.winVal(b, ik).wid, pic = picURL('jpeg', 40000, 61);
    A.put(`data:${b}:${ik}`, 'data', { src: pic, w: 1, h: 1, name: 'p.jpg', bytes: 40000 }); NOW += 1000; A.round(); sync(1);
    const obj = fileOf(A), uid = A.boardOf(b).uid;
    const win = o => { const r = Merge.decode(o, H); const p = r && r.peer && r.peer.pages.get(uid); return { r, w: p && p.wins.get(wid) }; };
    const at = o => instsOf(o).find(i => i.wid === wid);
    const good = win(obj);
    ok(good.w && good.w.parts.data && good.w.parts.data.h === at(obj).vh.data, 'a reference is read with the fingerprint the file gives');
    const noVh = clone(obj); delete at(noVh).vh.data;
    const r1 = win(noVh);
    ok(r1.w === undefined && r1.r.skipped.some(x => /window/.test(x)), 'a reference without its fingerprint: the window is skipped, never read as an empty picture');
    const badName = clone(obj); at(badName).data.src = { b21photo: '../a.jpg' };
    ok(win(badName).w === undefined, 'nor is a reference whose name isn’t a plain fingerprint');
    const v1 = clone(obj); v1.sync.v = 1; v1.formatVersion = 1;
    const r3 = win(v1);
    ok(r3.w && r3.w.parts.data && r3.w.parts.data.h !== at(obj).vh.data, 'in a file of sync.v 1 there are no references: content is read as it is');
    const noRef = clone(obj); at(noRef).data.src = pic.slice(0, 100);
    const r4 = win(noRef);
    ok(r4.w && r4.w.parts.data.h !== at(obj).vh.data, 'a fingerprint (vh.data) with no reference beside it is ignored');
  });
  block(() => {
    // A device still on 2026.11.18-12 in the folder.
    rnd = seeded(42); NOW = Date.UTC(2026, 10, 2, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const folder = new Folder('Room 9'), N = new Device('new'), O = new Device('old');
    asRel(O, MergeOld, 'old');
    const b = N.addPage('Art'), uid = N.boardOf(b).uid, ik = N.addWindow(b, 'image'), wid = N.winVal(b, ik).wid, pic = picURL('jpeg', 40000, 71);
    N.put(`data:${b}:${ik}`, 'data', { src: pic, w: 1, h: 1, name: 'p.jpg', bytes: 40000 });
    N.linkTo(folder); O.deliver(N); O.linkTo(folder);
    for (let i = 0; i < 3; i++) { O.deliver(N); O.round(); N.deliver(O); N.round(); NOW += MIN; }
    const fN = fileOf(N);
    ok(fN.sync.v === 2 && MergeOld.decode(fN, H).newer === true, 'the older release reads this release’s file as a newer 21Board’s: it merges nothing from it (and says Update 21Board)');
    ok(!O.ids().some(x => (O.boardOf(x) || {}).uid === uid), 'so it never shows a reference as content');
    const ob = O.addPage('Old page'), oik = O.addWindow(ob, 'image'), owid = O.winVal(ob, oik).wid, opic = picURL('png', 38000, 72);
    O.put(`data:${ob}:${oik}`, 'data', { src: opic, w: 1, h: 1, name: 'o.png', bytes: 38000 });
    NOW += MIN; O.round(); N.deliver(O); N.round(); NOW += MIN; N.round();
    const oText = O.folder.files.get(O.fileName()), ouid = O.boardOf(ob).uid;
    ok(JSON.parse(oText).sync.v === 1 && oText.includes(opic), 'the older release keeps writing its file with the picture inside');
    ok(dataOf(N, ouid, owid) && dataOf(N, ouid, owid).src === opic, 'this release reads that file’s picture as it is');
    const nIns = instsOf(fileOf(N)).find(i => i.wid === owid);
    ok(nIns && nIns.data.src.b21photo && PICS.get(nIns.data.src.b21photo) === opic, 'and names it in Photos in its own file');
    const mO = (N.link.mines.get(ouid) || { w: {} }).w[owid];
    ok(mO && mO.p.data.v[0] === O.dev, 'with the older device’s version: this release made no change of its own');
    // The older device updates: its next write is a slim file, written once.
    as4(O, false); O.rel = ''; O.H = null;
    const w0 = O.writes; NOW += MIN; O.round(); NOW += MIN; O.round();
    const oNew = O.folder.files.get(O.fileName());
    ok(O.writes - w0 === 1 && JSON.parse(oNew).sync.v === 2 && !bigURL(oNew), `updated, its first round writes a slim file, then nothing (${O.writes - w0} write)`);
    const nw = N.writes; N.deliver(O); N.round(); NOW += MIN; N.round();
    ok(N.writes === nw && dataOf(N, ouid, owid).src === opic, 'for the other device that is no change');
  });
  block(() => {
    // A device file names no picture: formatVersion 1, as any export.
    const { A } = pair();
    const obj = fileOf(A);
    ok(obj.formatVersion === 1 && obj.sync.v === 2 && !instsOf(obj).some(i => i.vh && i.vh.data), 'a file that names no picture stays formatVersion 1 (an older 21Board’s Import still opens it); its sync.v is 2');
  });
}

// ---------------------------------------------------------------------
// 2c. PDFs in Player windows: kept once in Photos as <hash>.pdf, as a picture is
// ---------------------------------------------------------------------
// A PDF of n bytes as the Player keeps it: a base64 data: URL, starting %PDF- (and noise after).
const pdfURL = (n, seed, as = 'application/pdf') => {
  const b = picBytes('png', n, seed);
  Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'latin1').copy(b);
  return `data:${as};base64,` + b.toString('base64');
};

function pdfs() {
  console.log('\nPDFs in Player windows: kept once in Photos, named by the device files');
  if (typeof Merge.picType !== 'function') { ok(false, 'Merge.picType: which content goes to Photos'); return; }
  block(() => {
    const T = Merge.picType;
    ok(T(pdfURL(40000, 1)) === 'pdf' && Merge.sniff(Uint8Array.from(Buffer.from('%PDF-1.4\n%abcdefgh'))) === 'pdf' && Merge.PIC_FILE_RE.test('0123456789abcdef0123456789abcdef.pdf') && Merge.PIC_EXT.pdf === 'pdf',
      'a PDF data URL of 32,768 characters or more goes to Photos, as <SHA-256>.pdf');
    ok(T(pdfURL(20000, 1)) === '' && T('data:application/pdf;base64,' + picBytes('png', 40000, 2).toString('base64')) === '' && T(pdfURL(40000, 3, 'image/png')) === '' && T(pdfURL(40000, 4, 'application/x-pdf')) === '',
      'one under 32,768 characters, a PNG called a PDF, a PDF called a PNG, or another type stays in the file');
    const edge = n => T('data:application/pdf;base64,' + Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(n - 9, 0x41)]).toString('base64'));
    ok(edge(11999976) === 'pdf' && edge(11999977) === '', 'a PDF of 11,999,976 bytes goes to Photos; one byte more stays in the file, under 16,000,000 characters as a picture');
  });
  block(() => {
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid;
    const src = pdfURL(60000, 51), name = 'Water cycle.pdf';
    const i1 = A.addWindow(b, 'youtube-player'), i2 = A.addWindow(b, 'youtube-player');
    A.put(`data:${b}:${i1}`, 'data', { videoId: null, videoUrl: '', pdf: { src, name, bytes: 60000, pages: 3, w: 612, h: 792 }, history: [] });
    A.put(`data:${b}:${i2}`, 'data', { videoId: null, videoUrl: '', pdf: { name: 'Big scan.pdf', bytes: 10485761, pages: 40, w: 612, h: 792 }, history: [] });
    A.put(`conf:${b}:${i1}`, 'conf', { page: 2 });
    const w1 = A.winVal(b, i1).wid, w2 = A.winVal(b, i2).wid;
    sync();
    const text = A.folder.files.get(A.fileName()), ins = instsOf(JSON.parse(text)), f1 = ins.find(i => i.wid === w1), f2 = ins.find(i => i.wid === w2);
    const ref = i => i && i.data && i.data.pdf && i.data.pdf.src && i.data.pdf.src.b21photo;
    ok(!bigURL(text) && /^[0-9a-f]{32}\.pdf$/.test(ref(f1) || '') && PICS.get(ref(f1)) === src && f1.data.pdf.name === name && f1.data.pdf.pages === 3 && f1.vh && f1.vh.data,
      `the device file names the PDF in Photos (<SHA-256>.pdf), with its other fields and the fingerprint beside it (${ref(f1)})`);
    ok(dataOf(B, uid, w1).pdf.src === src && dataOf(B, uid, w1).pdf.name === name && dataOf(B, uid, w1).pdf.w === 612, 'the other device gets the PDF whole');
    const big = dataOf(B, uid, w2);
    ok(f2 && !('src' in f2.data.pdf) && big && big.pdf && !('src' in big.pdf) && big.pdf.name === 'Big scan.pdf' && big.pdf.pages === 40,
      'a PDF over 10 MB, with no src, goes as its name, size, and pages, and nothing else');
    const wa = A.writes, wb = B.writes; sync(2);
    ok(A.canon() === B.canon() && A.writes === wa && B.writes === wb, 'the devices agree, with nothing written again');
  });
  block(() => {
    // A device on 2026.12.07-3, before PDFs: it skips a window naming a .pdf and deletes nothing.
    const { A, B, C, b, ik, sync } = pair(3, undefined, { 2: Merge7 });
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const src = pdfURL(50000, 61);
    const i1 = A.addWindow(b, 'youtube-player');
    A.put(`data:${b}:${i1}`, 'data', { videoId: null, videoUrl: '', pdf: { src, name: 'Rain.pdf', bytes: 50000, pages: 2, w: 612, h: 792 }, history: [] });
    const w1 = A.winVal(b, i1).wid;
    NOW += 1000; sync();
    const has = d => (dataOf(d, uid, w1) || {}).pdf;
    ok(has(B) && has(B).src === src && !has(C), `the device on 2026.12.07-3 doesn’t take the PDF’s window (${JSON.stringify(has(C) || null).slice(0, 80)})`);
    const note = 'From the old device';
    C.put(`data:${bOf(C, uid)}:${ikOf(C, uid, W)}`, 'data', { text: note }); LOG.typed.add(note); NOW += 1000; sync(4);
    ok([A, B].every(d => (dataOf(d, uid, W) || {}).text === note && (has(d) || {}).src === src), 'its note reaches the others, and they keep the PDF and its window');
    NOW += 31 * DAY; sync(); NOW += DAY; sync();
    ok([A, B].every(d => (has(d) || {}).src === src) && PICS.has(picOf(src)), 'a month on, the PDF is still on both, and in Photos');
    asRel(C, null); NOW += 1000; sync(4);
    ok((has(C) || {}).src === src && A.canon() === C.canon(), 'once updated, the device takes the PDF whole');
  });
}

// ---------------------------------------------------------------------
// 2d. The teacher's own images (widget id my-image on the pins' page, and b21pics in a window's content)
// ---------------------------------------------------------------------
function ownImages() {
  console.log('\nThe teacher’s own images: files in Photos whatever their size, on the pins’ page');
  const IMG = 'my-image', id = imageId, put = putImage, sv = d => fileOf(d).sync.v;
  const mine = d => Array.from(d.recs.values()).filter(r => r.key.startsWith(`pin:${IMG}:`)).map(r => ({ wid: r.value.wid, name: r.value.name, src: (d.recs.get('pdata:' + r.key.slice(4)) || { value: {} }).value.src, copyOf: r.value.copyOf || null }));
  const named = d => mine(d).map(x => x.wid.slice(9, 15) + ' ' + x.name).sort().join();
  const imgs = [1, 2, 3, 4].map(i => picURL('webp', i < 4 ? 3000 + i : 40000, 900 + i));
  block(() => {
    const val = { items: [], b21pics: { [id(imgs[0])]: imgs[0] }, icon: imgs[1] }, sl = Merge.slim(val, () => 'f'), whole = Merge.slim({ src: imgs[0] }, () => 'f', true, true);
    ok(sl && sl.val.icon === imgs[1] && sl.val.b21pics[id(imgs[0])].b21photo === 'f' && sl.files.length === 1 && whole && whole.val.src.b21photo === 'f' && !Merge.slim({ src: imgs[0] }, () => 'f'),
      'an image in b21pics goes to Photos whatever its size, and so does Mine’s. Any other small picture stays in the file');
  });
  // (sync.v 4 while the file has an image: an older release would drop the ones its windows show)
  block(() => {
    const { A, b, ik, sync } = pair(), at = [], text = v => { A.put(`data:${b}:${ik}`, 'data', v); LOG.typed.add(v.text); }, look = () => { NOW += 1000; sync(); at.push(sv(A)); };
    const pics = { [id(imgs[0])]: imgs[0] }, P = A.pinWin(b, A.addWindow(b, 'notes'), 'P'); look();
    text({ text: 'a', b21pics: pics }); look(); text({ text: 'b' }); look();
    A.put(`conf:${b}:${ik}`, 'conf', { size: 1, b21pics: pics }); look(); A.del(`conf:${b}:${ik}`); look();
    A.editPin(P, 'c'); const p = Array.from(A.recs.values()).find(r => r.key.startsWith('pdata:')); A.put(p.key, 'pdata', Object.assign({}, p.value, { b21pics: pics })); look(); A.editPin(P, 'd'); look();
    put(A, imgs[0], 'Bus'); look(); A.unpinClosed(`${IMG}@${id(imgs[0])}`); look();
    NOW += 31 * DAY; sync(); NOW += DAY; look();
    ok(at.join() === '3,4,3,4,3,4,3,4,4,3', `a file is sync.v 4 with an image in a window, its settings, a pin, or Mine, or with one deleted from Mine, and 3 with pins only (${at})`);
  });
  // (3 devices, the third on an older release until it's updated)
  block(() => {
    const { A, B, C, b, ik, sync } = pair(3, undefined, { 2: Merge7 }), uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const has = d => winsOf(d, uid).some(v => ((dataOf(d, uid, v.wid) || {}).b21pics || {})[id(imgs[0])] === imgs[0]), typed = d => winsOf(d, uid).some(v => (dataOf(d, uid, v.wid) || {}).text === 'A vote');
    put(A, imgs[0], 'Bus'); put(B, imgs[1], 'Plant');
    A.put(`data:${b}:${ik}`, 'data', { text: 'With an image', b21pics: { [id(imgs[0])]: imgs[0] } }); LOG.typed.add('With an image');
    NOW += 1000; sync(4);
    ok([A, B].every(d => named(d) === named(A) && mine(d).length === 2 && mine(d).every(x => id(x.src || ',') === x.wid.slice(9)) && has(d) && Merge7.decode(fileOf(d), H).newer) && !mine(C).length && !has(C),
      `both devices on this release have both images and the window’s. To the older one their files are a newer 21Board’s, and it takes nothing (${named(A)}; ${named(C) || 'none'})`);
    const fA = fileOf(A), held = JSON.stringify(fA).includes('data:image');
    ok(!held, 'this release’s file names every one in Photos');
    C.put(`data:${bOf(C, uid)}:${ikOf(C, uid, W)}`, 'data', { text: 'A vote' }); LOG.typed.add('A vote'); NOW += 1000; sync(4);
    ok([A, B].every(d => has(d) && typed(d) && mine(d).length === 2), 'a change to that window on the older release reaches the others, and the window’s image stays too');
    asRel(C, null); NOW += 1000; sync(4);
    ok([A, B, C].every(d => has(d) && typed(d) && named(d) === named(A) && mine(d).length === 2) && A.canon() === C.canon(), `once it’s updated, it has everything the others have (${named(C)})`);
    // Renamed on both sides at once, the same image added on both, and one deleted.
    const ren = (d, h, name) => { const r = Array.from(d.recs.values()).find(x => x.key.startsWith('pin:') && x.value.wid === `${IMG}@${h}`); d.put(r.key, 'pin', Object.assign(clone(r.value), { name })); };
    ren(A, id(imgs[0]), 'School bus'); NOW += 1000; ren(B, id(imgs[0]), 'Yellow bus'); put(A, imgs[2], 'Goat'); NOW += 1000; put(B, imgs[2], 'Mr. Goat');
    NOW += 1000; sync(4);
    ok([A, B, C].every(d => named(d) === named(A)) && mine(A).length === 3 && !mine(A).some(x => x.copyOf) && /Yellow bus/.test(named(A)) && /Mr\. Goat/.test(named(A)), `the later name stays, the same image added on both is one, and there is no copy (${named(A)})`);
    const r = Array.from(B.recs.values()).find(x => x.key.startsWith('pin:') && x.value.wid === `${IMG}@${id(imgs[0])}`); B.del(r.key); B.del('pdata:' + r.key.slice(4));
    NOW += 1000; sync(4); NOW += 31 * DAY; sync(); NOW += DAY; sync();
    ok([A, B, C].every(d => mine(d).length === 2 && has(d)), `deleted, it goes everywhere, and the window that uses it keeps it (${[A, B, C].map(named).join(' / ')})`);
    const w0 = LOG.writes; sync(3);
    ok(LOG.writes === w0, 'then no device writes again');
  });
  // Old photos the board moves to images by itself: no change of anyone's. The third device is on an older release, and
  // never moves any.
  block(() => {
    const { A, B, C, b, ik, sync } = pair(3, undefined, { 2: Merge7 }), uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const at = d => [bOf(d, uid), ikOf(d, uid, W)], write = (d, v) => { const [b, ik] = at(d); d.put(`data:${b}:${ik}`, 'data', v); LOG.typed.add(v.text); }, move = d => moveOld(d, ...at(d));
    const shows = d => { const v = dataOf(d, uid, W) || {}; return `${v.text} ${v.old ? 'old' : Object.values(v.b21pics || {}).map(s => imgs.indexOf(s)).join('')}`; }, none = () => [A, B].every(d => !copiesOfD(d).length && !d.pending());
    write(A, { text: 'Goat', old: imgs[3] }); NOW += 1000; sync(3);
    move(A); move(B); NOW += 1000; sync(3);
    const both = [shows(A), shows(B)], w0 = LOG.writes; sync(2);
    ok(both.join() === 'Goat 3,Goat 3' && none() && mine(A).length === 1 && named(A) === named(B) && LOG.writes === w0, `moved on two devices at once: the same content, no copy, one image in Mine, and nothing written again (${both}; ${named(A)})`);
    // An older release changes the window, old photo and all: that is its content now, moved again.
    write(C, { text: 'Voted', old: imgs[0] }); NOW += 1000; sync(3);
    const came = [shows(A), shows(B)]; move(A); move(B); NOW += 1000; sync(3);
    ok(came.join() === 'Voted old,Voted old' && shows(A) === 'Voted 0' && shows(B) === 'Voted 0' && none(), `a change made on the older release arrives in the window, with no copy, and moves again (${came}; ${shows(A)})`);
    // One device moves the photo and changes the window while the other is closed, which then opens and moves it too.
    write(A, { text: 'New', old: imgs[1] }); NOW += 1000; sync(3); move(A); NOW += 1000; write(A, Object.assign({}, dataOf(A, uid, W), { text: 'Changed' })); A.round('full'); NOW += 1000; move(B); sync(3);
    ok(shows(A) === 'Changed 1' && shows(B) === 'Changed 1' && none(), `moved late on a device that hadn’t seen the other’s change: the change stays, with no copy (${shows(A)}, ${shows(B)})`);
    // Moved on one device and deleted from Mine there. The other moves the same photo before it hears of either.
    write(A, { text: 'Bus', old: imgs[2] }); NOW += 1000; sync(3); move(A); A.round('full'); NOW += 1000; A.unpinClosed(`${IMG}@${id(imgs[2])}`); A.round('full'); move(B); NOW += 1000; sync(3);
    ok([A, B].every(d => shows(d) === 'Bus 2' && !named(d).includes(id(imgs[2]).slice(0, 6))) && none(), `deleted from Mine, it stays deleted when another device moves it late (${named(A)} / ${named(B)})`);
    // A tab that hadn't seen a merge writes back what it showed, old photo and all, and then the photo moves: what the merge
    // wrote is still the window's.
    write(A, { text: 'Before', old: imgs[0] }); NOW += 1000; sync(3);
    const [ab, ai] = at(A), was = A.recs.get(`data:${ab}:${ai}`); write(B, { text: 'Merged', old: imgs[0] }); NOW += 1000; sync(3);
    A.put(`data:${ab}:${ai}`, 'data', was.value, { base: was.rev, quiet: true }); move(A); NOW += 1000; sync(3); move(A); move(B); sync(3);
    ok(shows(A) === 'Merged 0' && shows(B) === 'Merged 0' && none(), `an old copy of the content written over a merge, then moved: the merge stays (${shows(A)}, ${shows(B)})`);
    // A change made in the same window before the move was synced is a change: both sides keep theirs.
    write(A, { text: 'Left', old: imgs[0] }); move(A); write(B, { text: 'Right' }); NOW += 1000; sync(4);
    const all = d => winsOf(d, uid).map(v => (dataOf(d, uid, v.wid) || {}).text);
    ok([A, B].every(d => all(d).includes('Left') && all(d).includes('Right')), `typed on one device and moved before it synced, and typed on the other: both are kept (${all(A)})`);
  });
  // A move beside a device on 2026.12.25-2: it would take the move for a device's change, and its own change, made before it
  // got the move, for a clash. So a file with a move in it is sync.v 5, which it doesn't merge.
  block(() => {
    const { A, B, b, ik, sync } = pair(2, undefined, { 1: Merge25 }), uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const at = d => [bOf(d, uid), ikOf(d, uid, W)], write = (d, text) => { const [b, ik] = at(d); d.put(`data:${b}:${ik}`, 'data', { text, old: imgs[0] }); LOG.typed.add(text); }, shows = d => { const v = dataOf(d, uid, W); return v.text + (v.old ? ' old' : ''); };
    put(A, imgs[1], 'Plant'); write(A, 'Bus'); NOW += 1000; sync(3); const was = sv(A);
    moveOld(A, ...at(A)); A.round('full'); NOW += 1000; write(B, 'Tapped'); B.deliver(A); B.round('full'); const v5 = sv(A), newer = !!Merge25.decode(fileOf(A), H).newer;
    sync(3); moveOld(A, ...at(A)); NOW += 1000; sync(3);
    ok(was === 4 && v5 === 5 && newer && shows(A) === 'Tapped' && shows(B) === 'Tapped old' && ![A, B].some(d => copiesOfD(d).length || d.pending()), `a device on 2026.12.25-2 that changed the window before it got the move: its change stays, with no copy (sync.v ${was}, then ${v5}; ${[A, B].map(d => `${shows(d)}, ${copiesOfD(d).length} copies`).join('; ')})`);
    asRel(B, null); NOW += 1000; sync(3); moveOld(B, ...at(B)); NOW += 1000; sync(3);
    ok(shows(B) === 'Tapped' && A.canon() === B.canon() && !copiesOfD(B).length, `once it's updated, both have the same (${shows(B)})`);
    // Deleted from Mine, the image leaves a move in the deletion's cover only.
    A.unpinClosed(`${IMG}@${id(imgs[0])}`); A.delWin(...at(A)); NOW += 1000; sync(3);
    ok(sv(A) === 5 && !named(B).includes(id(imgs[0]).slice(0, 6)), 'a file with a move only in what was deleted is 5 too');
  });
  // Mini Browser: bookmarks joined from both devices bring their images.
  block(() => {
    const { A, B, b, sync } = pair(), ik = A.addWindow(b, 'mini-browser'), uid = A.boardOf(b).uid;
    const at = (d, list, pics) => d.put(`data:${bOf(d, uid)}:${ik}`, 'data', { bookmarks: list, url: '', b21pics: pics });
    at(A, [], {}); sync();
    const mark = (i, h) => ({ id: 'm' + i, url: `https://example.org/${i}`, name: 'M' + i, emoji: 'img:' + h });
    at(A, [mark(1, id(imgs[0]))], { [id(imgs[0])]: imgs[0] }); NOW += 1000; at(B, [mark(2, id(imgs[1]))], { [id(imgs[1])]: imgs[1] }); NOW += 1000; sync(4);
    const wid = A.winVal(b, ik).wid, da = dataOf(A, uid, wid), db = dataOf(B, uid, wid);
    ok(same(da, db) && da.bookmarks.length === 2 && da.bookmarks.every(m => da.b21pics[m.emoji.slice(4)]), `bookmarks from both devices, each with its image (${Object.keys(da.b21pics).length})`);
  });
}

// ---------------------------------------------------------------------
// 2e. Board in Chrome: a window goes without the images its content names, and each device keeps the ones it has
// ---------------------------------------------------------------------
function chromeImages() {
  console.log('\nBoard in Chrome: a window goes without its images, and each device keeps the ones it has');
  const TODO = 'todo', imgs = [0, 1, 2].map(i => picURL('webp', 3000 + i, 950 + i)), h = imgs.map(imageId), big = picURL('jpeg', 40000, 960);
  const item = (id, text, i) => Object.assign({ id, text, done: false }, i === undefined ? { emoji: '🍎' } : { emoji: 'img:' + h[i] });
  const list = (items, ...pics) => Object.assign({ items }, pics.length ? { b21pics: Object.fromEntries(pics.map(i => [h[i], imgs[i]]).sort()) } : {});
  // A device pair or trio in Chrome (or a folder), with a To Do that A made: the goat has a photo.
  const start = (n = 2, chrome = true) => {
    const P = pair(n, undefined, {}, chrome), { A, b, sync } = P, uid = A.boardOf(b).uid, ik = A.addWindow(b, TODO), wid = A.winVal(b, ik).wid;
    A.put(`data:${b}:${ik}`, 'data', list([item('a', 'Feed Mr. Goat', 0), item('b', 'Read')], 0)); NOW += 1000; sync();
    return Object.assign(P, { uid, wid });
  };
  const of = (d, uid, wid) => dataOf(d, uid, wid) || { items: [] };
  // A change on a device, as its To Do saves it: with the bytes of each image named that the device has there. own: images
  // added there.
  const change = (d, uid, wid, f, ...own) => {
    const v = clone(of(d, uid, wid)), had = v.b21pics || {}, pics = {};
    delete v.b21pics; f(v.items);
    for (const x of namesIn(v).sort()) if (had[x] || own.some(i => h[i] === x)) pics[x] = had[x] || imgs[h.indexOf(x)];
    d.put(`data:${bOf(d, uid)}:${ikOf(d, uid, wid)}`, 'data', Object.assign(v, Object.keys(pics).length ? { b21pics: pics } : {}));
    NOW += 1000;
  };
  const say = (d, uid, wid) => { const v = of(d, uid, wid); return v.items.map(x => `${x.text}${x.done ? ' done' : ''}${/^img:/.test(x.emoji) ? ((v.b21pics || {})[x.emoji.slice(4)] ? ' photo' : ' no photo') : ''}`).join(', '); };
  const todos = (d, uid) => winsOf(d, uid).filter(v => v.widgetId === TODO).length, texts = f => Array.from(f.files.values()).join();
  const quiet = P => { const n = LOG.writes; P.sync(3); return LOG.writes === n && P.devs.every(d => !d.pending()); };
  block(() => {
    const P = start(), { A, B, uid, wid, sync, folder } = P;
    ok(say(B, uid, wid) === 'Feed Mr. Goat no photo, Read' && say(A, uid, wid) === 'Feed Mr. Goat photo, Read', `the list goes with every item, and its photo stays (${say(A, uid, wid)} / ${say(B, uid, wid)})`);
    change(B, uid, wid, x => { x[1].done = true; x[0].text = 'Feed the goat'; x.push(item('c', 'Pack up')); }); sync();
    ok(say(A, uid, wid) === 'Feed the goat photo, Read done, Pack up' && todos(A, uid) === 1, `checked, renamed, and added there: all of it here, beside the photo (${say(A, uid, wid)})`);
    const before = clone(of(A, uid, wid)); change(A, uid, wid, x => { x.shift(); }); sync(); const gone = say(B, uid, wid);
    A.put(`data:${bOf(A, uid)}:${ikOf(A, uid, wid)}`, 'data', before); NOW += 1000; sync();
    ok(gone === 'Read done, Pack up' && say(A, uid, wid) === 'Feed the goat photo, Read done, Pack up' && say(B, uid, wid).startsWith('Feed the goat no photo'), `deleted here, then Undo: the item is back, with its photo (${gone} / ${say(A, uid, wid)})`);
    ok(quiet(P) && !/data:image|b21pics/.test(texts(folder)), 'no image is in what goes to Chrome, and then nobody writes again');
  });
  block(() => {
    // Both lists changed while A was off for days. B's later one stays in the window, and A's own is a copy: its photo is in both.
    const P = start(), { A, B, uid, wid, sync } = P;
    change(A, uid, wid, x => { x.push(item('d', 'Mine')); }); NOW += 4 * DAY;
    change(B, uid, wid, x => { x[1].done = true; }); B.round(); NOW += MIN; sync(5);
    const all = d => winsOf(d, uid).filter(v => v.widgetId === TODO).map(v => say(d, uid, v.wid)).sort().join(' | ');
    ok(all(A) === 'Feed Mr. Goat photo, Read done | Feed Mr. Goat photo, Read, Mine' && all(B) === all(A).replace(/photo/g, 'no photo') && quiet(P), `off for days, both changed: both lists are kept, each with its photo here (${all(A)} / ${all(B)})`);
  });
  block(() => {
    // B's list, without the goat, wins here. C's, which has it, comes a moment later, and its copy after that, made there.
    const P = start(3), { A, B, C, uid, wid, sync } = P;
    change(C, uid, wid, x => { x[1].text = 'Read 10 pages'; }); NOW += 1000; change(B, uid, wid, x => { x.shift(); });
    C.round(); B.round(); A.deliver(B); A.deliver(C); A.busy.clear(); A.round(); const wait = A.pending(); sync(5);
    const all = winsOf(A, uid).filter(v => v.widgetId === TODO).map(v => say(A, uid, v.wid)).sort().join(' | ');
    ok(wait && all === 'Feed Mr. Goat photo, Read 10 pages | Read', `a list that lost here and waits for its copy, made there: the copy has the photo (${all})`);
    ok(quiet(P), 'and nobody writes again');
  });
  block(() => {
    // Every window that names the photo keeps it: closed, its settings, pinned there, and on a page deleted there and brought back.
    const P = start(), { A, B, b, uid, wid, sync } = P, at = (d, w = wid) => [bOf(d, uid), ikOf(d, uid, w)];
    const cik = A.addWindow(b, TODO), cw = A.winVal(b, cik).wid; A.put(`data:${b}:${cik}`, 'data', { n: 1 }); A.put(`conf:${b}:${cik}`, 'conf', { question: 'Which?', a: { emoji: 'img:' + h[1] }, b21pics: { [h[1]]: imgs[1] } }); NOW += 1000; sync();
    const conf = d => (d.recs.get(`conf:${at(d, cw).join(':')}`) || {}).value || {};
    ok(conf(B).question === 'Which?' && !conf(B).b21pics, `settings come too, without their image (${JSON.stringify(conf(B))})`);
    B.put(`conf:${at(B, cw).join(':')}`, 'conf', Object.assign({}, conf(B), { question: 'Which one?' })); B.openWin(...at(B), false); NOW += 1000; change(B, uid, wid, x => { x[1].done = true; }); sync();
    ok(conf(A).question === 'Which one?' && (conf(A).b21pics || {})[h[1]] === imgs[1] && say(A, uid, wid) === 'Feed Mr. Goat photo, Read done', `settings changed there, and a window closed there and changed: each image stays here (${say(A, uid, wid)})`);
    const pin = B.pinWin(...at(B), 'List'); NOW += 1000; sync();
    ok(((A.pinData(pin) || {}).b21pics || {})[h[0]] === imgs[0], 'pinned there: the pin here has the photo');
    B.unpinWin(...at(B)); NOW += 1000; sync();
    ok(say(A, uid, wid) === 'Feed Mr. Goat photo, Read done', 'and so has the window once it’s unpinned there');
    const bb = bOf(B, uid); B.delPage(bb); NOW += 5000; B.undoDel(bb); sync(); ok(say(A, uid, wid) === 'Feed Mr. Goat photo, Read done' && quiet(P), 'a page deleted there and undone at once changes nothing here');
  });
  block(() => {
    // An item deleted there, here too, and then put back there, and a page the same way, days later: no window here has the
    // photo any more. Mine has it, or else Board history (Merge.imagesWanted).
    for (const from of ['Mine', 'Board history', '']) {
      const P = start(), { A, B, uid, wid, sync } = P;
      if (from === 'Mine') { putImage(A, imgs[0], 'Farm trip'); NOW += 1000; sync(); } else if (from) A.kept = new Map([[h[0], imgs[0]]]);
      const v = clone(of(B, uid, wid)); change(B, uid, wid, x => { x.shift(); }); sync(); const off = say(A, uid, wid);
      B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, wid)}`, 'data', v); NOW += 1000; sync();
      ok(off === 'Read' && say(A, uid, wid) === `Feed Mr. Goat ${from ? '' : 'no '}photo, Read` && (!from || quiet(P)), `an item deleted there and put back there: ${from ? 'its photo comes from ' + from : 'with the photo nowhere, its words'} (${say(A, uid, wid)})`);
      const b1 = bOf(B, uid), recs = Array.from(B.recs.entries()).filter(([k]) => +k.split(':')[1] === b1); B.delPage(b1); NOW += UNDO + 5000; sync(4); const away = !bOf(A, uid);
      NOW += DAY; for (const [k, r] of recs) B.put(k, r.type, r.value); B.patch({ gone: [['remove', b1]], order: B.orderNow([b1]) }); NOW += 1000; sync(4);
      ok(away && say(A, uid, wid) === `Feed Mr. Goat ${from ? '' : 'no '}photo, Read`, `a page deleted there and brought back a day later: the same (${say(A, uid, wid)})`);
      if (from === 'Mine') ok(!/Farm trip|my-image/.test(texts(P.folder)), 'Mine stays on its device, and so does each image’s name');
    }
  });
  block(() => {
    // Mini Browser's bookmarks, joined from both.
    const { A, B, b, sync } = pair(2, undefined, {}, true), ik = A.addWindow(b, 'mini-browser'), uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    const mark = (n, i) => ({ id: 'm' + n, url: `https://example.org/${n}`, name: 'M' + n, emoji: 'img:' + h[i] }), put = (d, marks, ...pics) => d.put(`data:${bOf(d, uid)}:${ikOf(d, uid, wid)}`, 'data', Object.assign({ bookmarks: marks, url: '' }, pics.length ? { b21pics: Object.fromEntries(pics.map(i => [h[i], imgs[i]])) } : {}));
    put(A, [mark(1, 0)], 0); NOW += 1000; sync(); const m = dataOf(B, uid, wid).bookmarks;
    put(A, [mark(1, 0), mark(2, 1)], 0, 1); NOW += 1000; put(B, m.concat(mark(3, 2)), 2); NOW += 1000; sync(4);
    const has = d => { const v = dataOf(d, uid, wid); return v.bookmarks.map(x => x.id + (v.b21pics && v.b21pics[x.emoji.slice(4)] ? '+' : '')).sort().join(); };
    ok(has(A) === 'm1+,m2+,m3' && has(B) === 'm1,m2,m3+' && !copiesOfD(A).length, `bookmarks from both, each device with its own images (${has(A)} / ${has(B)})`);
  });
  block(() => {
    // A picture outside b21pics keeps its window here, as before, wherever it is in the content. Settings with a picture
    // stay here too. The file says sync.v 6 while it names an image it doesn't carry: 2026.12.30-1 would lose its own.
    const P = start(), { A, B, b, uid, sync, folder } = P, v6 = fileOf(A).sync.v;
    const w = [{ text: 'A picture', picture: { src: big } }, { text: 'Deep', rows: [{ cell: [imgs[1]] }] }, { text: 'Fine' }].map(v => { const ik = A.addWindow(b, W.NOTES); A.put(`data:${b}:${ik}`, 'data', v); return A.winVal(b, ik).wid; });
    A.put(`conf:${b}:${ikOf(A, uid, w[2])}`, 'conf', { bg: [imgs[2]] }); NOW += 1000; sync(4);
    const here = w.map(x => (dataOf(B, uid, x) || {}).text || '-').join(), kept = w.map(x => (dataOf(A, uid, x) || {}).text).join();
    ok(here === '-,-,Fine' && kept === 'A picture,Deep,Fine' && !/data:image/.test(texts(folder)) && !B.recs.has(`conf:${bOf(B, uid)}:${ikOf(B, uid, w[2])}`), `any other picture stays, with its window (${here})`);
    ok(((A.recs.get(`conf:${b}:${ikOf(A, uid, w[2])}`) || {}).value || { bg: [] }).bg[0] === imgs[2] && quiet(P), 'settings with a picture stay on their device, and nobody writes again');
    ok(v6 === 6 && Merge28.decode(fileOf(A), H).newer && fileOf(start(2, false).A).sync.v === 4, `sync.v 6 in Chrome, which no older release merges, and 4 in a folder (${v6})`);
    // A file from 2026.12.30-1 names each image, with the fingerprint of the whole content. It reads the same.
    const f = clone(fileOf(A)), i = f.pages ? f.pages.concat(f).flatMap(x => x.instances || []).find(x => x.widgetId === TODO) : f.instances.find(x => x.widgetId === TODO);
    i.data = Object.assign({}, i.data, { b21pics: { [h[0]]: { b21photo: 'a'.repeat(32) + '.webp' } } }); i.vh = { data: 'abc123' }; f.sync.v = 4;
    const at = x => Array.from(Merge.decode(x, HC()).peer.pages.values()).flatMap(p => Array.from(p.wins.values())).find(x => x.ident.widgetId === TODO).parts.data, one = at(f), two = at(fileOf(A));
    ok(one.h === two.h && same(one.val, two.val), 'a file from 2026.12.30-1 that names its images is the same content');
  });
  block(() => {
    // A merge writes B's change to the list. A then moves to a folder, and an old tab there saves the list it still showed.
    const P = start(), { A, B, b, uid, wid } = P, key = `data:${b}:${ikOf(A, uid, wid)}`, was = clone(A.recs.get(key));
    change(B, uid, wid, x => { x[0].text = 'Feed the goat'; }); B.round(); A.deliver(B); A.round(); const merged = say(A, uid, wid);
    A.linkTo(new Folder(P.folder.name)); A.round(); A.put(key, 'data', was.value, { base: was.rev, quiet: true }); NOW += 1000; A.round();
    ok(merged === 'Feed the goat photo, Read' && say(A, uid, wid) === merged && todos(A, uid) === 1, `an old tab saves the list from before a merge, once this device is in a folder: the merged list stays, with no copy (${say(A, uid, wid)}, ${todos(A, uid)})`);
  });
  block(() => {
    // From Chrome to the folder the other uses, in each order, with nothing else changed: one list on both, with its photo.
    for (const order of ['A first', 'B first']) {
      const P = start(), { A, B, uid, wid } = P, F = new Folder('Drive'), [X, Y] = order === 'A first' ? [A, B] : [B, A];
      const go = () => { for (const d of P.devs) { for (const o of P.devs) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; };
      X.linkTo(F); NOW += 5000; Y.linkTo(F); for (let i = 0; i < 4; i++) go();
      const a = say(A, uid, wid), b = say(B, uid, wid), n = LOG.writes; go();
      ok(a === 'Feed Mr. Goat photo, Read' && b === a && todos(A, uid) === 1 && todos(B, uid) === 1 && A.canon() === B.canon() && LOG.writes === n, `${order}: A keeps its photo, B gets it, and the list is there once (${a} / ${b} / ${todos(A, uid)}, ${todos(B, uid)})`);
      // Both unlink: the same board, in Chrome. B changes the list there, and links the folder again before A.
      const C = new Folder('Drive', true), back = d => { d.farewell(); d.view = new Map(C.files); d.linkTo(C); }; back(A); back(B); for (let i = 0; i < 3; i++) go();
      const cv = !/data:image|b21pics/.test(texts(C)); change(B, uid, wid, x => { x[1].done = true; x.push(item('n', 'New', 1)); }, 1); go(); go();
      const mid = say(A, uid, wid), quietC = LOG.writes; go(); const still = LOG.writes === quietC;
      B.view = new Map(F.files); B.linkTo(F); NOW += 5000; A.view = new Map(F.files); A.linkTo(F); for (let i = 0; i < 4; i++) go();
      const done = [A, B].map(d => say(d, uid, wid)), n2 = LOG.writes; go();
      ok(cv && still && mid === 'Feed Mr. Goat photo, Read done, New no photo' && done.every(x => x === 'Feed Mr. Goat photo, Read done, New photo') && [A, B].every(d => todos(d, uid) === 1) && LOG.writes === n2, `${order}: unlinked, changed through Chrome, and linked again: one list, and both photos are on both (${mid} / ${done.join(' / ')})`);
    }
  });
  block(() => {
    // B, on the folder without the photo's bytes, changes the list. A puts them back, as a change of its own, and B gets them.
    const P = start(2, false), { A, B, uid, wid, sync } = P, bare = without(of(B, uid, wid)); bare.items[1].done = true;
    B.put(`data:${bOf(B, uid)}:${ikOf(B, uid, wid)}`, 'data', bare); NOW += 1000; sync(4);
    ok([A, B].every(d => say(d, uid, wid) === 'Feed Mr. Goat photo, Read done' && todos(d, uid) === 1) && quiet(P), `in a folder, a version that names an image without it: put back here, and there (${say(B, uid, wid)})`);
  });
  block(() => {
    // A window pinned on one device, and changed on the other before it saw that: its content and its settings go in one
    // copy, once the content's picture has come, and not before.
    const P = pair(), { A, B, b, sync } = P, uid = A.boardOf(b).uid, ik = A.addWindow(b, W.NOTES), wid = A.winVal(b, ik).wid; NOW += 1000; sync();
    const src = picURL('png', 40000, 970), at = `${bOf(B, uid)}:${ikOf(B, uid, wid)}`; B.put(`data:${at}`, 'data', { text: 'With a picture', img: src }); B.put(`conf:${at}`, 'conf', { theme: 'big' }); LOG.typed.add('With a picture');
    A.pinWin(b, ik, 'P'); NOW += 1000; B.round(); A.picMiss = new Set(PICS.keys()); A.deliver(B); A.round(); const early = copiesOfD(A).length; A.picMiss = new Set(); NOW += 1000; sync(4);
    ok(!early && [A, B].every(d => { const c = copiesOfD(d); return c.length === 1 && c[0].data && c[0].data.img === src && (d.recs.get(`conf:${bOf(d, uid)}:${ikOf(d, uid, c[0].wid)}`) || { value: {} }).value.theme === 'big'; }), `a window pinned here and changed there, whose picture comes late: one copy, with its picture and its settings (${early}, ${copiesOfD(A).map(c => (c.data || {}).text)})`);
  });
  block(() => {
    // With no Helper, a folder's file is byte for byte what 2026.12.28-2 writes, for a board with images in windows, settings, and Mine.
    const P = start(2, false), { A, b, sync } = P; putImage(A, imgs[2], 'Plant'); A.put(`conf:${b}:${A.addWindow(b, W.NOTES)}`, 'conf', { a: { emoji: 'img:' + h[1] }, b21pics: { [h[1]]: imgs[1] } }); NOW += 1000; sync();
    const [now, was] = [Merge, Merge28].map(M => { const local = M.read(Array.from(A.recs.values()), Object.assign({ settings: A.settings, now: A.now() }, H)); return M.encode(A.ledger(), local, { dev: A.dev, folder: 'f', name: 'x', seq: 1, write: 'w', at: NOW, refs: {}, pic: picOf }); });
    ok(same(now, was) && JSON.stringify(now.obj).includes('b21pics'), 'in a folder, the file is byte for byte the one from before, images and all');
  });
}

// ---------------------------------------------------------------------
// 2f. Live sync beside Chrome: the live device's file has every image, and Chrome's has none
// ---------------------------------------------------------------------
function chromeLive() {
  console.log('\nLive sync beside Board in Chrome: the live device brings every image, as the same version, and Chrome’s file has none');
  const imgs = [0, 1, 2].map(i => picURL('webp', i ? 3000 + i : 40000, 980 + i)), h = imgs.map(imageId), big = picURL('png', 40000, 990), small = picURL('png', 900, 991);   // (the first image is long enough to go by its name)
  const with_ = (v, ...pics) => Object.assign(v, pics.length ? { b21pics: Object.fromEntries(pics.map(i => [h[i], imgs[i]]).sort()) } : {}), texts = f => Array.from(f.files.values()).join();
  // What each widget keeps (content, settings), with an image in each place one can be.
  const FIVE = {
    todo: [() => with_({ items: [{ id: 'a', text: 'Feed Mr. Goat', done: false, emoji: 'img:' + h[0] }] }, 0), null],
    'task-timer': [() => with_({ tasks: [{ name: 'Read', emoji: 'img:' + h[1] }] }, 1), null],
    'first-then-board': [() => with_({ mine: [{ key: 'mine-abcd', name: 'Bus', emoji: 'img:' + h[2], picked: true }] }, 2), null],
    'this-or-that': [() => ({ votes: { a: 1, b: 2 } }), () => with_({ question: 'Which?', a: { emoji: 'img:' + h[0], word: 'Goat' }, b: { emoji: 'img:' + h[1], word: 'Bus' } }, 0, 1)],
    'mini-browser': [() => with_({ url: '', bookmarks: [{ id: 'm1', url: 'https://example.org/1', name: 'One', emoji: 'img:' + h[1] }] }, 1), null]
  };
  // Two devices in Chrome (or B with no door of its own), and a board A made with all of it, a picture, a PDF's worth of
  // another, a page photo, and Mine. B has it through Chrome, without an image.
  const start = (n = 2) => {
    const P = pair(n, undefined, {}, true), { A, b, sync } = P, uid = A.boardOf(b).uid, wid = {};
    for (const [id, [d, c]] of Object.entries(FIVE)) { const ik = A.addWindow(b, id); wid[id] = A.winVal(b, ik).wid; A.put(`data:${b}:${ik}`, 'data', d()); if (c) A.put(`conf:${b}:${ik}`, 'conf', c()); }
    for (const [id, src] of [['big', big], ['small', small]]) { const ik = A.addWindow(b, 'youtube-player'); wid[id] = A.winVal(b, ik).wid; A.put(`data:${b}:${ik}`, 'data', { videoId: null, picture: { src, name: id } }); }
    A.photo(b, true); putImage(A, imgs[2], 'Farm trip'); NOW += 1000; sync();
    return Object.assign(P, { uid, wid });
  };
  const recOf = (d, uid, w, k) => (d.recs.get(`${k}:${bOf(d, uid)}:${ikOf(d, uid, w)}`) || {}).value || null, conf = (d, uid, w) => recOf(d, uid, w, 'conf');
  const lacking = (d, uid) => d.insts(bOf(d, uid)).flatMap(r => ['data', 'conf'].flatMap(k => { const v = (d.recs.get(`${k}:${bOf(d, uid)}:${r.value.widgetId}:${r.value.n}`) || {}).value; return namesIn(v).filter(x => !((v.b21pics || {})[x])).map(x => `${r.value.widgetId} ${k}`); }));
  const photoOf = (d, uid) => { const r = d.recs.get(`media:${bOf(d, uid)}:background`); return r ? r.value.addedAt : null; }, inMine = d => !!d.pinRecs('my-image@' + h[2]);
  const both = (P, k = 1) => { for (let i = 0; i < k; i++) { for (const d of P.devs.slice(0, 2)) d.round(); NOW += 5000; } };
  const vers = (d, uid) => { const M = d.ledger().mine[uid], out = {}; for (const [w, mw] of Object.entries(M.w)) out[w] = JSON.stringify([mw.p.data, mw.p.conf].map(E => E && [E.h, E.v])); return out; };
  block(() => {
    const P = start(), { A, B, uid, wid, folder } = P;
    const before = lacking(B, uid), v0 = vers(B, uid), had = [photoOf(B, uid), inMine(B), recOf(B, uid, wid.big, 'data')];
    ok(before.length === 6 && had.join() === ',false,', `through Chrome alone, the board has none of the images, the photo, the picture, or Mine (${before})`);
    const at = LOG.writes, liveAt = LOG.live || 0; A.goLive(B);
    const revs = new Map(Array.from(B.recs, ([k, r]) => [k, r.rev])), v1 = vers(B, uid);
    ok(!lacking(B, uid).length && Object.keys(FIVE).every(id => same(recOf(B, uid, wid[id], 'data'), recOf(A, uid, wid[id], 'data')) && same(conf(B, uid, wid[id]), conf(A, uid, wid[id]))), `live: every image is here, in content and settings, in all five widgets (${lacking(B, uid)})`);
    ok(B.ledger().sync.bare === true && Object.keys(FIVE).every(id => v1[wid[id]] === v0[wid[id]]), 'as the same version, with the same fingerprint, and the ledger is still Chrome’s kind');
    ok([['big', big], ['small', small]].every(([id, src]) => ((recOf(B, uid, wid[id], 'data') || {}).picture || {}).src === src) && photoOf(B, uid) === photoOf(A, uid) && photoOf(A, uid) !== null && inMine(B), 'and the Player’s pictures, the page’s photo, and Mine');
    both(P, 3); const n = LOG.writes, m = LOG.live; both(P, 4); B.round(); B.round();
    ok(LOG.writes === n && LOG.live === m && Array.from(B.recs).every(([k, r]) => k === 'settings' || r.rev === revs.get(k)), `written once: then nobody writes again, here, in Chrome, or to each other (${n - at} in Chrome, ${m - liveAt} live)`);
    const L = JSON.parse(A.liveIn || '{}'), out = JSON.stringify(L), chromeB = JSON.stringify(fileOf(B)), chromeA = JSON.stringify(fileOf(A));
    ok(L.sync && L.sync.v !== 6 && Object.values(h).every(x => out.includes(x)) && /Farm trip/.test(out) && !!L.board, `the live file is never sync.v 6, and has or names every image and Mine (sync.v ${L.sync && L.sync.v})`);
    ok([chromeA, chromeB].every(t => !/data:(image|application)|b21pics|Farm trip|my-image|p\.jpg/.test(t) && JSON.parse(t).sync.v === 6), 'and Chrome’s file has none of them, on either device, not even a name');
    // It ends, and all of it stays, through edits on both sides that go through Chrome alone.
    A.endLive(); P.sync(2);
    const d = clone(recOf(A, uid, wid.todo, 'data')); d.items.push({ id: 'b', text: 'Pack up', done: false }); A.put(`data:${bOf(A, uid)}:${ikOf(A, uid, wid.todo)}`, 'data', d); NOW += 1000; P.sync(3);
    ok(recOf(B, uid, wid.todo, 'data').items.length === 2 && !lacking(B, uid).length && !lacking(A, uid).length && photoOf(B, uid) === photoOf(A, uid) && inMine(B) && !/data:image|b21pics|Farm trip/.test(texts(folder)), `after live ends, an edit goes through Chrome alone, and every image and photo stays on both (${lacking(B, uid)})`);
    const q = LOG.writes; P.sync(2); ok(LOG.writes === q, 'and nobody writes again');
  });
  block(() => {
    // The live device keeps the other kind of fingerprints: an iPad, say, or a laptop with no Helper.
    const P = start(), { A, B, uid, wid } = P, F = new Folder('Room 12');
    B.unlink(); B.view = new Map(); B.linkTo(F); B.view = new Map(F.files); NOW += 1000; B.round();
    const kinds = [!!A.ledger().sync.bare, !!B.ledger().sync.bare]; A.goLive(B); both(P, 4);
    ok(kinds.join() === 'true,false' && !lacking(B, uid).length && same(recOf(B, uid, wid.todo, 'data'), recOf(A, uid, wid.todo, 'data')), `a live device that isn’t in Chrome gets every image too (${lacking(B, uid)})`);
    const n = [LOG.writes, LOG.live]; both(P, 4);
    ok(same(n, [LOG.writes, LOG.live]) && !B.liveWins().some(w => w[2].copyOf) && !A.pending(), 'with no copy, and then nobody writes again');
    // Each changes the list the other has an image in.
    const add = (d, i) => { const v = clone(recOf(d, uid, wid.todo, 'data')); v.items.push({ id: 'n' + i, text: 'New', done: false, emoji: 'img:' + h[i] }); v.b21pics = Object.fromEntries(Object.entries(Object.assign({}, v.b21pics, { [h[i]]: imgs[i] })).sort()); d.put(`data:${bOf(d, uid)}:${ikOf(d, uid, wid.todo)}`, 'data', v); NOW += 1000; };
    add(B, 1); both(P, 3); add(A, 2); both(P, 4);
    const m = [LOG.writes, LOG.live]; both(P, 4);
    ok(recOf(A, uid, wid.todo, 'data').items.length === 3 && same(recOf(A, uid, wid.todo, 'data'), recOf(B, uid, wid.todo, 'data')) && !lacking(A, uid).length && !/data:image|b21pics/.test(texts(P.folder)) && same(m, [LOG.writes, LOG.live]), `an image added on each side is on both, and it settles (${lacking(A, uid)} / ${lacking(B, uid)})`);
  });
  block(() => {
    // The live device's file in Chrome is the newer of its two: what only its live file has still comes.
    const P = start(), { A, B, uid, wid } = P, C = { liveTheirs: [] };
    Object.assign(A, { live: C, liveTheirs: [], liveSent: null }); A.round(); A.live = null; NOW += 60000; const nk = A.addWindow(bOf(A, uid), W.NOTES), nw = A.winVal(bOf(A, uid), nk).wid; A.round(); B.deliver(A);
    Object.assign(B, { live: A, liveTheirs: [], liveSent: null, liveIn: C.liveIn }); B.round();
    ok(!!ikOf(B, uid, nw) && !lacking(B, uid).length && photoOf(B, uid) === photoOf(A, uid) && inMine(B), `a newer file in Chrome beside the live one: the images, the photo, and Mine still come (${lacking(B, uid)}; ${photoOf(B, uid)})`);
  });
  block(() => {
    // An image that hasn't come yet: its words are here at once, and it comes at a later round. A window someone types in waits.
    const P = start(), { A, B, uid, wid } = P, name = picOf(imgs[0]); A.del(`conf:${bOf(A, uid)}:${ikOf(A, uid, wid['this-or-that'])}`); NOW += 1000; P.sync(); B.picMiss = new Set([name]); A.goLive(B);
    const early = lacking(B, uid).join(), text = recOf(B, uid, wid.todo, 'data').items.length; B.picMiss = new Set(); B.busy.add(`${bOf(B, uid)}:${ikOf(B, uid, wid.todo)}`); B.round(); const held = B.lastSum.held, busy = lacking(B, uid);
    B.busy.clear(); B.round();
    ok(early === 'todo data' && text === 1 && held > 0 && busy.join() === 'todo data' && !lacking(B, uid).length, `an image still on its way holds nothing back, and a window typed in gets its image after (${early}, ${busy}, ${lacking(B, uid)})`);
  });
  block(() => {
    // B moves from no door to Chrome while its live file is here, and back: the file is read again as the door has it.
    const P = start(), { A, B, uid, wid } = P; A.goLive(B); both(P, 3); const v = vers(B, uid);
    B.chrome = false; B.peers.clear(); B.round(); const full = !!B.ledger().sync.bare; B.round(); B.chrome = true; B.peers.clear(); B.round(); both(P, 3);
    ok(!full && B.ledger().sync.bare && !B.liveWins().some(w => w[2].copyOf) && !lacking(B, uid).length && Object.keys(v).every(k => JSON.parse(v[k])[0][0] === JSON.parse(vers(B, uid)[k])[0][0]), 'the door changes while live, and back: one list, no copy, and the same fingerprints');
    const n = [LOG.writes, LOG.live]; both(P, 4); ok(same(n, [LOG.writes, LOG.live]), 'and it settles');
  });
  block(() => {
    // Three devices, two of them live. The third has the board through Chrome, and never an image.
    const P = start(3), { A, B, C, uid, wid } = P; A.goLive(B); P.sync(3);
    const v = clone(recOf(C, uid, wid.todo, 'data')); v.items[0].done = true; C.put(`data:${bOf(C, uid)}:${ikOf(C, uid, wid.todo)}`, 'data', v); NOW += 1000; P.sync(4);
    ok([A, B].every(d => recOf(d, uid, wid.todo, 'data').items[0].done && !lacking(d, uid).length) && lacking(C, uid).length === 6 && photoOf(C, uid) === null, `a third device’s change through Chrome keeps every image on the two that are live (${lacking(A, uid)} / ${lacking(B, uid)})`);
    const n = [LOG.writes, LOG.live]; P.sync(3); ok(same(n, [LOG.writes, LOG.live]), 'and nobody writes again');
  });
}

// ---------------------------------------------------------------------
// The window's language and the default widget language: the later change wins. Rule 1: a version is stamped only for
// a language chosen, never for English no one chose. Rule 2: a window's language never brings a deleted window or page
// back. Devices on 2026.11.27-1 run its region as it shipped (Merge27). One block each.
// ---------------------------------------------------------------------
function languages() {
  console.log('\nThe window’s language and the default widget language');
  const fileOf = d => JSON.parse(d.folder.files.get(d.fileName()));
  const instIn = (o, wid) => [o].concat(o.pages || []).flatMap(p => p.instances || []).find(i => i.wid === wid) || null;
  const langOn = (d, uid, wid) => { const b = bOf(d, uid), ik = b && ikOf(d, uid, wid); return ik ? d.langOf(b, ik) : null; };
  const timer = A => { const b = A.ids().find(x => A.boardOf(x).name === 'Math'), ik = A.addWindow(b, W.TIMER); return { uid: A.boardOf(b).uid, wid: A.winVal(b, ik).wid, b, ik }; };
  block(() => {
    // 1. the language part: the later change wins, as for a window's place
    const { A, B, sync } = pair();
    const { uid, wid, b, ik } = timer(A);
    NOW += 1000; sync();
    A.setLang(b, ik, 'es'); NOW += 1000; sync();
    ok(langOn(B, uid, wid) === 'es', `a window set to Español on the laptop is in Español on the smartboard (${langOn(B, uid, wid)})`);
    B.setLang(bOf(B, uid), ikOf(B, uid, wid), 'ru'); NOW += 1000; sync();
    const f = instIn(fileOf(A), wid);
    ok([A, B].every(d => langOn(d, uid, wid) === 'ru') && A.canon() === B.canon() && f && f.language === 'ru' && f.v.language && f.v.language[0] === B.dev,
      `Русский chosen later on the smartboard wins on both, and the device file has it with its version (${[A, B].map(d => langOn(d, uid, wid))}; ${f && JSON.stringify([f.language, f.v.language])})`);
    B.setLang(bOf(B, uid), ikOf(B, uid, wid), 'en'); NOW += 1000; sync();
    const g = instIn(fileOf(A), wid);
    ok([A, B].every(d => langOn(d, uid, wid) === 'en') && g && !('language' in g) && g.v.language && g.v.language[0] === B.dev,
      `then English: English on both, no language in the file, and its version kept (${[A, B].map(d => langOn(d, uid, wid))}; ${g && JSON.stringify(g.v.language)})`);
  });
  block(() => {
    // a clash copy keeps the original's language, and its ledger has it like its label (none for English)
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
    A.setLang(b, ik, 'uk'); NOW += 1000; sync();
    A.type(b, ik); B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; sync(4);
    const cps = d => winsOf(d, uid).filter(w => w.copyOf), cw = (cps(A)[0] || {}).wid, E = cw && ((A.link.mines.get(uid) || {}).w || {})[cw];
    ok(cps(A).length === 1 && [A, B].every(d => cps(d).length === 1 && cps(d)[0].language === 'uk' && d.langOf(bOf(d, uid), ikOf(d, uid, wid)) === 'uk') && A.canon() === B.canon() && E && E.p.language && E.p.language.v,
      `a copy kept from a clash keeps the window's Українська, on both, with a version in its ledger (${[A, B].map(d => cps(d).map(w => w.language || 'en').join('+'))})`);
  });
  for (const [lost, then] of [[['ledger', 'file'], ''], [['file', 'ledger'], ''], [['ledger'], ''], [['file'], ''], [['ledger', 'file'], 'unread'], [['ledger', 'file'], 'read']]) block(() => {
    // English chosen on the smartboard for a clash copy in Українська (the copy's own, which nobody chose), then its
    // ledger and its own file lost. An English no other device has had is lost with them: with no entry, it is no
    // version (Rule 1), and the folder's language applies, as on a first set-up. Oracle 11 then lets the copy go, as
    // oracle 3 lets go a deletion lost the same way. With either one kept, or once the laptop has merged it: English.
    const { A, B, b, ik, sync } = pair(), was = global.__devs;
    global.__devs = [A, B];   // (which devices have had a choice: see langLost)
    try {
      const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
      A.setLang(b, ik, 'uk'); NOW += 1000; sync();
      A.type(b, ik); B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; sync(4);
      const cw = (winsOf(B, uid).find(w => w.copyOf) || {}).wid;
      NOW += 1000; B.setLang(bOf(B, uid), ikOf(B, uid, cw), 'en');
      if (then) { NOW += 1000; B.round(); if (then === 'read') { A.deliver(B); A.round(); } }
      for (const x of lost) if (x === 'ledger') B.loseLedger(); else B.loseFile();
      NOW += 5000; sync(3);
      const gone = lost.length === 2 && then !== 'read', want = gone ? 'uk' : 'en', got = [A, B].map(d => langOn(d, uid, cw));
      const held = LOG.langs.get(`${A.folderName}|${uid} ${cw}`) || new Set();
      ok(cw && got.every(x => x === want) && A.canon() === B.canon() && (gone ? held.has('lost') : held.size === 1 && held.has('en')),
        `[${lost.join(', then ')} lost${then ? `, after a round the laptop ${then === 'read' ? 'merged' : 'never read'}` : ''}] English chosen for a copy in Українська: ${gone ? 'the folder’s Українська on both, and oracle 11 lets the copy go' : 'English on both, and oracle 11 holds the copy to it'} (${got}; ${[...held].join(', ')})`);
    } finally { global.__devs = was; }
  });
  // English chosen on the smartboard for a clash copy in Українська after it lost its own file and its ledger, before
  // the round that follows. With no entry, and no file to rebuild one from, that English is no version either (Rule 1),
  // and the folder’s language applies, as on a first set-up. Oracle 11 lets the copy go, as for English chosen before.
  for (const order of [['file', 'ledger'], ['ledger', 'file']]) block(() => {
    const { A, B, b, ik, sync } = pair(), was = global.__devs;
    global.__devs = [A, B];   // (which devices have had a choice: see langLost)
    try {
      const uid = A.boardOf(b).uid, wid = A.winVal(b, ik).wid;
      A.setLang(b, ik, 'uk'); NOW += 1000; sync();
      A.type(b, ik); B.type(bOf(B, uid), ikOf(B, uid, wid)); NOW += 1000; sync(4);
      const cw = (winsOf(B, uid).find(w => w.copyOf) || {}).wid;
      NOW += 1000; for (const x of order) if (x === 'ledger') B.loseLedger(); else B.loseFile();
      NOW += 1000; B.setLang(bOf(B, uid), ikOf(B, uid, cw), 'en');
      NOW += 5000; sync(3);
      const got = [A, B].map(d => langOn(d, uid, cw)), held = LOG.langs.get(`${A.folderName}|${uid} ${cw}`) || new Set();
      ok(cw && got.every(x => x === 'uk') && A.canon() === B.canon() && held.has('lost'),
        `[${order.join(', then ')} lost, then English chosen] English chosen for a copy in Українська after the smartboard lost its ledger and its own file: the folder’s Українська on both, and oracle 11 lets the copy go (${got}; ${[...held].join(', ')})`);
    } finally { global.__devs = was; }
  });
  for (const order of ['laptop first', 'smartboard first']) block(() => {
    // 2. Rule 1: an updated device has no version for its windows' language (English, never chosen there): it never
    // stamps one, so the language chosen elsewhere, before or after it updated, stays
    const { A, B, sync } = pair();
    const { uid, wid } = timer(A);
    NOW += 1000; sync();
    const [N, O] = order === 'laptop first' ? [A, B] : [B, A];   // (N on this release chooses; O on 2026.11.27-1 updates later)
    asRel(O, Merge27, '27');
    N.setLang(bOf(N, uid), ikOf(N, uid, wid), order === 'laptop first' ? 'es' : 'ru'); NOW += 1000; sync();
    const want = order === 'laptop first' ? 'es' : 'ru';
    ok(langOn(O, uid, wid) === 'en', `[${order}] (the device on 2026.11.27-1 doesn't know it: ${langOn(O, uid, wid)})`);
    if (order === 'laptop first') { NOW += 60000; O.moveWin(bOf(O, uid), ikOf(O, uid, wid)); NOW += 1000; sync(); }
    NOW += 60000; asRel(O, null); NOW += 1000;
    O.round();
    const f = instIn(fileOf(O), wid);
    ok(f && f.language === want && f.v.language && f.v.language[0] === N.dev, `[${order}] its first round once updated stamps no English: its file has ${want}, at the version it got (${f && JSON.stringify([f.language, f.v.language])})`);
    sync();
    ok([A, B].every(d => langOn(d, uid, wid) === want) && A.canon() === B.canon(), `[${order}] ${want} on both (${[A, B].map(d => langOn(d, uid, wid))})`);
  });
  // A page deleted on the smartboard while the laptop, in another folder, shows it; the laptop comes back (Change…, a
  // take) and keeps showing it, as the page it's on: held, the page's and its windows' fingerprints noted (keep, keepW).
  // M: the laptop's region until then (Merge27: on 2026.11.27-1). lang: a window that has a language, there too (on
  // 2026.11.27-1 only in its record: from an import, say).
  const held = (M, lang) => {
    const { A, B, b, ik, sync, folder } = pair();
    if (M) asRel(A, M, '27');
    const uid = A.boardOf(b).uid, w1 = A.winVal(b, ik).wid, ik2 = A.addWindow(b, W.TIMER), w2 = A.winVal(b, ik2).wid, ik3 = A.addWindow(b, W.TIMER), w3 = A.winVal(b, ik3).wid;
    if (lang) A.setLang(b, ik2, lang);
    NOW += 1000; sync();
    A.farewell(); A.linkTo(new Folder('Room 14')); NOW += 60000;
    const bb = bOf(B, uid); B.delWin(bb, ikOf(B, uid, w2)); NOW += 1000; B.round();
    B.delPage(bb); NOW += UNDO + 500; B.round(); NOW += 5000; B.round();
    A.leave = function () {};   // (Link: no other page to show)
    A.farewell(); A.view = new Map(folder.files); A.linkTo(folder);
    const m = A.link.mines.get(uid) || {};
    return { A, B, sync, uid, w1, w2, w3, keep: m.keep, keepW: m.keepW, held: !!bOf(A, uid) && !bOf(B, uid) && A.ids().length === 1 };
  };
  block(() => {
    // 3. Rule 2, held here: the page stays deleted across the update, and a language chosen for one of its windows here
    // doesn't bring it back. An edit does, without the window deleted first (keepW).
    const h = held(Merge27, null), { A, B, sync, uid, w1, w2, w3 } = h;
    ok(h.held && h.keep, `(the take keeps the laptop's only page shown, deleted in the folder: ${h.held})`);
    asRel(A, null); A.leave = function () {}; NOW += 1000; sync(2);
    ok(bOf(A, uid) && !bOf(B, uid) && A.link.mines.get(uid).keep === h.keep, `updated, the laptop still holds it, with the same fingerprint, and the smartboard doesn't have it (${!!bOf(B, uid)})`);
    A.setLang(bOf(A, uid), ikOf(A, uid, w3), 'es'); NOW += 1000; A.round(); sync(3);
    ok(bOf(A, uid) && !bOf(B, uid), `Español chosen for one of its windows there doesn't bring it back (${bOf(B, uid) ? 'back' : 'still deleted'})`);
    A.addWindow(bOf(A, uid), W.NOTES); NOW += 1000; A.round(); sync(4);
    ok([A, B].every(d => bOf(d, uid) && winsOf(d, uid).some(w => w.wid === w1) && !winsOf(d, uid).some(w => w.wid === w2)) && langOn(B, uid, w3) === 'es',
      `a window added there brings it back on both, Español and all, but not the window deleted first (${[A, B].map(d => winsOf(d, uid).map(w => w.wid === w2 ? 'w2' : w.wid === w1 ? 'w1' : w.wid === w3 ? 'w3' : 'new').join('+') || 'no page').join(' / ')})`);
  });
  block(() => {
    // 4. Fingerprints: the held page's keep and keepW are 2026.11.27-1's, with English windows and with one in Español;
    // and an English board's device file differs from 2026.11.27-1's only by the default widget language
    for (const lang of [null, 'es']) {
      const now = held(null, lang), then = held(Merge27, lang);
      asRel(then.A, null);
      ok(now.held && then.held && now.keep && now.keep === then.keep && now.keepW && same(now.keepW, then.keepW),
        `the held page's fingerprints, ${lang ? 'a window in Español' : 'English windows'}: the same as 2026.11.27-1's (${now.keep} / ${then.keep}; ${JSON.stringify(now.keepW)} / ${JSON.stringify(then.keepW)})`);
    }
    const { A } = pair();
    timer(A); NOW += 1000; A.round();
    const enc = M => { const was = Merge; Merge = M; A.hcache = new Map(); try { return M.encode(A.ledger(), A.readLocal(), { dev: A.dev, folder: 'f', name: A.name, at: NOW, merged: {}, pic: picOf }).obj; } finally { Merge = was; A.hcache = null; } };
    const a = enc(Merge), z = enc(Merge27), had = a.widgetLanguage;
    delete a.widgetLanguage; if (a.sync && a.sync.style) delete a.sync.style.widgetLanguage;
    ok(had === 'en' && JSON.stringify(a) === JSON.stringify(z), `an English board's device file is 2026.11.27-1's, with widgetLanguage “${had}” added (${JSON.stringify(a).length} / ${JSON.stringify(z).length} characters)`);
  });
  block(() => {
    // 5. the default widget language: the later choice wins; an updated device's English, never chosen there, doesn't
    // beat a choice made elsewhere
    const { A, B, sync } = pair();
    A.setStyle({ widgetLanguage: 'es' }); NOW += 2000; A.round(); B.deliver(A);
    const p = B.round();
    ok(B.settings.widgetLanguage === 'es' && p && same(p.summary.style, [{ by: A.dev, widgetLanguage: 'es' }]), `Español chosen on the laptop: the smartboard has it, and its summary says so (${B.settings.widgetLanguage}; ${p && JSON.stringify(p.summary.style)})`);
    B.setStyle({ widgetLanguage: 'ru' }); NOW += 2000; sync();
    const f = fileOf(A);
    ok(A.settings.widgetLanguage === 'ru' && B.settings.widgetLanguage === 'ru' && f.widgetLanguage === 'ru' && f.sync.style.widgetLanguage && f.sync.style.widgetLanguage[0] === B.dev,
      `Русский chosen later on the smartboard wins on both, and the files have it with its version (${A.settings.widgetLanguage}; ${JSON.stringify(f.sync.style.widgetLanguage)})`);
  });
  block(() => {
    const { A, B, sync } = pair();
    asRel(B, Merge27, '27');
    A.setStyle({ widgetLanguage: 'uk' }); NOW += 2000; sync();
    ok(B.settings.widgetLanguage === undefined, `(the smartboard, on 2026.11.27-1, doesn't know it: ${B.settings.widgetLanguage})`);
    asRel(B, null); NOW += 2000; sync();
    ok(A.settings.widgetLanguage === 'uk' && B.settings.widgetLanguage === 'uk', `updated, it takes Українська from the laptop, and its own English, never chosen, doesn't win (${A.settings.widgetLanguage} / ${B.settings.widgetLanguage})`);
  });
  for (const what of ['window', 'page']) block(() => {
    // 6. Rule 2, deleted on 2026.11.27-1: its tombstone has no language in its cover, so the smartboard's language
    // version is outside it. The window (or page) stays deleted, nobody is told it was changed before the deletion
    // reached it, and the smartboard's older file can still go (includes)
    const { A, B, sync } = pair();
    const { uid, wid } = timer(A);
    NOW += 1000; sync();
    asRel(A, Merge27, '27');
    B.setLang(bOf(B, uid), ikOf(B, uid, wid), 'es'); NOW += 1000; sync();
    const oldB = B.folder.files.get(B.fileName());
    NOW += 60000; A.sums = []; B.sums = [];
    if (what === 'window') A.delWin(bOf(A, uid), ikOf(A, uid, wid)); else A.delPage(bOf(A, uid));
    NOW += UNDO + 5000; sync(4);
    const gone = () => (what === 'window' ? [A, B].every(d => bOf(d, uid) && !winsOf(d, uid).some(w => w.wid === wid)) : [A, B].every(d => !bOf(d, uid)));
    const said = () => [A, B].some(d => (d.sums || []).some(s => s.pages && s.pages[uid] && s.pages[uid].back));
    const M = A.link.mines.get(uid) || {}, T = what === 'window' ? (M.wgone || {})[wid] : M.gone;
    ok(T && !Object.keys(T.cover || {}).some(k => /language/.test(k)), `[${what}] (the laptop's tombstone, made on 2026.11.27-1, has no language in its cover: ${T && Object.keys(T.cover || {}).join(',')})`);
    ok(gone() && !said(), `[${what}] deleted on the laptop, still on 2026.11.27-1, after the smartboard chose Español for it: it stays deleted on both, and nobody is told it changed before the deletion reached it (${gone() ? 'deleted' : 'back'})`);
    asRel(A, null); NOW += 1000; sync(4);
    ok(gone() && !said(), `[${what}] and still once the laptop is updated (${gone() ? 'deleted' : 'back'})`);
    const peer = Merge.decode(JSON.parse(oldB), H).peer;
    ok(peer && Merge.includes(A.ledger(), peer), `[${what}] the smartboard's file from before the deletion holds nothing the laptop lacks, so it can go (${peer ? Merge.includes(A.ledger(), peer) : 'not read'})`);
  });
}

// ---------------------------------------------------------------------
// Pinned widgets: pins on every device, sync.v above 2 from the first pin, a device on 2026.11.29-4, a take, Bring back,
// and window numbers (2026.11.29-5's spec, §6.1)
// ---------------------------------------------------------------------
function pins() {
  console.log('\nPinned widgets: pins on every device, sync.v above 2, a device on 2026.11.29-4, a take, Bring back, and numbers');
  const PU = Merge.PIN_UID, NULL_H = Merge.partH('data', null);
  const fileOf = d => JSON.parse(d.folder.files.get(d.fileName()));
  const pinOn = (d, wid) => { const p = d.pinRecs(wid); return p ? Object.assign(clone(p.pin.value), { data: p.data ? p.data.value : null, conf: p.conf ? p.conf.value : null, ik: p.ik }) : null; };
  const textOf = (d, wid) => { const p = pinOn(d, wid); return p && p.data ? p.data.text : null; };
  const winOn = (d, uid, wid) => winsOf(d, uid).find(v => v.wid === wid) || null;
  const own = (d, uid, wid) => { const b = bOf(d, uid), ik = b && ikOf(d, uid, wid); return ik ? { data: d.recs.get(`data:${b}:${ik}`) || null, conf: d.recs.get(`conf:${b}:${ik}`) || null } : null; };
  const noOwn = (d, uid, wid) => { const o = own(d, uid, wid); return !!o && !o.data && !o.conf; };
  const quiet = (sync, k = 2) => { const w = LOG.writes; sync(k); return LOG.writes === w; };
  const sv = d => fileOf(d).sync.v;
  const newerTo29 = d => !!(Merge29.decode(fileOf(d), H) || {}).newer;
  const step = (d, ...from) => { for (const o of from) d.deliver(o); return d.round(); };
  const copyPins = (d, wid) => d.pinList().filter(v => v.copyOf && v.copyOf.wid === wid);
  const mineOf = (d, uid) => d.link && d.link.mines.get(uid);
  const pagesOnly = d => JSON.stringify(JSON.parse(d.canon())[2].filter(p => p[0] !== PU));
  const exch = (devs, k = 3) => { for (let i = 0; i < k; i++) { for (const d of devs) { for (const o of devs) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; } };
  const setText = (d, b, ik, text) => { d.put(`data:${b}:${ik}`, 'data', { text }); LOG.typed.add(text); };

  block(() => {
    // 1. Pin… on the laptop: the smartboard gets the pin and the window's pin; the window holds nothing of its own
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'Period 3'); A.editPin(P, 'Typed'); NOW += 1000;
    B.sums = []; sync();
    const pa = pinOn(A, P), pb = pinOn(B, P);
    ok(!!pb && pb.name === 'Period 3' && textOf(B, P) === 'Typed' && same(pb.rect, pa.rect) && (winOn(B, uid, W) || {}).pin === P && noOwn(A, uid, W) && noOwn(B, uid, W),
      `[1] Pin… on the laptop: the smartboard has the pin, its name, content, and size, and the window shows it; neither has the window's own content (${JSON.stringify(pb && [pb.name, pb.data, pb.rect])}; window's pin ${(winOn(B, uid, W) || {}).pin}; own ${JSON.stringify(own(B, uid, W))})`);
    const sB = B.sums.map(s => s.pages[uid]).filter(Boolean);
    ok(sB.length > 0 && sB.every(p => !p.risky && !p.clashes.length), `[1] taking the Pin… isn't risky and is no clash on the smartboard (${JSON.stringify(sB.map(p => [p.risky, p.clashes.length]))})`);
    const b2 = B.addPage('Science'); B.openPin(b2, P); NOW += 1000; sync();
    A.editPin(P, 'A1'); NOW += 1000; sync(); const seenB = textOf(B, P);
    B.editPin(P, 'B1'); NOW += 1000; sync(); const seenA = textOf(A, P);
    ok(seenB === 'A1' && seenA === 'B1' && quiet(sync), `[1] with a window of it on another page, each sees the other's typing, and nobody writes again after (${seenB}, ${seenA})`);
  });
  block(() => {
    // 1. ...while the smartboard types in that window, unseen: its typing goes into a copy window beside it
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 500;
    setText(B, bOf(B, uid), ikOf(B, uid, W), 'Bee'); NOW += 1000;
    sync(4);
    const cps = d => winsOf(d, uid).filter(v => v.copyOf && v.copyOf.wid === W);
    const good = d => (winOn(d, uid, W) || {}).pin === P && noOwn(d, uid, W) && textOf(d, P) === 'Old' && cps(d).length === 1 && !cps(d)[0].pin && cps(d)[0].copyOf.from === B.dev && (dataOf(d, uid, cps(d)[0].wid) || {}).text === 'Bee';
    ok([A, B].every(good) && cps(A)[0].wid === cps(B)[0].wid,
      `[1] typed on the smartboard as the laptop pinned the window: it shows the pin on both, and “Bee” is in one copy window with the smartboard's copy label (${[A, B].map(d => JSON.stringify([(winOn(d, uid, W) || {}).pin === P, noOwn(d, uid, W), textOf(d, P), cps(d).map(v => [v.wid, !!v.pin, v.copyOf.from, (dataOf(d, uid, v.wid) || {}).text])])).join(' / ')})`);
    ok(quiet(sync), '[1] and a further exchange writes nothing');
  });
  block(() => {
    // 2. The same window pinned on both at once: one pin has it, the other is kept with its content
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P1 = A.pinWin(b, ik, 'Math'); NOW += 7;
    const P2 = B.pinWin(bOf(B, uid), ikOf(B, uid, W), 'Maths'); NOW += 1000;
    sync(4);
    const ws = d => d.pinList().map(v => v.wid).sort().join(), both = [P1, P2].sort().join(), pinOf = d => (winOn(d, uid, W) || {}).pin;
    ok(P1 !== P2 && [A, B].every(d => ws(d) === both && [P1, P2].every(p => textOf(d, p) === 'Old')) && pinOf(A) === pinOf(B) && [P1, P2].includes(pinOf(A)) && A.canon() === B.canon(),
      `[2] pinned on both at once: both pins are kept with their content on both, and the window shows one (${ws(A)} / ${ws(B)}; ${pinOf(A)} / ${pinOf(B)})`);
  });
  block(() => {
    // 3. Renamed on both at once: the later name
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    A.renamePin(P, 'Room A'); NOW += 5; B.renamePin(P, 'Room B'); NOW += 1000; sync(4);
    ok([A, B].every(d => (pinOn(d, P) || {}).name === 'Room B'), `[3] renamed on both at once: the later name on both (${[A, B].map(d => (pinOn(d, P) || {}).name)})`);
  });
  block(() => {
    // 4. Content changed on both at once: the later stays in the pin, the other in a copy pin, made once
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    A.editPin(P, 'Ann'); NOW += 5; B.editPin(P, 'Bob'); NOW += 1000; sync(4);
    const ok4 = d => {
      const c = copyPins(d, P), cp = c[0] && pinOn(d, c[0].wid), E = cp && mineOf(d, PU) && mineOf(d, PU).w[cp.wid];
      return textOf(d, P) === 'Bob' && c.length === 1 && cp.name === 'Period 3' && cp.data.text === 'Ann' && cp.copyOf.from === A.dev && cp.open === false && cp.z === 0 && same(cp.rect, pinOn(d, P).rect) && !!E && /^cp/.test(E.p.data.v[0]);
    };
    ok([A, B].every(ok4) && copyPins(A, P)[0].wid === copyPins(B, P)[0].wid && !A.pending() && !B.pending(),
      `[4] content changed on both at once: “Bob” in the pin, “Ann” in one copy pin with its name, copy label, own versions, closed, at the pin's size, on both (${[A, B].map(d => JSON.stringify([textOf(d, P), copyPins(d, P).map(v => [v.name, textOf(d, v.wid), v.copyOf && v.copyOf.from, v.open, v.z])])).join(' / ')})`);
  });
  for (const what of ['content', 'name', 'size']) block(() => {
    // 5. Unpinned on the laptop while the smartboard changed it unseen: the pin comes back, as pages do
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    const b2 = B.addPage('Art'), ik2 = B.openPin(b2, P), uid2 = B.boardOf(b2).uid, W2 = B.winVal(b2, ik2).wid; NOW += 1000; sync();
    A.unpinWin(b, ik); NOW += 5;
    if (what === 'content') B.editPin(P, 'Bee'); else if (what === 'name') B.renamePin(P, 'Period 4'); else { B.moveWin(b2, ik2); B.sizePin(P, 520, 444); }
    NOW += 1000; sync(4);
    const back = d => { const p = pinOn(d, P); return !!p && (what !== 'content' || textOf(d, P) === 'Bee') && (what !== 'name' || p.name === 'Period 4') && (what !== 'size' || p.rect.w === 520); };
    const kept = d => { const w = winOn(d, uid, W); return !!w && !w.pin && (dataOf(d, uid, W) || {}).text === 'Old'; };
    ok([A, B].every(back) && [A, B].every(kept), `[5] unpinned on the laptop while the smartboard changed its ${what}, unseen: the pin is back on both, and the laptop's window stays regular with its text (${[A, B].map(d => JSON.stringify([pinOn(d, P) && [textOf(d, P), pinOn(d, P).name, pinOn(d, P).rect.w], winOn(d, uid, W) && [winOn(d, uid, W).pin, (dataOf(d, uid, W) || {}).text]])).join(' / ')})`);
    if (what === 'size') ok([A, B].every(d => !winOn(d, uid2, W2)), `[5] the smartboard's resized window of it stays removed: a pinned window's back parts are its content and config (${[A, B].map(d => !!winOn(d, uid2, W2))})`);
  });
  block(() => {
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    A.unpinWin(b, ik); B.unpinWin(bOf(B, uid), ikOf(B, uid, W)); NOW += 1000; sync(4);
    ok([A, B].every(d => !pinOn(d, P)), '[5] unpinned on both at once: it stays unpinned');
  });
  block(() => {
    // 6. The window menu's Unpin, seen by the smartboard
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    const b2 = B.addPage('Art'), ik2 = B.openPin(b2, P), uid2 = B.boardOf(b2).uid, W2 = B.winVal(b2, ik2).wid; NOW += 1000; sync();
    A.unpinWin(b, ik); NOW += 1000; A.round();
    const kB = `inst:${bOf(B, uid)}:${ikOf(B, uid, W)}`, pl = step(B, A);
    const iw = pl.writes.find(w => w.key === kB);
    ok(!pinOn(B, P) && !winOn(B, uid2, W2) && !!iw && !iw.del && !iw.value.pin && (B.recs.get(kB) || {}).value && (dataOf(B, uid, W) || {}).text === 'Old',
      `[6] Unpin from the laptop's window: the smartboard's windows of it go, the window kept is regular with the content, and its plan takes the pin off that window (${JSON.stringify([!!pinOn(B, P), !!winOn(B, uid2, W2), iw && iw.value && iw.value.pin, (dataOf(B, uid, W) || {}).text])})`);
    sync();
    // a window the smartboard never saw: opened from the tile and unpinned before a round
    const ik3 = A.addWindow(b, 'notes'); setText(A, b, ik3, 'Kept'); const P3 = A.pinWin(b, ik3, 'Reading'); NOW += 1000; sync();
    const old = pinOn(A, P3).data, ik4 = A.openPin(b, P3), W4 = A.winVal(b, ik4).wid;
    A.unpinWin(b, ik4); NOW += 1000; A.round();
    const pl2 = step(B, A), add = pl2.writes.find(w => w.type === 'inst' && !w.del && w.value.wid === W4), E = (mineOf(B, uid) || { w: {} }).w[W4];
    ok(!!add && !!E && E.p.pin && E.p.pin.v && E.p.pin.h === NULL_H && E.p.data && E.p.data.h === Merge.partH('data', old),
      `[6] a window the smartboard never saw, pinned and unpinned on the laptop: its plan adds it with a version of its pin that is null and the pin's old content (${JSON.stringify(E && [E.p.pin, E.p.data && E.p.data.h === Merge.partH('data', old)])})`);
  });
  block(() => {
    // 7. A page with a window of the pin deleted: the pin stays
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Period 3'); A.editPin(P, 'Stays'); NOW += 1000; sync();
    const b2 = B.addPage('Art'), uid2 = B.boardOf(b2).uid; B.openPin(b2, P); NOW += 1000; sync();
    A.delPage(bOf(A, uid2)); NOW += UNDO + 5000; sync(4);
    ok([A, B].every(d => textOf(d, P) === 'Stays' && !bOf(d, uid2)), `[7] a page with a window of the pin deleted: the page goes, the pin stays on both (${[A, B].map(d => [textOf(d, P), !!bOf(d, uid2)])})`);
  });
  block(() => {
    // 8. A pin's language: the later wins, and it never brings back an unpinned pin
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    A.langPin(P, 'es'); NOW += 5; B.langPin(P, 'ru'); NOW += 1000; sync(4);
    ok([A, B].every(d => (pinOn(d, P) || {}).language === 'ru'), `[8] a pin's language changed on both: the later on both (${[A, B].map(d => (pinOn(d, P) || {}).language)})`);
    A.unpinClosed(P); NOW += 5; B.langPin(P, 'uk'); NOW += 1000; sync(4);
    ok([A, B].every(d => !pinOn(d, P)), '[8] a language chosen unseen never brings back a pin unpinned elsewhere');
  });
  block(() => {
    // 9. A Picture pin over 32,768 characters: in Photos, whole on the other device, and a new pin waits for its picture
    const { A, B, b, ik, sync } = pair();
    const pic = picURL('png', 30000, 77);
    A.put(`data:${b}:${ik}`, 'data', { text: 'pic', img: pic }); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'Our picture'); NOW += 1000; sync();
    const e = (fileOf(A).pinned || { instances: [] }).instances.find(i => i.wid === P);
    ok(!!e && e.data && e.data.img && typeof e.data.img.b21photo === 'string' && !!(e.vh && e.vh.data) && (B.pinData(P) || {}).img === pic,
      `[9] a pin's picture is named in Photos in the laptop's file, with its fingerprint, and the smartboard has it whole (${JSON.stringify(e && [e.data && e.data.img, e.vh])})`);
    const ik2 = A.addWindow(b, 'notes'), pic2 = picURL('png', 30000, 78);
    A.put(`data:${b}:${ik2}`, 'data', { text: 'pic2', img: pic2 }); const P2 = A.pinWin(b, ik2, 'Second'); NOW += 1000; A.round();
    const f2 = (fileOf(A).pinned.instances.find(i => i.wid === P2) || {}).data;
    B.picMiss = new Set([f2 && f2.img && f2.img.b21photo]); sync(2);
    const waited = !pinOn(B, P2);
    B.picMiss = null; sync(2);
    ok(waited && (B.pinData(P2) || {}).img === pic2, `[9] a pin new to the smartboard waits, whole, for its picture, then comes with it (${waited}, ${!!pinOn(B, P2)})`);
  });
  block(() => {
    // 10. A board with no pins writes sync.v 2, byte for byte as 2026.11.29-4 does
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid;
    A.type(b, ik); NOW += 1000; sync();
    const twin = d => {
      const t = new Device(d.label, { pages: false });
      t.recs = new Map(Array.from(d.recs, ([k, r]) => [k, clone(r)]));
      t.link = { sync: clone(d.link.sync), mines: new Map(Array.from(d.link.mines, ([u, m]) => [u, clone(m)])) };
      t.folder = new Folder(d.folder.name); for (const [n, x] of d.folder.files) t.folder.write(n, x);
      Object.assign(t, { folderName: d.folderName, view: new Map(d.view), linked: true, first: false, mode: null, peers: new Map(d.peers), styleBase: clone(d.styleBase), lastWid: d.lastWid });
      asRel(t, Merge29, '29');
      return t;
    };
    const A29 = twin(A);
    for (const d of [A, A29]) d.put(`data:${b}:${ik}`, 'data', { text: 'same' }, { quiet: true });
    const ik2 = B.addWindow(bOf(B, uid), 'notes'); NOW += 1000; B.round(); B.delWin(bOf(B, uid), ik2); NOW += 1000; B.round();
    A.deliver(B); A29.view.set(B.fileName(), A.view.get(B.fileName()));
    A.round(); A29.round();
    const tA = A.folder.files.get(A.fileName()), t29 = A29.folder.files.get(A.fileName()), o = JSON.parse(tA);
    const strip = d => JSON.stringify(Array.from(d.link.mines.values()).map(M => Object.assign({}, M, { w: Object.fromEntries(Object.entries(M.w).map(([w, mw]) => [w, Object.assign({}, mw, { p: Object.fromEntries(Object.entries(mw.p).filter(([k, E]) => !((k === 'pin' || k === 'name') && !E.v))) })])) })));
    ok(o.sync.v === 2 && !('pinned' in o) && !instsOf(o).some(i => 'pin' in i || (i.v && i.v.pin)), `[10] a board with no pins writes sync.v 2, with no pinned block and no pin on any window (${o.sync.v})`);
    ok(tA === t29 && A.link.sync.partsH === A29.link.sync.partsH && strip(A) === strip(A29),
      `[10] its file is byte for byte what 2026.11.29-4 writes for the same records and ledger, with the same parts fingerprint, and the same ledger, keep and window fingerprints too (${tA === t29}, ${A.link.sync.partsH === A29.link.sync.partsH}, ${strip(A) === strip(A29)})`);
    asRel(A29, null); const w0 = A29.writes; NOW += 1000; A29.round();
    ok(A29.writes === w0, '[10] a device updated from 2026.11.29-4 with no pins writes nothing on its next round');
  });
  block(() => {
    // 11. Above 2 from the first pin, for good
    const { A, B, b, ik, sync } = pair();
    const was = [sv(A), sv(B)];
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; A.round();
    ok(was.every(v => v === 2) && sv(A) > 2 && newerTo29(A) && !!fileOf(A).pinned, `[11] the laptop's first file with a pin is above sync.v 2, a newer 21Board's to 2026.11.29-4, with a pinned block (${was}, ${sv(A)})`);
    sync();
    ok(sv(B) > 2 && newerTo29(B) && !!fileOf(B).pinned, `[11] the smartboard's too, once it has the pin (${sv(B)})`);
    A.unpinClosed(P); NOW += 1000; sync(); NOW += 31 * DAY; sync(); NOW += DAY; sync();
    const gone = d => { const f = fileOf(d); return f.sync.v > 2 && newerTo29(d) && !!f.pinned && !!f.pinned.v && !(f.pinned.instances || []).length && !(f.pinned.gone || []).length; };
    ok([A, B].every(gone) && !((mineOf(A, PU) || {}).wgone || {})[P], `[11] unpinned and its tombstone collected 31 days on: both files stay above 2, with a pinned block holding only its version (${[A, B].map(d => JSON.stringify(fileOf(d).pinned))})`);
  });
  block(() => {
    // 12. Reading: 1, 2, and SYNC_V; one above is newer; pins only from a SYNC_V file
    const { A, b, ik, sync } = pair();
    A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    const f = fileOf(A), with_ = v => { const o = clone(f); o.sync.v = v; return o; };
    const d1 = Merge.decode(with_(1), H), d2 = Merge.decode(with_(2), H), d3 = Merge.decode(with_(Merge.SYNC_V), H), dN = Merge.decode(with_(Merge.SYNC_V + 1), H);
    const pinned = r => !!r && !!r.peer && r.peer.pages.has(PU), pinParts = r => !!r && !!r.peer && Array.from(r.peer.pages.values()).some(p => Array.from(p.wins.values()).some(w => w.parts.pin));
    ok(d1 && d1.peer && d2 && d2.peer && pinned(d3) && pinParts(d3) && dN && dN.newer, `[12] sync.v 1, 2, and SYNC_V are read; one above SYNC_V is a newer 21Board's (${[!!(d1 && d1.peer), !!(d2 && d2.peer), pinned(d3), !!(dN && dN.newer)]})`);
    ok(!pinned(d1) && !pinned(d2) && !pinParts(d2), '[12] a file that says 2 adds no pin and sets no window’s pin, whatever it holds');
    const g = clone(f); delete g.pinned; g.board.uid = PU;
    const dg = Merge.decode(g, H);
    ok(!!dg && !!dg.peer && !dg.peer.pages.has(PU), '[12] a page whose uid is pinned-widgets is skipped, and a SYNC_V file without a pinned block adds no pins’ page');
    const dx = Merge.decode(with_(Merge.SYNC_V), Object.assign({}, H, { noPin: id => id === 'notes' })), px = dx && dx.peer && dx.peer.pages.get(PU);
    ok(!!px && px.wins.size === 0 && pinned(d3) && d3.peer.pages.get(PU).wins.size === 1, `[12] a pin of a widget the reader never pins (a district app) is skipped (${px && px.wins.size})`);
  });
  block(() => {
    // 13. A take brings every pin; the two folders' copies are then separate; switching back merges them by wid
    const { A, B, b, ik, folder: F1 } = pair();
    const P1 = A.pinWin(b, ik, 'P1'); A.editPin(P1, 'one'); NOW += 1000; exch([A, B]);
    const F2 = new Folder('Room 14'), C = new Device('cart');
    const cb = C.addPage('Art'); C.addWindow(cb, 'notes'); C.linkTo(F2); NOW += 1000;
    const b2 = A.addPage('Music'), ik2 = A.addWindow(b2, 'notes'), P2 = A.pinWin(b2, ik2, 'P2'); A.editPin(P2, 'two'); NOW += 1000;
    A.farewell();
    const fw = JSON.parse(F1.files.get(A.fileName())), has = (o, t) => ((o.pinned || {}).instances || []).some(i => i.data && i.data.text === t && i.v && i.v.exists);
    ok(has(fw, 'one') && has(fw, 'two'), '[13] the farewell file left in the first folder holds both pins, the one made since the last round too');
    step(B, A);
    ok(textOf(B, P1) === 'one' && textOf(B, P2) === 'two', `[13] and the smartboard there takes both (${textOf(B, P1)}, ${textOf(B, P2)})`);
    A.view = new Map(F2.files); A.linkTo(F2);
    const tk = JSON.parse(F2.files.get(A.fileName()));
    ok(has(tk, 'one') && has(tk, 'two'), '[13] the file the take’s own round writes in the new folder holds both pins, with their versions');
    exch([A, C]);
    const shows = d => !!d.ids().find(x => d.boardOf(x).name === 'Art');
    ok(shows(A) && textOf(A, P1) === 'one' && textOf(A, P2) === 'two' && textOf(C, P1) === 'one' && textOf(C, P2) === 'two' && (pinOn(C, P1) || {}).name === 'P1',
      `[13] the switch to Room 12's board: the laptop shows its pages and both pins, and Room 12 takes both (${[shows(A), textOf(A, P1), textOf(C, P1), textOf(C, P2)]})`);
    C.editPin(P1, 'cee'); NOW += 5; B.editPin(P1, 'bee'); NOW += 1000; exch([A, C]); B.round(); NOW += 1000;
    ok(textOf(A, P1) === 'cee' && textOf(C, P1) === 'cee' && textOf(B, P1) === 'bee', `[13] from then on the two copies are separate (${[textOf(A, P1), textOf(C, P1), textOf(B, P1)]})`);
    A.farewell(); A.view = new Map(F1.files); A.linkTo(F1); exch([A, B], 4);
    const all = d => d.pinList().filter(v => v.wid === P1 || (v.copyOf && v.copyOf.wid === P1)).map(v => textOf(d, v.wid)).sort().join();
    ok([A, B].every(d => all(d) === 'bee,cee' && textOf(d, P2) === 'two'), `[13] switching back merges them by wid: both versions of P1 are kept, one as a copy pin, and nothing is lost (${all(A)} / ${all(B)})`);
  });
  block(() => {
    // 13. A take into a folder whose board unpinned that pin: it comes back there, and nothing else there changes
    const { A, B, b, ik, folder: F1 } = pair();
    const P1 = A.pinWin(b, ik, 'P1'); A.editPin(P1, 'one'); NOW += 1000; exch([A, B]);
    const D = new Device('home'); D.view = new Map(F1.files); D.linkTo(F1); exch([A, B, D]);
    const F2 = new Folder('Room 14'), C = new Device('cart');
    const cb = C.addPage('Art'); C.addWindow(cb, 'notes'); C.linkTo(F2); NOW += 1000;
    D.farewell(); D.view = new Map(F2.files); D.linkTo(F2); exch([C, D]);
    const reached = textOf(C, P1) === 'one';
    C.unpinClosed(P1); NOW += 1000; exch([C, D]);
    const tomb = !pinOn(C, P1) && !!((mineOf(C, PU) || {}).wgone || {})[P1], before = pagesOnly(C);
    A.farewell(); A.view = new Map(F2.files); A.linkTo(F2); exch([A, C, D]);
    ok(reached && tomb && textOf(C, P1) === 'one' && textOf(D, P1) === 'one' && pagesOnly(C) === before,
      `[13] a take into a folder that unpinned P1: it comes back on every device there with the laptop's content, and nothing else of theirs changes (${[reached, tomb, textOf(C, P1), textOf(D, P1), pagesOnly(C) === before]})`);
  });
  block(() => {
    // 13. Joining (not a take) adds the device's pins; a first round deletes none
    const { A, B, b, ik, folder } = pair();
    const P = A.pinWin(b, ik, 'P'); A.editPin(P, 'ay'); NOW += 1000; exch([A, B]);
    const E = new Device('panel'), eb = E.addPage('Gym'), eik = E.addWindow(eb, 'notes'), PE = E.pinWin(eb, eik, 'Gym list'); E.editPin(PE, 'gym'); NOW += 1000;
    E.view = new Map(folder.files); E.linkTo(folder);
    const mode = E.linkedAs; exch([A, B, E]);
    ok(mode === 'join' && [A, B, E].every(d => textOf(d, P) === 'ay' && textOf(d, PE) === 'gym'), `[13] a device joining adds its pins, and its first round deletes none (${mode}; ${[A, B, E].map(d => [textOf(d, P), textOf(d, PE)])})`);
  });
  block(() => {
    // 14. gc: a pin's tombstone goes after 30 days once every device shows it
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'P'); NOW += 1000; sync();
    A.unpinClosed(P); NOW += 1000; sync();
    const T = d => ((mineOf(d, PU) || {}).wgone || {})[P];
    const held = !!T(A) && !!T(B);
    NOW += 29 * DAY; sync(); const still = !!T(A);
    NOW += 2 * DAY; sync(); NOW += DAY; sync();
    ok(held && still && !T(A) && !T(B) && !!(A.link.sync.dropped || {})[`${PU} ${P}`], `[14] a pin's tombstone is held for 30 days, then collected on both once both show it (${[held, still, !!T(A), !!T(B)]})`);
  });
  block(() => {
    // 15. A device on 2026.11.29-4, forced to update
    const { A, B, C, b, ik, sync } = pair(3, undefined, { 2: Merge29 });
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const bArt = A.addPage('Art'), bLab = A.addPage('Lab'), uArt = A.boardOf(bArt).uid, uLab = A.boardOf(bLab).uid;
    A.addWindow(bArt, 'notes'); NOW += 1000; sync();
    ok(C.canon() === A.canon() && sv(A) === 2 && sv(C) === 2, '[15] before any pin, the device on 2026.11.29-4 merges the others’ files as today');
    const P = A.pinWin(b, ik, 'Period 3'); A.editPin(P, 'Ava'); A.editPage(bArt, 'name'); const newName = A.boardOf(bArt).name; NOW += 1000;
    sync();
    ok(sv(A) > 2 && sv(B) > 2 && textOf(B, P) === 'Ava' && newerTo29(A) && newerTo29(B) && !C.pinList().length && C.boardOf(bOf(C, uArt)).name !== newName && sv(C) === 2,
      `[15] the laptop pins and renames a page in one round: its file and the smartboard's are above 2; the device on 2026.11.29-4 takes neither the pin nor the name, and writes its own sync.v 2 file (${[sv(A), sv(B), sv(C), C.boardOf(bOf(C, uArt)).name === newName]})`);
    setText(C, bOf(C, uid), ikOf(C, uid, W), 'Ben'); const cp = C.addPage('Gym'), uGym = C.boardOf(cp).uid; NOW += 1000; sync();
    const cps = d => winsOf(d, uid).filter(v => v.copyOf && v.copyOf.wid === W);
    const fine = d => !!bOf(d, uGym) && (winOn(d, uid, W) || {}).pin === P && noOwn(d, uid, W) && textOf(d, P) === 'Ava' && cps(d).length === 1 && !cps(d)[0].pin && cps(d)[0].copyOf.from === C.dev && (dataOf(d, uid, cps(d)[0].wid) || {}).text === 'Ben' && !copyPins(d, P).length;
    ok([A, B].every(fine) && cps(A)[0].wid === cps(B)[0].wid, `[15] it types “Ben” in the window pinned elsewhere and adds a page: the others take the page; the window stays pinned with “Ava” and no own content, and “Ben” is in one copy window beside it with its copy label; no copy pin (${[A, B].map(d => JSON.stringify([!!bOf(d, uGym), (winOn(d, uid, W) || {}).pin === P, noOwn(d, uid, W), textOf(d, P), cps(d).map(v => [v.copyOf.from === C.dev, (dataOf(d, uid, v.wid) || {}).text])])).join(' / ')})`);
    B.openPin(bOf(B, uLab), P); NOW += 1000; sync();
    C.delPage(bOf(C, uLab)); NOW += UNDO + 5000; sync();
    ok([A, B].every(d => textOf(d, P) === 'Ava'), '[15] it deletes a page that had a window of the pin: the others keep the pin');
    NOW += 31 * DAY; sync(); NOW += DAY; sync();
    ok(!!(mineOf(C, uLab) || {}).gone, `[15] its gc 31 days on collects nothing while the others’ files are newer to it (${JSON.stringify(!!(mineOf(C, uLab) || {}).gone)})`);
    const w0 = C.writes, k0 = JSON.stringify(Array.from(C.recs.keys()).sort());
    C.loseLedger(); NOW += 1000; sync();
    ok(C.writes === w0 && JSON.stringify(Array.from(C.recs.keys()).sort()) === k0, '[15] it loses its ledger: while a newer file is in the folder, its rounds merge and write nothing');
    asRel(C, null); NOW += 1000; sync(4);
    const upd = d => textOf(d, P) === 'Ava' && (winOn(d, uid, W) || {}).pin === P && noOwn(d, uid, W) && cps(d).length === 1 && (dataOf(d, uid, cps(d)[0].wid) || {}).text === 'Ben';
    ok([A, B, C].every(upd) && cps(C)[0].wid === cps(A)[0].wid && C.boardOf(bOf(C, uArt)).name === newName && sv(C) > 2 && A.canon() === C.canon(),
      `[15] once updated it rebuilds from its own file and deletes no pin anywhere: it has the pin with “Ava”, the window pinned with no own content, the same one copy window with “Ben”, the laptop's page name, and a file above 2 (${[A, B, C].map(d => JSON.stringify([textOf(d, P), (winOn(d, uid, W) || {}).pin === P, noOwn(d, uid, W), cps(d).length])).join(' / ')}; ${sv(C)})`);
    ok(quiet(sync), '[15] and a further exchange writes nothing');
  });
  block(() => {
    // 16. A device on this release joining a folder with an older device's file beside a newer one
    const { A, B: C, b, ik, folder, sync } = pair(2, undefined, { 1: Merge29 });
    const P = A.pinWin(b, ik, 'P'); A.editPin(P, 'ann'); NOW += 1000; sync();
    const gym = C.addPage('Gym'), uGym = C.boardOf(gym).uid; NOW += 1000; sync();
    const D = new Device('home'); D.view = new Map(folder.files); D.linkTo(folder); exch([A, C, D]);
    const lab = D.addPage('Lab'), uLab = D.boardOf(lab).uid; NOW += 1000; exch([A, C, D]);
    ok(textOf(D, P) === 'ann' && !!bOf(D, uGym) && sv(D) > 2 && !bOf(C, uLab) && !!bOf(A, uLab), `[16] a new device merges both, has the laptop's pin and the older device's page, and writes above 2; the older device still takes nothing from either (${[textOf(D, P), !!bOf(D, uGym), sv(D), !!bOf(C, uLab)]})`);
  });
  block(() => {
    // 17. Closing a pinned window is quiet
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    setText(A, b, ik, 'Old'); NOW += 1000; sync();
    const P = A.pinWin(b, ik, 'P'); A.editPin(P, 'New'); NOW += 1000; sync();
    const kB = `inst:${bOf(B, uid)}:${ikOf(B, uid, W)}`;
    A.closePinned(b, ik); NOW += 1000; A.round();
    const pl = step(B, A), sp = pl.summary.pages[uid];
    ok(pl.writes.some(w => w.key === kB && w.del) && !!sp && !sp.risky && sp.onlyPinsClosed === true && textOf(B, P) === 'New', `[17] a pinned window closed on the laptop: the smartboard's plan deletes it, not risky, and only pinned windows closed on that page (${JSON.stringify(sp && [sp.risky, sp.onlyPinsClosed])})`);
    sync();
    const ik2 = A.openPin(b, P), W2 = A.winVal(b, ik2).wid; NOW += 1000; sync();
    A.closePinned(b, ik2); B.moveWin(bOf(B, uid), ikOf(B, uid, W2)); NOW += 1000; sync(4);
    ok([A, B].every(d => !winOn(d, uid, W2)), '[17] closed on the laptop while the smartboard moved it, unseen: it stays closed on both');
    const ik3 = A.openPin(b, P), W3 = A.winVal(b, ik3).wid; NOW += 1000; sync();
    A.closePinned(b, ik3); B.ownWrite(bOf(B, uid), ikOf(B, uid, W3), { text: 'Older' }); NOW += 1000; sync(4);
    const back = d => (winOn(d, uid, W3) || {}).pin === P && noOwn(d, uid, W3) && winsOf(d, uid).some(v => v.copyOf && v.copyOf.wid === W3 && !v.pin && (dataOf(d, uid, v.wid) || {}).text === 'Older');
    ok([A, B].every(back), `[17] closed while an older tab on the smartboard wrote its own content, unseen: the window comes back on both, pinned, with that content in a copy window beside it (${[A, B].map(d => JSON.stringify([(winOn(d, uid, W3) || {}).pin === P, noOwn(d, uid, W3)]))})`);
  });
  block(() => {
    // 18. The pins' summary names the pins a round changed, and is risky when one is emptied
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'P'); A.editPin(P, 'x'); NOW += 1000; sync();
    A.editPin(P, 'y'); NOW += 1000; A.round();
    const s1 = (step(B, A).summary.pages || {})[PU];
    A.del('pdata:' + A.pinRecs(P).ik); NOW += 1000; A.round();
    const s2 = (step(B, A).summary.pages || {})[PU];
    ok(!!s1 && (s1.wids || []).includes(P) && !s1.risky && !!s2 && (s2.wids || []).includes(P) && s2.risky, `[18] the pins' summary names the pin a round changed, and is risky when its content is emptied (${JSON.stringify([s1 && [s1.wids, s1.risky], s2 && [s2.wids, s2.risky]])})`);
  });
  block(() => {
    // 19. Bring back reaches the other device, also after the tombstone was collected; both at once: one pin
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Kept'); A.editPin(P, 'kept'); NOW += 1000; sync();
    const e = A.unpinClosed(P); NOW += 1000; sync();
    const gone = !pinOn(B, P);
    A.bringBack(e); NOW += 1000; A.round();
    const pl = step(B, A), pb = pinOn(B, P);
    ok(gone && !!pb && pb.name === 'Kept' && textOf(B, P) === 'kept' && same(pb.rect, e.pin.rect) && ((pl.summary.pages[PU] || {}).wids || []).includes(P) && quiet(sync),
      `[19] unpinned with no window, then brought back on the laptop: the smartboard has it back with its name, content, and size, and nobody writes again after (${[gone, !!pb, textOf(B, P)]})`);
    const e2 = A.unpinClosed(P); NOW += 1000; sync(); NOW += 31 * DAY; sync(); NOW += DAY; sync();
    const collected = !((mineOf(A, PU) || {}).wgone || {})[P] && !((mineOf(B, PU) || {}).wgone || {})[P] && !!(B.link.sync.dropped || {})[`${PU} ${P}`];
    A.bringBack(e2); NOW += 1000; sync();
    ok(collected && textOf(B, P) === 'kept', `[19] the same 31 days on, its tombstone collected on both and noted as dropped: it still comes back (${[collected, textOf(B, P)]})`);
    const e3 = A.unpinClosed(P); NOW += 1000; sync();
    A.bringBack(e3); B.bringBack(clone(e3)); NOW += 1000; sync(4);
    ok([A, B].every(d => d.pinList().filter(v => v.wid === P).length === 1 && !copyPins(d, P).length && textOf(d, P) === 'kept'), '[19] brought back on both at once: one pin, no copy');
  });
  block(() => {
    // 20. A number moved at start makes no version, and the other device writes nothing
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, ik2 = A.addWindow(b, 'notes'), W2 = A.winVal(b, ik2).wid;
    const P = A.pinWin(b, ik2, 'P'); NOW += 1000; sync();
    const nB = ikOf(B, uid, W2), ik3 = A.moveNum(b, ik2, Merge.PIN_N);
    const st = Merge.stamp(A.ledger(), A.readLocal(), { dev: A.dev, ctr: A.link.sync.ctr || 0, maxSeen: A.link.sync.maxSeen || 0, now: A.now() });
    const wA = A.writes, wB = B.writes; NOW += 1000; sync();
    const inst = (instsOf(fileOf(A)).find(i => i.wid === W2) || {}).instance;
    ok(st.stamped === 0 && ((st.ledger.mine[uid] || { w: {} }).w[W2] || {}).ikey === ik3 && A.writes === wA + 1 && inst === Merge.PIN_N && B.writes === wB && ikOf(B, uid, W2) === nB,
      `[20] a pinned window moved to ${Merge.PIN_N} at start: the stamp makes no version and notes its new key; the laptop writes its file once, with the new number, and the smartboard writes nothing and keeps its own (${[st.stamped, A.writes - wA, inst, B.writes - wB, ikOf(B, uid, W2)]})`);
    const bArt = A.addPage('Art'), uArt = A.boardOf(bArt).uid, ikP = A.openPin(bArt, P), WP = A.winVal(bArt, ikP).wid;
    const ikR = A.moveNum(b, A.addWindow(b, 'notes'), Merge.PIN_N + 3), WR = A.winVal(b, ikR).wid; NOW += 1000; sync();
    ok(ikOf(B, uArt, WP) === `notes:${Merge.PIN_N}` && +(ikOf(B, uid, WR) || 'x:0').split(':')[1] < Merge.PIN_N,
      `[20] a window new to the smartboard that shows a pin takes its lowest free number from ${Merge.PIN_N} (the file's when free); a regular one never takes one from ${Merge.PIN_N} (${ikOf(B, uArt, WP)}, ${ikOf(B, uid, WR)})`);
  });
  block(() => {
    // 21. Delete this copy, and Bring back of a copy pin
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'Period 3'); NOW += 1000; sync();
    A.editPin(P, 'Ann'); NOW += 5; B.editPin(P, 'Bob'); NOW += 1000; sync(4);
    const Pc = (copyPins(A, P)[0] || {}).wid;
    const e = A.deleteCopyPin(Pc); NOW += 1000; sync();
    ok(!!Pc && !pinOn(B, Pc) && [A, B].every(d => textOf(d, P) === 'Bob'), '[21] Delete this copy: the copy pin goes on both, and the pin it copies is untouched');
    A.bringBack(e); NOW += 1000; sync();
    ok([A, B].every(d => copyPins(d, P).length === 1 && (pinOn(d, Pc) || {}).copyOf) && quiet(sync), '[21] brought back: once on both, with its copy label, no further copy, and nobody writes again after');
    const e2 = A.deleteCopyPin(Pc); NOW += 1000; sync(); NOW += 31 * DAY; sync(); NOW += DAY; sync();
    const collected = !((mineOf(A, PU) || {}).wgone || {})[Pc] && !((mineOf(B, PU) || {}).wgone || {})[Pc];
    A.bringBack(e2); NOW += 1000; sync();
    ok(collected && [A, B].every(d => copyPins(d, P).length === 1 && (pinOn(d, Pc) || {}).copyOf) && quiet(sync), `[21] the same after both collected its tombstone (${collected})`);
  });
  block(() => {
    // 22. Unpin from Settings with windows on two pages
    const { A, B, b, ik, sync } = pair();
    const uid = A.boardOf(b).uid, W = A.winVal(b, ik).wid;
    const P = A.pinWin(b, ik, 'P'); NOW += 1000; sync();
    const bArt = B.addPage('Art'), uArt = B.boardOf(bArt).uid, WA = B.winVal(bArt, B.openPin(bArt, P)).wid; NOW += 1000; sync();
    A.unpinClosed(P); NOW += 1000; A.round();
    const pl = step(B, A), s = pl.summary.pages;
    ok(!pinOn(B, P) && !winOn(B, uid, W) && !winOn(B, uArt, WA) && (s[uid] || {}).onlyPinsClosed === true && (s[uArt] || {}).onlyPinsClosed === true && !pl.writes.some(w => w.type === 'inst' && !w.del && w.value.wid === W),
      `[22] unpinned from Settings with windows on two pages: the smartboard has neither window nor the pin, both pages only closed pinned windows, and no window there keeps the content (${JSON.stringify([!!pinOn(B, P), (s[uid] || {}).onlyPinsClosed, (s[uArt] || {}).onlyPinsClosed])})`);
  });
  block(() => {
    // 23. A lost ledger on this release, rebuilt from its own file
    const { A, B, b, ik, sync } = pair();
    const P1 = A.pinWin(b, ik, 'P1'), ik2 = A.addWindow(b, 'notes'), P2 = A.pinWin(b, ik2, 'P2'); NOW += 1000; sync();
    A.unpinClosed(P2); NOW += 1000; sync();
    A.loseLedger(); NOW += 1000; A.round();
    const M = mineOf(A, PU);
    ok(!!M && !!M.w[P1] && !!(M.wgone || {})[P2], `[23] a lost ledger rebuilt from the device's own file has the pins' page, with the pin and the tombstone (${JSON.stringify(M && [Object.keys(M.w), Object.keys(M.wgone || {})])})`);
    sync();
    ok([A, B].every(d => !!pinOn(d, P1) && !pinOn(d, P2)) && quiet(sync), '[23] the next exchange deletes and brings back nothing, and nobody writes again after');
  });
  block(() => {
    // 24. Bring back of an older copy: the pin comes back with that content, under its wid
    const { A, B, b, ik, sync } = pair();
    const P = A.pinWin(b, ik, 'P'); A.editPin(P, 'Old'); NOW += 1000; sync();
    const eB = { pin: clone(B.pinRecs(P).pin.value), data: clone(B.pinData(P)), conf: null };
    A.editPin(P, 'New'); A.unpinClosed(P); NOW += 1000; sync();
    const lost = !pinOn(B, P);
    B.bringBack(eB); NOW += 1000; sync();
    ok(lost && textOf(A, P) === 'Old' && textOf(B, P) === 'Old', `[24] the smartboard brings back its older copy: the laptop's pin holds “Old”, under the same wid (${[lost, textOf(A, P), textOf(B, P)]})`);
  });
}

// ---------------------------------------------------------------------
// A saved 21Timer window becomes a Timer as 21Board starts (timer21Start), with a wid every device makes the same; a
// saved Picture window a Player (movedStart)
// ---------------------------------------------------------------------
function timers() {
  console.log('21Timer windows that become Timers, and Picture windows that become Players');
  const T21 = (c, o = {}) => Object.assign({ widgetId: '21timer', n: 1, open: true, rect: { x: 100, y: 100, w: 420, h: 330 }, z: 3, maximized: false, createdAt: c, wid: `21timer@${c}` }, o);
  const kinds = (d, uid) => ({ timers: winsOf(d, uid).filter(v => v.widgetId === 'timer'), old: winsOf(d, uid).filter(v => v.widgetId === '21timer'), copies: winsOf(d, uid).filter(v => v.copyOf) });
  block(() => {
    // 1. Two devices on this release each turn the same 21Timer window into a Timer
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid, c = NOW - 5000;
    A.put(`inst:${b}:21timer:1`, 'inst', T21(c)); NOW += 1000; sync();
    const had = kinds(B, uid).old.length === 1;
    timer21Start(A); timer21Start(B); NOW += 1000; sync(4);
    const wid = Merge.timerWid(T21(c)), k = [A, B].map(d => kinds(d, uid));
    ok(had && wid === `timer@${c}.21timer` && k.every(x => x.timers.length === 1 && x.timers[0].wid === wid && !x.old.length && !x.copies.length) && A.canon() === B.canon(),
      `[1] the same 21Timer window turned into a Timer on two devices: after an exchange, both show one Timer with the same wid, no copy, and no 21Timer (${JSON.stringify(k.map(x => [x.timers.map(v => v.wid), x.old.length, x.copies.length]))})`);
  });
  block(() => {
    // 2. A device on an older release moves its 21Timer window after the others turned it into a Timer, unseen
    const { A, B, C, b, sync } = pair(3);
    const uid = A.boardOf(b).uid, c = NOW - 5000;
    A.put(`inst:${b}:21timer:1`, 'inst', T21(c)); NOW += 1000; sync();
    timer21Start(A); timer21Start(B);
    C.moveWin(bOf(C, uid), '21timer:1');   // (an older release: no Timer for it there)
    NOW += 1000; sync(4);
    const back = [A, B].every(d => kinds(d, uid).old.length === 1);
    timer21Start(A); timer21Start(B); NOW += 1000; sync(4);
    const wid = Merge.timerWid(T21(c)), k = [A, B, C].map(d => kinds(d, uid));
    ok(k.every(x => x.timers.length === 1 && x.timers[0].wid === wid && !x.old.length && !x.copies.length) && A.canon() === B.canon() && B.canon() === C.canon(),
      `[2] an older device moved its 21Timer meanwhile: after the exchange (it came back: ${back}) and the new devices' next start, every device shows one Timer and no 21Timer (${JSON.stringify(k.map(x => [x.timers.map(v => v.wid), x.old.length, x.copies.length]))})`);
  });
  const PIC = (c, o = {}) => Object.assign({ widgetId: 'image', n: 1, open: true, rect: { x: 300, y: 200, w: 360, h: 310 }, z: 4, maximized: false, createdAt: c, wid: `image@${c}`, language: 'uk' }, o);
  const pics = (d, uid) => ({ players: winsOf(d, uid).filter(v => v.widgetId === 'youtube-player'), old: winsOf(d, uid).filter(v => v.widgetId === 'image'), copies: winsOf(d, uid).filter(v => v.copyOf) });
  const photo = picURL('jpeg', 45000, 61);
  block(() => {
    // 3. Two devices on this release each turn the same Picture window into a Player
    const { A, B, b, sync } = pair();
    const uid = A.boardOf(b).uid, c = NOW - 5000;
    A.put(`inst:${b}:image:1`, 'inst', PIC(c)); A.put(`data:${b}:image:1`, 'data', { src: photo, w: 400, h: 300, name: 'Lake.jpg', bytes: 45000 }); A.put(`conf:${b}:image:1`, 'conf', { fit: 'fill' });
    NOW += 1000; sync();
    const had = pics(B, uid).old.length === 1;
    movedStart(A); movedStart(B); NOW += 1000; sync(4);
    const wid = Merge.movedWid('image', PIC(c)), k = [A, B].map(d => pics(d, uid)), dd = [A, B].map(d => dataOf(d, uid, wid) || {});
    ok(had && wid === `youtube-player@${c}.image` && k.every(x => x.players.length === 1 && x.players[0].wid === wid && x.players[0].language === 'uk' && !x.old.length && !x.copies.length) &&
      dd.every(x => x.picture && x.picture.src === photo && x.picture.name === 'Lake.jpg' && x.videoId === null) && A.canon() === B.canon(),
      `[3] the same Picture window turned into a Player on two devices: after an exchange, both show one Player with the same wid, picture, and language, no copy, and no Picture (${JSON.stringify(k.map(x => [x.players.map(v => v.wid), x.old.length, x.copies.length]))})`);
    const conf = [A, B].map(d => { const bb = bOf(d, uid), i = d.insts(bb).find(r => r.value.wid === wid); return i && (d.recs.get(`conf:${bb}:youtube-player:${i.value.n}`) || {}).value; });
    ok(conf.every(x => x && x.fit === 'fill'), `[3] and its Crop to fill (${JSON.stringify(conf)})`);
  });
  block(() => {
    // 4. A device on an older release moves its Picture window after the others turned it into a Player, unseen
    const { A, B, C, b, sync } = pair(3);
    const uid = A.boardOf(b).uid, c = NOW - 5000;
    A.put(`inst:${b}:image:1`, 'inst', PIC(c)); A.put(`data:${b}:image:1`, 'data', { src: photo, w: 400, h: 300, name: 'Lake.jpg', bytes: 45000 });
    NOW += 1000; sync();
    movedStart(A); movedStart(B);
    C.moveWin(bOf(C, uid), 'image:1');   // (an older release: no Player for it there)
    NOW += 1000; sync(4);
    const back = [A, B].every(d => pics(d, uid).old.length === 1);
    movedStart(A); movedStart(B); NOW += 1000; sync(4);
    const wid = Merge.movedWid('image', PIC(c)), k = [A, B, C].map(d => pics(d, uid));
    ok(k.every(x => x.players.length === 1 && x.players[0].wid === wid && !x.old.length && !x.copies.length) && [A, B, C].every(d => ((dataOf(d, uid, wid) || {}).picture || {}).src === photo) &&
      A.canon() === B.canon() && B.canon() === C.canon(),
      `[4] an older device moved its Picture window meanwhile: after the exchange (it came back: ${back}) and the new devices' next start, every device shows one Player with the picture, and no Picture (${JSON.stringify(k.map(x => [x.players.map(v => v.wid), x.old.length, x.copies.length]))})`);
  });
  // The later change wins between a Picture window an older device changed and the Player it became elsewhere.
  const volcano = picURL('jpeg', 46000, 77), VID = 'dQw4w9WgXcQ';
  const showing = (d, uid, wid) => { const x = dataOf(d, uid, wid) || {}; return x.picture ? x.picture.name : x.videoId || null; };
  for (const [n, what, want] of [[5, 'picks another picture after', 'Volcano.jpg'], [6, 'only moves its Picture window after a video was shown in', VID]]) block(() => {
    // 5. A device on an older release picks another picture in its Picture window after the others turned it into a
    // Player, unseen. 6. It only moves the window, after a video was shown in that Player: the video stays.
    const { A, B, C, b, sync } = pair(3);
    const uid = A.boardOf(b).uid, c = NOW - 5000, wid = Merge.movedWid('image', PIC(c));
    A.put(`inst:${b}:image:1`, 'inst', PIC(c)); A.put(`data:${b}:image:1`, 'data', { src: photo, w: 400, h: 300, name: 'Lake.jpg', bytes: 45000 });
    NOW += 1000; sync();
    movedStart(A); movedStart(B); NOW += MIN;
    if (n === 6) { const i = A.insts(b).find(r => r.value.wid === wid).value; A.put(`data:${b}:youtube-player:${i.n}`, 'data', { videoId: VID, videoUrl: `https://youtu.be/${VID}`, history: [] }); NOW += MIN; }
    const bc = bOf(C, uid);
    if (n === 5) { C.put(`data:${bc}:image:1`, 'data', { src: volcano, w: 400, h: 300, name: 'Volcano.jpg', bytes: 46000 }); C.touchWin(bc, 'image:1'); } else C.moveWin(bc, 'image:1');
    NOW += 1000; sync(4);
    movedStart(A); movedStart(B); NOW += 1000; sync(4);
    const k = [A, B, C].map(d => pics(d, uid)), got = [A, B, C].map(d => showing(d, uid, wid));
    ok(k.every(x => x.players.length === 1 && x.players[0].wid === wid && !x.old.length && !x.copies.length) && got.every(x => x === want) && A.canon() === B.canon() && B.canon() === C.canon(),
      `[${n}] an older device ${what} the Player: after the exchange and the new devices' next start, every device shows one Player, with ${want}, and no Picture (${JSON.stringify(got)})`);
  });
  block(() => {
    // 7. A device away since its Picture window showed Lake updates and starts before it hears that an older device
    // picked Volcano there meanwhile: its Player's Lake is as old as Lake, and Volcano, picked later, wins.
    const { A, B, C, b, sync } = pair(3);
    const uid = A.boardOf(b).uid, c = NOW - 5000, wid = Merge.movedWid('image', PIC(c));
    A.put(`inst:${b}:image:1`, 'inst', PIC(c)); A.put(`data:${b}:image:1`, 'data', { src: photo, w: 400, h: 300, name: 'Lake.jpg', bytes: 45000 });
    NOW += 1000; sync();
    A.away = true; NOW += DAY;
    const bc = bOf(C, uid);
    C.put(`data:${bc}:image:1`, 'data', { src: volcano, w: 400, h: 300, name: 'Volcano.jpg', bytes: 46000 }); C.touchWin(bc, 'image:1');
    NOW += 1000; sync(2);
    A.away = false; NOW += DAY; movedStart(A); NOW += 1000; sync(4);
    movedStart(A); NOW += 1000; sync(4);
    const k = [A, B, C].map(d => pics(d, uid)), got = [A, B, C].map(d => showing(d, uid, wid));
    ok(k.every(x => x.players.length === 1 && x.players[0].wid === wid && !x.old.length && !x.copies.length) && got.every(x => x === 'Volcano.jpg') && A.canon() === B.canon() && B.canon() === C.canon(),
      `[7] a device that was away starts before it hears of a picture an older device picked meanwhile: after its next start, every device shows one Player, with Volcano.jpg, and no Picture (${JSON.stringify(got)})`);
  });
}

// ---------------------------------------------------------------------
// 3. The randomized run, and the proof that its oracle bites
// ---------------------------------------------------------------------
// Runs are shared out between worker threads (MERGE_THREADS, default: the CPUs, at most 4), each running a range of seeds.
const THREADS = Math.max(1, Math.min(+process.env.MERGE_THREADS || os.cpus().length, 4));
function runRange({ from, to, nDev, steps, variant }) {
  const out = { runs: 0, bad: {}, copies: 0, wins: 0, lost: 0, back: 0, first: null };
  for (let i = from; i < to; i++) {
    let r;
    try { r = variant ? runWith(variant, i, nDev, steps) : run(i, nDev, steps); }
    catch (err) { out.bad.crash = (out.bad.crash || 0) + 1; if (!out.first) out.first = `seed ${i}: ${err.stack}`; continue; }
    out.runs++; out.copies += r.copies; out.wins += r.wins;
    if (r.lost.length) out.lost++;
    if (r.back.length || !r.converged) out.back++;
    const why = [!r.converged && 'converged', !r.quiet && 'quiet', r.lost.length && 'lost', r.twice.length && 'twice', r.pending && 'pending', r.back.length && 'back',
      r.needless.length && 'needless', r.reverted.length && 'reverted', r.unlinked.length && 'unlinked', r.style.length && 'style', r.kept.length && 'kept', r.langs.length && 'language', (r.pinBad || []).length && 'pins', r.photos.length && 'photos'].filter(Boolean);
    for (const w of why) out.bad[w] = (out.bad[w] || 0) + 1;
    if (why.length && !out.first) out.first = `seed ${i}: ${why.join(', ')} ${JSON.stringify({ lost: r.lost.slice(0, 5), twice: r.twice.slice(0, 3), back: r.back.slice(0, 3), needless: r.needless.slice(0, 2), reverted: r.reverted.slice(0, 3), unlinked: r.unlinked.slice(0, 3), style: r.style, kept: r.kept, langs: r.langs.slice(0, 3), pins: (r.pinBad || []).slice(0, 3), photos: r.photos.slice(0, 3) })}`;
  }
  return out;
}
function inWorkers(job, runs) {
  const per = Math.ceil(runs / THREADS), parts = [];
  for (let k = 0; k < THREADS && k * per < runs; k++) parts.push(Object.assign({}, job, { from: 1 + k * per, to: 1 + Math.min(runs, (k + 1) * per) }));
  return Promise.all(parts.map(p => new Promise((res, rej) => {
    const w = new Worker(__filename, { workerData: p });
    w.once('message', res); w.once('error', rej);
  }))).then(rs => rs.reduce((a, r) => {
    a.runs += r.runs; a.copies += r.copies; a.wins += r.wins; a.lost += r.lost; a.back += r.back; a.first = a.first || r.first;
    for (const [k, v] of Object.entries(r.bad)) a.bad[k] = (a.bad[k] || 0) + v;
    return a;
  }, { runs: 0, bad: {}, copies: 0, wins: 0, lost: 0, back: 0, first: null }));
}
async function randomized(scale) {
  console.log(`\nThe randomized run (§12.2; ${THREADS} thread${THREADS > 1 ? 's' : ''})`);
  const t0 = Date.now();
  // (and runs where two or more devices set up the folder at once, each finding it empty, atOnce being how often a
  // set-up does. Such runs found the gaps fixed in 2026.11.17-1, which 2026.11.16-3 had too: with 3 devices, seeds 952
  // (a take, then a stale tab), 635 (a deleted window back), 809 (a page deleted just before Change…) and 1041 (Change…
  // without its farewell write, in this harness); with 5, 362 (both a take and a stale tab, and a deleted window back)
  // and 180 at 0.25 (oracle 7 keyed by text, not by window). The review's cases repeat each merge fix, since 362 and 180
  // lie past the 5-device ranges run here.)
  // (and runs with devices still on 2026.11.16-4, updated as they go, then one leaving for good (variant.old, see run).
  // Such runs found that a left device's file stayed for good while every other device kept its own text style: with 3
  // devices, seeds 15, 101, 109, 183, 289, 358 and 581.)
  // (and runs in Chrome, whose files carry no pictures: after every round, no window has lost an image this device had
  // (checkPics), and in the end every device has the same content but for its images. Then runs whose devices also move
  // between Chrome and a folder, and end in the folder with the same content, images and all. And runs in Chrome where two
  // devices go live and end it as they go: neither lacks an image the other has, no file in Chrome has one, and it settles.)
  // (Never fewer runs to save time. Tyler: Board Sync gets the more thorough test.)
  const batches = [[2000, 3, 150], [500, 5, 300], [1200, 3, 150, { atOnce: 0.6 }], [500, 3, 150, { atOnce: 0.25 }], [300, 5, 300, { atOnce: 0.6 }], [100, 5, 300, { atOnce: 0.25 }],
    [600, 3, 150, { old: 0.7, atOnce: 0.3 }], [100, 5, 300, { old: 0.6, atOnce: 0.25 }], [800, 3, 150, { chrome: true }], [150, 5, 300, { chrome: true }], [500, 3, 150, { chrome: true, live: true }], [100, 5, 300, { chrome: true, live: true }], [800, 3, 150, { hop: true, jumps: 1e-9, away: false }], [150, 5, 300, { hop: true, jumps: 1e-9, away: false }]];
  const what = v => (v && v.chrome ? `, in Chrome, with images${v.live ? ', two of them live now and then' : ''}` : v && v.hop ? ', from Chrome to the folder another uses, and back, with images' : '') + (v && v.old ? `, some devices on 2026.11.16-4 until a step of their own (${v.old}), and one then leaving for good` : '') + (v && v.atOnce ? `, two or more setting up the folder at once (${v.atOnce})` : '');
  for (const [n, nDev, steps, variant] of batches) {
    const runs = Math.round(n * scale), r = await inWorkers({ nDev, steps, variant }, runs);
    const total = Object.values(r.bad).reduce((a, b) => a + b, 0);
    ok(total === 0 && r.runs === runs, `${runs} runs × ${nDev} devices × ${steps} steps${what(variant)}: every oracle holds (${r.copies} copies over ${r.wins} windows)` + (total ? ` — ${JSON.stringify(r.bad)}; first: ${r.first}` : ''));
  }
  console.log(`  (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
async function bites(scale) {
  console.log('\nThe oracle bites');
  const n1 = Math.max(20, Math.round(100 * scale)), n2 = Math.max(30, Math.round(150 * scale));
  const lww = await inWorkers({ nDev: 3, steps: 150, variant: { lww: true } }, n1);
  ok(lww.lost > n1 * 0.3, `with plain last-write-wins content, typed work is lost (${lww.lost} of ${n1} runs)`);
  const draft = await inWorkers({ nDev: 3, steps: 150, variant: { draft: true } }, n2);
  const real = summer(false), first = summer(true);
  ok(!real && first, `the summer (a laptop unused for 75 days while the smartboard deletes a page): the page stays deleted, and with the first draft’s rules for removing files and collecting tombstones it comes back (${first ? 'it did' : 'it didn’t'}; ${draft.back} of ${n2} random runs too)`);
}
// drive-critic/relink-sim.js's summer, on these devices: does the page the smartboard deleted come back?
function summer(draft) {
  const run1 = () => {
    rnd = seeded(7); NOW = Date.UTC(2027, 5, 10, 13); uidN = 0; LOG = newLog(); LOG.n = 0; PHOTOS.clear(); PICS.clear();
    const folder = new Folder('Room 12'), L = new Device('laptop'), S = new Device('board');
    const keep = L.addPage('Vocab'), b = L.addPage('Seating');
    L.addWindow(keep, W.NOTES); L.addWindow(b, W.NOTES);
    L.linkTo(folder); S.deliver(L); S.linkTo(folder);
    const sync = () => { for (const d of [L, S]) { for (const o of [L, S]) if (o !== d) d.deliver(o); d.round(); } NOW += 3 * MIN; };
    sync(); sync();
    const uid = L.boardOf(b).uid;
    NOW += DAY; S.delPage(bOf(S, uid)); NOW += UNDO + 5000; S.round();
    for (let d = 0; d < 75; d++) { NOW += DAY; S.round(); }
    sync(); sync(); sync();   // the laptop opens again
    return !!bOf(S, uid) || !!bOf(L, uid);
  };
  return draft ? withDraft(run1) : run1();
}
function withDraft(f) {
  const draftGc = (L, peers, files, o) => {
    const out = Merge.ledger(L.sync, Object.values(L.mine));
    for (const [uid, M] of Object.entries(out.mine)) {
      if (M.gone && o.now - M.gone.exists[2] >= 30 * DAY && peers.every(p => !p.pages.has(uid))) { delete out.mine[uid]; continue; }
      for (const [wid, T] of Object.entries(M.wgone || {})) {
        if (o.now - T.exists[2] < 30 * DAY || !peers.every(p => !(p.pages.get(uid) && p.pages.get(uid).wins.has(wid)))) continue;
        const M2 = out.mine[uid] = Object.assign({}, out.mine[uid], { wgone: Object.assign({}, out.mine[uid].wgone) });
        delete M2.wgone[wid];
      }
    }
    return out;
  };
  const realRound = Device.prototype.round;
  Device.prototype.round = function (kind, opts = {}) {
    const r = realRound.call(this, kind, Object.assign({}, opts, { gcFn: draftGc }));
    for (const [d, p] of this.peers) if (this.now() - p.at >= 60 * DAY && Merge.includes(this.ledger(), p)) this.removeFile(d);
    return r;
  };
  try { return f(); } finally { Device.prototype.round = realRound; }
}
// The same run with the rules swapped out.
function runWith(v, seed, nDev, steps) {
  if (v.atOnce || v.old || v.chrome || v.hop) return run(seed, nDev, steps, v);
  if (v.lww) {
    const real = Merge.join;
    Merge.join = (l, p, o) => real(l, p, Object.assign({}, o, { isLater: () => true }));
    const realPlan = Merge.plan;
    Merge.plan = (s, l, g, o) => realPlan(s, l, g, Object.assign({}, o, { isLater: () => true }));
    try { return run(seed, nDev, steps); } finally { Merge.join = real; Merge.plan = realPlan; }
  }
  // the first draft: a tombstone goes 30 days after it was made if every file in the folder has it or lacks the
  // unit, and a device file unchanged for 60 days (and included) is removed
  return withDraft(() => run(seed, nDev, steps, { noChange: true, awayMore: 0.02, jumps: 0.08, back: 0.05 }));
}

// ---------------------------------------------------------------------
// Mini Browser: a website opened is the later change's, and bookmarks are typed, so those of both devices stay
// ---------------------------------------------------------------------
function bookmarks() {
  console.log('Mini Browser’s bookmarks, changed on two devices');
  const M = 'mini-browser', mark = (id, url = `https://${id}.example/`) => ({ id, url, name: id.toUpperCase() });
  const browser = (d, b, marks) => { const ik = d.addWindow(b, M); d.put(`data:${b}:${ik}`, 'data', { bookmarks: marks, url: '', view: null }); return d.winVal(b, ik).wid; };
  const set = (d, uid, wid, f) => { const v = clone(dataOf(d, uid, wid)) || { bookmarks: [], url: '', view: null }; f(v); d.put(`data:${bOf(d, uid)}:${ikOf(d, uid, wid)}`, 'data', v); NOW += 1000; };
  const add = (d, uid, wid, ...marks) => set(d, uid, wid, v => { v.bookmarks.push(...marks); }), open = (d, uid, wid, url) => set(d, uid, wid, v => { v.url = url; });
  const ids = (d, uid, wid) => ((dataOf(d, uid, wid) || {}).bookmarks || []).map(m => m.id).join();
  const quiet = (devs, sync) => { const n = devs.reduce((a, d) => a + d.writes, 0); sync(3); return devs.reduce((a, d) => a + d.writes, 0) === n && devs.every(d => !d.pending()); };
  block(() => {
    const { A, B, b, devs, sync } = pair(), uid = A.boardOf(b).uid, wid = browser(A, b, [mark('planets')]); NOW += 1000; sync();
    add(A, uid, wid, mark('maps'), mark('music')); open(B, uid, wid, 'https://planets.example/'); sync(4);
    ok(devs.every(d => ids(d, uid, wid) === 'planets,maps,music' && dataOf(d, uid, wid).url === 'https://planets.example/' && winsOf(d, uid).filter(w => w.widgetId === M).length === 1) && quiet(devs, sync),
      `added on one, a website opened on the other: the website, and every bookmark, on both, with no copy (${devs.map(d => ids(d, uid, wid))})`);
    // The other way around: the later change has more, so nothing is joined in.
    open(A, uid, wid, 'https://maps.example/'); add(B, uid, wid, mark('art')); sync(4);
    ok(devs.every(d => ids(d, uid, wid) === 'planets,maps,music,art') && quiet(devs, sync), 'and where the later change has them all, it stays as it is');
    // The same website isn't there twice, and another website keeps an id of its own, the same on both.
    add(A, uid, wid, mark('zoo')); add(B, uid, wid, mark('zoo2', 'https://www.zoo.example'), mark('zoo', 'https://farm.example/')); sync(4);
    ok(ids(A, uid, wid) === 'planets,maps,music,art,zoo2,zoo' && ids(B, uid, wid) === ids(A, uid, wid), `the same website added on both is there once (${ids(A, uid, wid)})`);
    add(A, uid, wid, mark('same', 'https://one.example/')); add(B, uid, wid, mark('same', 'https://two.example/')); sync(4);
    const urls = devs.map(d => dataOf(d, uid, wid).bookmarks.slice(-2).map(m => m.url).sort().join()), last = ids(A, uid, wid).split(',');
    ok(urls.every(u => u === 'https://one.example/,https://two.example/') && new Set(last).size === last.length && ids(B, uid, wid) === last.join(), `two websites with one id each keep theirs (${last})`);
    // Reset… on one, a website opened on the other: the content wins, as with any window.
    open(B, uid, wid, 'https://art.example/'); A.resetWin(bOf(A, uid), ikOf(A, uid, wid)); NOW += 1000; sync(4);
    ok(devs.every(d => ids(d, uid, wid) === last.join()), 'a website opened on one, Reset… on the other: the bookmarks stay');
  });
  block(() => {
    const { A, B, b, devs, sync } = pair(), uid = A.boardOf(b).uid, many = n => Array.from({ length: 50 }, (_, i) => mark(`${n}${i}`)), wid = browser(A, b, []); NOW += 1000; sync();
    add(A, uid, wid, ...many('a')); add(B, uid, wid, ...many('b')); sync(4);
    ok(devs.every(d => ids(d, uid, wid) === many('b').concat(many('a').slice(0, 10)).map(m => m.id).join()) && quiet(devs, sync), 'never more than 60, the most a window holds');
  });
  block(() => {
    // Pinned on one device. Unseen there, the other adds bookmarks in the window, or only opens a website.
    for (const adds of [true, false]) {
      const { A, B, b, devs, sync } = pair(), uid = A.boardOf(b).uid, wid = browser(A, b, [mark('planets')]); NOW += 1000; sync();
      A.pinWin(b, ikOf(A, uid, wid), 'Websites'); NOW += 1000;
      if (adds) add(B, uid, wid, mark('maps')); else open(B, uid, wid, 'https://planets.example/');
      sync(4);
      const copies = devs.map(d => winsOf(d, uid).filter(w => w.widgetId === M && w.copyOf).map(w => ids(d, uid, w.wid)).join(' '));
      ok(copies.every(c => c === (adds ? 'planets,maps' : '')) && quiet(devs, sync), `a window pinned elsewhere, with ${adds ? 'bookmarks added here: a copy beside it has them' : 'only a website opened here: no copy'} (${JSON.stringify(copies)})`);
    }
  });
  block(() => {
    // Three devices at random, with files that come late: in the end all show the same, and nothing added is gone.
    const bad = [];
    for (let seed = 1; seed <= 40; seed++) {
      const { A, b, devs, sync } = pair(3), uid = A.boardOf(b).uid, wid = browser(A, b, [mark('start')]), added = ['start']; NOW += 1000; sync();
      const r = seeded(seed);
      for (let i = 0; i < 30; i++) {
        const d = pick(devs, r), x = r();
        if (x < 0.3 && added.length < 30) { const id = `s${seed}n${i}`; add(d, uid, wid, mark(id)); added.push(id); }
        else if (x < 0.5) open(d, uid, wid, `https://${pick(added, r)}.example/`);
        else if (x < 0.75) { const o = pick(devs, r); if (o !== d) d.deliver(o); } else d.round();
        NOW += Math.floor(r() * MIN);
      }
      sync(5);
      const got = devs.map(d => JSON.stringify(dataOf(d, uid, wid))), have = ids(A, uid, wid).split(',');
      if (new Set(got).size !== 1 || added.some(id => !have.includes(id)) || have.length !== added.length || winsOf(A, uid).filter(w => w.widgetId === M).length !== 1 || !quiet(devs, sync)) bad.push(`${seed}: ${have} of ${added}`);
    }
    ok(!bad.length, `three devices at random: every bookmark stays, once, on each (${bad.slice(0, 3).join(' | ')})`);
  });
}

// ---------------------------------------------------------------------
// Which device rings a Timer with Board Sync (Merge.ringer, Merge.ringsHere): the device named Smartboard while it's in
// the folder, else the one where Start was tapped
// ---------------------------------------------------------------------
function ringing() {
  console.log('One Timer ring with Board Sync');
  const L = 'aaaaaaaaaaaa', S = 'bbbbbbbbbbbb', D = 'cccccccccccc';
  const room = o => Object.assign({ [L]: { name: 'the laptop' }, [S]: { name: 'the smartboard' }, [D]: { name: 'the desktop' } }, o);
  // (each device sees the others in its ledger, never itself)
  const rings = (me, label, peers, startedOn) => { const p = Object.assign({}, peers); delete p[me]; return Merge.ringsHere({ device: me, smartboard: Merge.ringer(p, me, label) }, startedOn); };
  const cases = [
    ['the laptop, with the smartboard in the folder, Start tapped on the laptop', rings(L, 'the laptop', room(), L), false],
    ['the smartboard, Start tapped on the laptop', rings(S, 'the smartboard', room(), L), true],
    ['the desktop, Start tapped on the laptop, the smartboard in the folder', rings(D, 'the desktop', room(), L), false],
    ['the laptop, the smartboard unlinked', rings(L, 'the laptop', room({ [S]: { name: 'the smartboard', left: 1794460416170 } }), L), true],
    ['the laptop, the smartboard’s file missing', rings(L, 'the laptop', room({ [S]: { name: 'the smartboard', missingSince: 1794460416170 } }), L), true],
    ['no smartboard: the laptop, where Start was tapped', rings(L, 'the laptop', room({ [S]: undefined }), L), true],
    ['no smartboard: the desktop, Start tapped on the laptop', rings(D, 'the desktop', room({ [S]: undefined }), L), false],
    ['no smartboard: a Timer started before this release, with no startedOn, on every device', rings(D, 'the desktop', room({ [S]: undefined }), undefined), true],
    ['without Board Sync, on every device', Merge.ringsHere(null, L), true]
  ];
  for (const [what, got, want] of cases) ok(got === want, `${what}: ${want ? 'rings' : 'stays quiet'}`);
}

// ---------------------------------------------------------------------
if (!isMainThread) parentPort.postMessage(runRange(workerData));
else (async () => {
  const scale = +process.argv[2] || 1;
  rules();
  review();
  styles();
  files();
  ids();
  pictures();
  pdfs();
  ownImages();
  chromeImages();
  chromeLive();
  languages();
  pins();
  timers();
  bookmarks();
  ringing();
  await randomized(scale);
  await bites(scale);
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
