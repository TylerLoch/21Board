// 21Board Helper's service worker. Three parts, each with its own policy key:
//   Board in Chrome  keeps each device's board file in chrome.storage.sync (store.js). Only this worker reads it.
//   School sites     takes frame refusals off the sites IT lists, in 21Board's own tabs only (frames.js).
//   New-tab links    keeps a website window's new-tab links in that window (links.js asks here, from Chrome's frame tree).
// The board talks to it through cs.js. Every board op checks its sender: this Helper's script, in a top frame, at the
// board's address. Nothing here goes online.

// Chrome Sync and this Helper's own storage are for this worker and status.html only. Content scripts run in every
// site a window shows, so they must never read the board. Set first, on every start.
chrome.storage.sync.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});

importScripts('origin.js', 'format.js', 'store.js', 'frames.js');
const B21 = self.B21, F = self.B21F;
const ON_BOARD = u => typeof u === 'string' && u.startsWith(B21.origin + B21.base);
const NARROW = B21.parts === 'chrome' || !chrome.declarativeNetRequest || !chrome.webNavigation;

// ---- IT's policy (managed storage; in a test build, test:policy in storage.local over it)
let POLICY = B21Store.policyOf({}, null, false);
const MANAGED_MS = 1500;
let policySeq = 0;
async function readPolicy() {
  const n = ++policySeq;   // (reads can overlap: only the latest one sets the policy)
  let managed = {}, test = null;
  // Chrome can hold a managed read back until its policy loads, and with no policy at all, for good. The defaults
  // stand meanwhile; a policy that comes later is applied then.
  const read = chrome.storage.managed.get(null).then(v => v || {}, () => ({}));
  managed = await Promise.race([read, new Promise(r => setTimeout(() => r(null), MANAGED_MS))]);
  if (managed === null) { managed = {}; read.then(v => { if (Object.keys(v).length) policyChanged(); }); }
  if (B21.test) { try { test = (await chrome.storage.local.get('test:policy'))['test:policy'] || null; } catch (e) { /* none */ } }
  if (n === policySeq) {
    POLICY = B21Store.policyOf(managed, test, B21.test);
    await chrome.storage.session.set({ policy: POLICY }).catch(() => {});
  }
  return POLICY;
}
const store = B21Store.make({ sync: chrome.storage.sync, local: chrome.storage.local, policy: () => POLICY });

