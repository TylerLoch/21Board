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

// ---- 21Board's tabs: a tab whose top frame goes to the board's address. Kept in storage.session, since Chrome stops
// this worker between events.
let TABS = null, FRAMES = { on: false, rules: 0 };
const AGAIN = new Map();   // tab → the frames loaded again in it (refused before its rules were in)
const HEARD = new Set();   // tabs whose own navigation this worker heard, kept in storage.session too
async function tabs() {
  if (!TABS) { try { TABS = new Set(((await chrome.storage.session.get('tabs')).tabs || []).filter(Number.isInteger)); } catch (e) { TABS = new Set(); } }
  return TABS;
}
async function setTab(id, on) {
  const t = await tabs(), had = t.has(id);
  if (on) t.add(id); else { t.delete(id); AGAIN.delete(id); }
  if (had === on) return;
  const rules = applyFrames();   // (first: a fresh tab's site frame is already on its way)
  await chrome.storage.session.set({ tabs: Array.from(t) }).catch(() => {});
  await rules;
}
async function rebuildTabs() {
  let found = [];
  try { found = await chrome.tabs.query({ url: B21.origin + B21.base + '*' }); } catch (e) { /* none */ }
  TABS = new Set(found.map(t => t.id).filter(Number.isInteger));
  await chrome.storage.session.set({ tabs: Array.from(TABS) }).catch(() => {});
}

// ---- school sites: session rules, rebuilt in one call whenever the board's tabs or IT's list change.
let framesQueue = Promise.resolve();
function applyFrames() {
  framesQueue = framesQueue.catch(() => {}).then(async () => {
    if (NARROW) return;
    const keys = chrome.declarativeNetRequest.RuleConditionKeys ? Object.values(chrome.declarativeNetRequest.RuleConditionKeys) : null;
    const add = B21Frames.rules({ sites: POLICY.frameSites, host: B21.host, tabs: Array.from(await tabs()), keys });
    const old = (await chrome.declarativeNetRequest.getSessionRules()).map(r => r.id);
    try {
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: old, addRules: add });
      FRAMES = { on: add.length > 0, rules: add.length, able: B21Frames.state({ sites: POLICY.frameSites, host: B21.host, keys }).able };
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
  try { s = await chrome.storage.session.get(['tabs', 'policy', 'heard']); } catch (e) { /* none */ }
  if (!TABS) TABS = new Set((s.tabs || []).filter(Number.isInteger));
  for (const t of (s.heard || []).filter(Number.isInteger)) HEARD.add(t);
  const kept = s.policy || null;
  if (kept) POLICY = B21Store.policyOf(kept, kept, true);
  policyRead = readPolicy().then(p => { if (kept && JSON.stringify(p) !== JSON.stringify(kept)) policyChanged(); return p; });
})();
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (!m || typeof m.b21 !== 'string') return;
  (async () => {
    await started;
    if (m.b21 === 'links?') return { on: await linksOn(sender).catch(() => false) };
    if (!BOARD_OPS.has(m.b21) || !fromBoard(sender)) return undefined;   // (no answer at all)
    await setTab(sender.tab.id, true);
    await policyRead;
    if (m.b21 === 'hello') return hello();
    return store.run(m.b21, m);
  })().then(r => { if (r !== undefined) reply(r); }, e => reply({ error: String(e && e.message || e) }));
  return true;
});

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
// IT's policy changed: read it, clear if it says so, set the school sites, and tell the board.
async function policyChanged() {
  await readPolicy();
  await store.clearOnce();
  await applyFrames();
  for (const t of await tabs()) chrome.tabs.sendMessage(t, { b21ev: 'ready' }, { frameId: 0 }).catch(() => {});
}