// ---- 21Board's tabs: a tab whose top frame shows the board, or is on its way to it from the board or from a fresh
// tab. Kept in storage.session, since Chrome stops this worker between events.
let TABS = null, tabsRead = null, FRAMES = { on: false, rules: 0 };
const AGAIN = new Map();   // tab → the frames loaded again in it (refused before its rules were in)
// Each tab's top frame, as this worker heard it, kept in storage.session too: the document it committed last (d),
// whether that was the board (b), whether a website ever committed there (w), and whether a page opened the tab (o).
// A tab with none is one this worker never heard of.
const TOPS = new Map();
const WEB = u => /^(https?|blob|filesystem):/i.test(u || '');
const top0 = tabId => chrome.webNavigation.getFrame({ tabId, frameId: 0 }).catch(() => null);
const keepTops = () => chrome.storage.session.set({ tops: Object.fromEntries(TOPS) }).catch(() => {});
function tabs() {
  if (TABS) return Promise.resolve(TABS);
  return tabsRead || (tabsRead = chrome.storage.session.get('tabs').then(s => s.tabs, () => null)
    .then(a => (TABS = TABS || new Set((a || []).filter(Number.isInteger)))));
}
// Each tab's events wait their turn behind that tab's earlier ones, never behind another tab's.
const TURNS = new Map();
function inTurn(tabId, fn) {
  const p = (TURNS.get(tabId) || started).then(fn).catch(() => {});
  TURNS.set(tabId, p);
  p.then(() => { if (TURNS.get(tabId) === p) TURNS.delete(tabId); });
  return p;
}
// How many times each tab's top frame has started or committed off the board. Help asked for before the last time
// never comes (setTab's since).
const LEFT = new Map();
const left = tabId => LEFT.get(tabId) || 0;
async function setTab(id, on, since) {
  const t = await tabs();
  if (on && since !== undefined && since !== left(id)) return;   // (its top left the board since: what came after settles it)
  const had = t.has(id);
  if (on) t.add(id); else { t.delete(id); AGAIN.delete(id); }
  if (had === on) return;
  const rules = applyFrames();   // (first: a fresh tab's site frame is already on its way)
  await chrome.storage.session.set({ tabs: Array.from(t) }).catch(() => {});
  await rules;
}
// A top frame that starts or commits off the board takes the help with it now, ahead of the tab's turn.
function offBoard(tabId) {
  LEFT.set(tabId, left(tabId) + 1);
  setTab(tabId, false).catch(() => {});
}
// At Chrome's start, and when the Helper arrives or updates: the tabs that show the board, added to the ones known.
async function rebuildTabs() {
  await started;
  let found = [];
  try { found = await chrome.tabs.query({ url: B21.origin + B21.base + '*' }); } catch (e) { /* none */ }
  await Promise.all(found.filter(x => Number.isInteger(x.id)).map(x => {
    const since = left(x.id);
    return inTurn(x.id, async () => { if (NARROW || await boardTop(x.id)) await setTab(x.id, true, since); });
  }));
}
// Each time storage.session starts empty, this worker hasn't heard which tabs a page opened. That's when the Helper
// arrives, updates, or loads again, even at the same version, and when Chrome starts. So it counts each tab as one a page
// opened, and as showing the board if its address says so. It leaves a tab on Chrome's own pages alone, since no page can
// reach it. A tab with no page yet still counts, since its opener can write in it while its first page loads. This runs
// before any event's turn.
const CHROME_PAGE = u => /^(chrome|chrome-untrusted|chrome-search|devtools):/i.test(u || '');
async function seed() {
  let was = null;
  try { was = (await chrome.storage.session.get('seeded')).seeded; } catch (e) { /* none */ }
  if (was) return;
  let all = [];
  try { all = await chrome.tabs.query({}); } catch (e) { /* none */ }
  for (const x of all) {
    if (!Number.isInteger(x.id) || TOPS.has(x.id)) continue;
    const top = await top0(x.id), on = !!top && ON_BOARD(top.url) && !top.errorOccurred;
    if (top && CHROME_PAGE(top.url)) continue;
    TOPS.set(x.id, { d: on ? top.documentId || '' : '', b: on, w: !!top && WEB(top.url), o: true });
  }
  await keepTops();
  await chrome.storage.session.set({ seeded: chrome.runtime.getManifest().version }).catch(() => {});
}
// Whether a tab's top frame shows the board: the board page this worker heard it commit, still there, and still at
// the board's address. Never a page it's on its way to, or a page that only changed its address to the board's. For
// a tab this worker never heard of, the address alone.
const boardTop = async tabId => shows(tabId, await top0(tabId));
function shows(tabId, top) {
  const t = TOPS.get(tabId);
  if (!top || !ON_BOARD(top.url) || top.errorOccurred) return false;
  return !t || (t.b && !!t.d && t.d === top.documentId);
}
// A fresh tab: no page opened it, so none can reach the page it shows, no website ever showed in it, and it isn't a
// popup. top: its top frame now.
async function fresh(tabId, top) {
  const no = () => { const t = TOPS.get(tabId); return !!t && (t.w || t.o); };
  if (no() || (top && WEB(top.url))) return false;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  const win = tab && await chrome.windows.get(tab.windowId).catch(() => null);
  return !!win && win.type !== 'popup' && !no();
}

// ---- school sites: session rules, rebuilt in one call whenever the board's tabs or IT's list change. One call at a
// time, and one waiting at most: it reads the tabs and IT's list when its turn comes. Each call also notes whether this
// Chrome can help at all, from its keys and its version, with a board open or not, for status.html.
const MAJOR = B21Frames.chromeMajor(navigator.userAgent);
let framesQueue = Promise.resolve(), framesNext = null;
function applyFrames() {
  if (framesNext) return framesNext;
  framesNext = framesQueue = framesQueue.catch(() => {}).then(async () => {
    framesNext = null;
    if (NARROW) return;
    const keys = chrome.declarativeNetRequest.RuleConditionKeys ? Object.values(chrome.declarativeNetRequest.RuleConditionKeys) : null;
    const add = B21Frames.rules({ sites: POLICY.frameSites, host: B21.host, tabs: Array.from(await tabs()), keys, major: MAJOR });
    const old = (await chrome.declarativeNetRequest.getSessionRules()).map(r => r.id);
    try {
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old, addRules: add });
      FRAMES = { on: add.length > 0, rules: add.length, able: B21Frames.state({ sites: POLICY.frameSites, host: B21.host, keys, major: MAJOR }).able };
    } catch (e) {
      // (a Chrome that refuses one of the conditions: no rules, and status says the part is off)
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old }).catch(() => {});
      FRAMES = { on: false, rules: 0, able: false, error: String(e && e.message || e) };
    }
    await chrome.storage.session.set({ frames: FRAMES }).catch(() => {});
  });
  return framesQueue;
}

// ---- one key per panel: Chrome's device attributes, where the device is managed (never for an unpacked Helper)
async function whoami() {
  const da = chrome.enterprise && chrome.enterprise.deviceAttributes;
  const out = { pid: '', loc: '', asset: '' };
  if (!da) return out;
  const call = f => new Promise(r => { try { da[f](v => r(chrome.runtime.lastError ? '' : String(v || ''))); } catch (e) { r(''); } });
  const id = await call('getDirectoryDeviceId');
  if (id) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('21board:' + id)));
    out.pid = Array.from(d.slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
  }
  out.loc = (await call('getDeviceAnnotatedLocation')).slice(0, 60);
  out.asset = (await call('getDeviceAssetId')).slice(0, 60);
  return out;
}
async function hello() {
  const h = await store.run('hello', {});
  await chrome.storage.session.set({ helloAt: Date.now() }).catch(() => {});
  return Object.assign({ ext: chrome.runtime.getManifest().version, v: 1,
    parts: { chrome: h.chrome, frames: NARROW ? 0 : B21Frames.state({ sites: POLICY.frameSites, host: B21.host }).sites, links: !NARROW && POLICY.keepLinks } },
  h, await whoami());
}

// ---- new-tab links: answered from Chrome's frame tree, never from what the page says. A website window is a frame
// whose parent is a 21Board page directly under 21Board's top page.
async function linksOn(sender) {
  if (NARROW || !POLICY.keepLinks || !sender.tab || !(sender.frameId > 0)) return false;
  const tabId = sender.tab.id, get = frameId => chrome.webNavigation.getFrame({ tabId, frameId });
  const me = await get(sender.frameId);
  if (!me || !(me.parentFrameId > 0)) return false;
  const parent = await get(me.parentFrameId);
  if (!parent || parent.parentFrameId !== 0 || !ON_BOARD(parent.url)) return false;
  const top = await get(0);
  return !!(top && ON_BOARD(top.url));
}

// ---- messages
const BOARD_OPS = new Set(['hello', 'list', 'get', 'put', 'drop', 'board', 'mine', 'off', 'on']);
const fromBoard = s => s.id === chrome.runtime.id && s.frameId === 0 && s.origin === B21.origin && ON_BOARD(s.url) && !!s.tab;
// The worker wakes for each event. The policy it read last time stands while it reads it again, so nothing waits on
// Chrome's policy. Only the very first start has none kept: there, board requests wait for it (policyRead), and the
// rest start from the defaults.
let policyRead = null;
const started = (async () => {
  let s = {};
  try { s = await chrome.storage.session.get(['tabs', 'policy', 'tops']); } catch (e) { /* none */ }
  if (!TABS) TABS = new Set((s.tabs || []).filter(Number.isInteger));
  for (const [k, v] of Object.entries(s.tops || {})) if (Number.isInteger(+k) && v && typeof v === 'object' && !TOPS.has(+k)) TOPS.set(+k, v);
  const kept = s.policy || null;
  if (kept) POLICY = B21Store.policyOf(kept, kept, true);
  policyRead = readPolicy().then(p => { if (kept && JSON.stringify(p) !== JSON.stringify(kept)) policyChanged(kept.frameSites); return p; });
  if (!NARROW) await seed().catch(() => {});
})();
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || typeof m.b21 !== 'string') return;
  const since = sender.tab ? left(sender.tab.id) : 0;   // (as it comes: where its tab goes after that, it never follows)
  (async () => {
    await started;
    if (m.b21 === 'links?') return { on: await linksOn(sender).catch(() => false) };
    if (!BOARD_OPS.has(m.b21) || !fromBoard(sender)) return undefined;   // (no answer at all)
    if (B21.test) await testHold('test:hold');
    await boardAsked(sender.tab.id, since);
    await policyRead;
    if (m.b21 === 'hello') return hello();
    return store.run(m.b21, m);
  })().then(r => { if (r !== undefined) reply(r); }, e => reply({ error: String(e && e.message || e) }));
  return true;
});