// A fresh tab's frames don't wait for this worker: Chrome wakes it for the tab and goes on loading. So a listed site can
// be refused before the tab's rules are in. Then it loads once more, after them. navs: the tabs' navigations in order,
// so a refusal is handled after the navigation that made its tab 21Board's.
let navs = Promise.resolve();
const keepHeard = () => started.then(() => chrome.storage.session.set({ heard: Array.from(HEARD) })).catch(() => {});
if (!NARROW) {
  chrome.webNavigation.onBeforeNavigate.addListener(d => {
    if (d.frameId !== 0) return;
    if (!HEARD.has(d.tabId)) { HEARD.add(d.tabId); keepHeard(); }
    navs = navs.then(() => started).then(() => setTab(d.tabId, ON_BOARD(d.url))).catch(() => {});
  });
  chrome.webNavigation.onErrorOccurred.addListener(d => {
    if (d.frameId > 0 && d.error === 'net::ERR_BLOCKED_BY_RESPONSE') again(d, navs).catch(() => {});
  });
}
// A frame refused in a tab (d: from webNavigation). A listed site in one of 21Board's tabs loads once more, after the
// navigations before it and the tab's rules.
async function again(d, before) {
  await started;
  await before;
  // At a browser's start, the board tab can load before this worker hears it, and IT's list can still be on its way.
  // A tab whose navigation it never heard is checked by its top frame, in turn with the navigations. A tab on its way
  // off the board still shows the board there, so a heard tab is never taken back, even by a worker that woke since.
  if (!(await tabs()).has(d.tabId)) {
    await (navs = navs.then(async () => {
      if (HEARD.has(d.tabId)) return;   // (it left the board, or never was)
      const top = await chrome.webNavigation.getFrame({ tabId: d.tabId, frameId: 0 }).catch(() => null);
      if (top && ON_BOARD(top.url)) await setTab(d.tabId, true);
    }).catch(() => {}));
    if (!(await tabs()).has(d.tabId)) return;
  }
  const listed = () => B21Frames.siteOf({ url: d.url, sites: POLICY.frameSites, host: B21.host });
  let site = listed();
  if (!site) { await policyRead; site = listed(); }
  const done = AGAIN.get(d.tabId) || new Set();
  if (!site || done.has(d.frameId)) return;   // (once: a site refused with the rules in stays refused)
  AGAIN.set(d.tabId, done.add(d.frameId));
  await applyFrames();   // (the tab's rules, with IT's list as it is now)
  const now = await chrome.webNavigation.getFrame({ tabId: d.tabId, frameId: d.frameId }).catch(() => null);
  if (!now || !now.errorOccurred || now.url !== d.url) return;   // (it went on since: left as it is)
  const target = d.parentDocumentId ? { tabId: d.tabId, documentIds: [d.parentDocumentId] } : { tabId: d.tabId, frameIds: [d.parentFrameId] };
  await chrome.scripting.executeScript({ target, func: loadAgain, args: [d.url] }).catch(() => {});
}
// A board tab can load before this worker hears anything: Chrome restoring it as it starts, or the Helper arriving or
// updating with it open. What it refused loads once more too.
async function reloadRefused() {
  if (NARROW) return;
  for (const tabId of Array.from(await tabs())) {
    const all = await chrome.webNavigation.getAllFrames({ tabId }).catch(() => null) || [];
    for (const f of all) if (f.frameId > 0 && f.errorOccurred) await again(Object.assign({ tabId }, f), navs).catch(() => {});
  }
}
// In the page above a refused frame: load it again, at the address it was refused at, so pbskids.org that went on to
// www.pbskids.org loads www.pbskids.org. The refused frame is the page's only frame, or one at that address. A page
// can't tell its other frames apart, so they are never touched.
function loadAgain(url) {
  if (window.length === 1) { window[0].location.replace(url); return; }
  for (const f of document.querySelectorAll('iframe, frame')) if (f.src === url && f.contentWindow) f.contentWindow.location.replace(url);
}
chrome.tabs.onRemoved.addListener(async id => { if (HEARD.delete(id)) keepHeard(); await started; await setTab(id, false); });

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