// The board's top page asked: its tab is 21Board's. In turn with the tab's navigations, only while its top frame still
// shows the board, and only if the top hasn't started or committed off the board since it asked.
function boardAsked(tabId, since) {
  if (NARROW) return setTab(tabId, true);
  return inTurn(tabId, async () => {
    if (B21.test) await testHold('test:holdTurn');
    if (await boardTop(tabId)) await setTab(tabId, true, since);
  });
}
// A test build holds board requests while a check sets key in storage.session, so the check can set the order of
// events: test:hold before the tab's turn, test:holdTurn in it, which holds up the tab's other events too. It sets
// test:held as one starts to wait.
async function testHold(key) {
  const on = async () => !!(await chrome.storage.session.get(key).catch(() => ({})))[key];
  if (!(await on())) return;
  await chrome.storage.session.set({ 'test:held': Date.now() }).catch(() => {});
  while (await on()) await new Promise(r => setTimeout(r, 50));
}

// Changes in Chrome Sync reach the board's tabs at once (content scripts can't hear them: the store is locked).
chrome.storage.onChanged.addListener(async (ch, area) => {
  if (area === 'sync') {
    const keys = Object.keys(ch).filter(F.ours);
    if (!keys.length) return;
    store.sweep().catch(() => {});   // (turned off: what arrives late goes)
    // Arrival times for status.html, never content: the last 100.
    if (keys.some(k => /^b21\.h\./.test(k))) {
      const a = ((await chrome.storage.local.get('arrivals')).arrivals || []).concat(Date.now()).slice(-100);
      chrome.storage.local.set({ arrivals: a }).catch(() => {});
    }
    for (const t of await tabs()) chrome.tabs.sendMessage(t, { b21ev: 'changed', keys }, { frameId: 0 }).catch(() => {});
  } else if (area === 'managed' || (area === 'local' && B21.test && ch['test:policy'])) await policyChanged();
});
// IT's policy changed: read it, clear if it says so, set the school sites, and tell the board. If the school sites
// changed (was: the ones before), a site refused before the list covered it loads once more.
async function policyChanged(was) {
  await started;
  const before = JSON.stringify(was === undefined ? POLICY.frameSites : was);
  await readPolicy();
  await store.clearOnce();
  await applyFrames();
  for (const t of await tabs()) chrome.tabs.sendMessage(t, { b21ev: 'ready' }, { frameId: 0 }).catch(() => {});
  if (JSON.stringify(POLICY.frameSites) !== before) await reloadRefused();
}

// A tab is 21Board's once the board commits in its top frame. A board that loads the board again, and a fresh tab, are
// 21Board's from when the top frame starts for the board, so their rules are on their way before their site frames
// load. Any other page that starts for the board gets no help while it waits. The board's frames may then load before
// the rules, and the once-more load covers them. A top frame that starts or commits elsewhere takes the help with it
// at once, and one that only changes its address, in its turn. When its navigation fails, the page it still shows
// settles it.
// In the tab's turn: what this worker knows of its top frame, then fn(it, since), with since as setTab takes it, from
// when the event came. A tab it hears of for the first time starts from its top frame as it is now. It shows the board
// only if its tab is already 21Board's.
function step(tabId, fn) {
  const since = left(tabId);
  return inTurn(tabId, async () => {
    let t = TOPS.get(tabId);
    const was = t ? JSON.stringify(t) : '';
    if (!t) {
      const top = await top0(tabId), on = !!top && ON_BOARD(top.url) && !top.errorOccurred && (await tabs()).has(tabId);
      TOPS.set(tabId, t = { d: on ? top.documentId || '' : '', b: on, w: !!top && WEB(top.url), o: false });
    }
    await fn(t, since);
    if (JSON.stringify(t) !== was) await keepTops();
  });
}
const WATCH = new Set();   // the refused frames on their way to loading again: each hears the navigations that start
if (!NARROW) {
  // A page opened this tab: it can reach the blank page the tab shows first.
  chrome.webNavigation.onCreatedNavigationTarget.addListener(d => step(d.tabId, async t => {
    t.o = true;
    if ((await tabs()).has(d.tabId) && !(await boardTop(d.tabId))) await setTab(d.tabId, false);
  }));
  chrome.webNavigation.onBeforeNavigate.addListener(d => {
    for (const w of WATCH) w(d);
    if (d.frameId !== 0) return;
    if (!ON_BOARD(d.url)) return offBoard(d.tabId);
    step(d.tabId, async (t, since) => {
      const top = await top0(d.tabId);
      if (shows(d.tabId, top) || await fresh(d.tabId, top)) await setTab(d.tabId, true, since);
    });
  });
  chrome.webNavigation.onCommitted.addListener(d => {
    if (d.frameId !== 0) return;
    if (!ON_BOARD(d.url)) offBoard(d.tabId);
    step(d.tabId, async (t, since) => {
      Object.assign(t, { d: d.documentId || '', b: ON_BOARD(d.url), w: t.w || WEB(d.url) });
      await setTab(d.tabId, t.b, since);
    });
  });
  // (a top frame whose last page wasn't the board is never asked about)
  chrome.webNavigation.onErrorOccurred.addListener(d => {
    if (d.frameId === 0) step(d.tabId, async (t, since) => setTab(d.tabId, !!t.b && await boardTop(d.tabId), since));
    else if (d.error === 'net::ERR_BLOCKED_BY_RESPONSE') again(d).catch(() => {});
  });
  // A tab whose address leaves the board, by any way, is no longer 21Board's. (Never added here.)
  chrome.tabs.onUpdated.addListener((tabId, ch) => {
    if (typeof ch.url === 'string' && !ON_BOARD(ch.url)) step(tabId, async () => {
      const tab = await chrome.tabs.get(tabId).catch(() => null);
      if (!tab || !ON_BOARD(tab.url)) await setTab(tabId, false);
    });
  });
}
// A board's frames don't wait for this worker: Chrome wakes it for the tab and goes on loading. And a board opened from
// another page gets its rules only once it shows. So a listed site can be refused before the tab's rules are in. Then
// it loads once more, after them, and after its tab's events before it. d: the refused frame, from webNavigation.
async function again(d) {
  const before = TURNS.get(d.tabId) || started, since = left(d.tabId), moved = watch(d);
  let did = 'left';
  try {
    await started;
    await before;
    // At a browser's start, the board tab can load before this worker hears it, and IT's list can still be on its way.
    // A tab whose navigation it never heard is checked by its top frame, in turn with the navigations. A heard tab is
    // never taken back here: it may be on its way off the board, even for a worker that woke since.
    if (!(await tabs()).has(d.tabId)) {
      await inTurn(d.tabId, async () => {
        if (TOPS.has(d.tabId)) return;   // (it left the board, or never was)
        if (await boardTop(d.tabId)) await setTab(d.tabId, true, since);
      });
      if (!(await tabs()).has(d.tabId)) return;
    }
    const listed = () => B21Frames.siteOf({ url: d.url, sites: POLICY.frameSites, host: B21.host });
    let site = listed();
    if (!site) { await policyRead; site = listed(); }
    const done = AGAIN.get(d.tabId) || new Set();
    if (!site || done.has(d.frameId)) return;   // (once: a site refused with the rules in stays refused)
    AGAIN.set(d.tabId, done.add(d.frameId));
    await applyFrames();   // (the tab's rules, with IT's list as it is now)
    if (!(await stillRefused(d, moved))) return;
    await chrome.scripting.executeScript({ target: { tabId: d.tabId, documentIds: [d.parentDocumentId] }, func: loadAgain, args: [d.url] }).catch(() => {});
    did = 'loaded';
  } finally {
    moved.stop();
    // (a test build keeps what it did with each refusal, so a check can wait for that instead of a fixed time)
    if (B21.test) chrome.storage.session.set({ ['again:' + (d.documentId || d.tabId + '.' + d.frameId)]: did }).catch(() => {});
  }
}
// What starts to load in a refused frame's tab while it waits: in the frame, beside it, in the page above it, or in the
// top frame. Then the frame is left as it is: the teacher or the page went on.
function watch(d) {
  const w = e => {
    if (e.tabId === d.tabId && (e.frameId === 0 || e.frameId === d.frameId || e.frameId === d.parentFrameId ||
      (!!d.parentDocumentId && e.parentDocumentId === d.parentDocumentId))) w.moved = true;
  };
  w.moved = false;
  w.stop = () => WATCH.delete(w);
  WATCH.add(w);
  return w;
}
// Just before a refused frame loads again, as Chrome has it now: the refusal is still the page in that frame, that
// frame is the only one in the page above it, the tab's top frame shows the board, and nothing started loading there.
async function stillRefused(d, moved) {
  if (moved.moved || !d.documentId || !d.parentDocumentId) return false;
  const now = await chrome.webNavigation.getFrame({ tabId: d.tabId, frameId: d.frameId, documentId: d.documentId }).catch(() => null);
  if (!now || !now.errorOccurred || now.url !== d.url || now.documentLifecycle !== 'active' || now.parentDocumentId !== d.parentDocumentId) return false;
  if (!(await boardTop(d.tabId))) return false;
  const all = await chrome.webNavigation.getAllFrames({ tabId: d.tabId }).catch(() => null) || [];
  const kids = all.filter(f => f.parentDocumentId === d.parentDocumentId);
  return kids.length === 1 && kids[0].documentId === d.documentId && !moved.moved;
}
// A board tab can load before this worker hears anything: Chrome restoring it as it starts, or the Helper arriving or
// updating with it open. And IT's list can change, or come late. Then a listed site whose frame shows an error page in
// a board tab loads once more, as above. (Chrome doesn't say which error, so a site that failed for another reason
// loads once more too.)
async function reloadRefused() {
  if (NARROW) return;
  for (const tabId of Array.from(await tabs())) {
    const all = await chrome.webNavigation.getAllFrames({ tabId }).catch(() => null) || [];
    for (const f of all) if (f.frameId > 0 && f.errorOccurred) await again(Object.assign({ tabId }, f)).catch(() => {});
  }
}
// In the page above a refused frame, its only frame: load it again, at the address it was refused at, so pbskids.org
// that went on to www.pbskids.org loads www.pbskids.org. A page with more frames can't tell which one was refused, so
// none of them loads again.
function loadAgain(url) { if (window.length === 1) window[0].location.replace(url); }
chrome.tabs.onRemoved.addListener(id => inTurn(id, async () => { if (TOPS.delete(id)) await keepTops(); await setTab(id, false); LEFT.delete(id); }));

// A board open before the Helper came (at sign-in) or before an update: cs.js goes into it, and says ready.
async function inject() {
  let found = [];
  try { found = await chrome.tabs.query({ url: B21.origin + B21.base + '*' }); } catch (e) { return; }
  for (const t of found) await chrome.scripting.executeScript({ target: { tabId: t.id, frameIds: [0] }, files: ['origin.js', 'cs.js'] }).catch(() => {});
}
chrome.runtime.onInstalled.addListener(async d => {
  await started;
  await policyRead;
  await rebuildTabs();
  await store.clearOnce();
  await applyFrames();
  await reloadRefused();
  if (d.reason === 'install' || d.reason === 'update') await inject();
});
chrome.runtime.onStartup.addListener(async () => {
  await started;
  await policyRead;
  await rebuildTabs();
  await store.clearOnce();
  await applyFrames();
  await reloadRefused();
});
started.then(() => policyRead).then(() => store.clearOnce()).then(() => store.sweep()).catch(() => {});
