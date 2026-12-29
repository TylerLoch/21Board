// 21Board Helper, Board in Chrome: the background page's part. It keeps each device's board file in Chrome Sync
// (store.js), and only it can read that. The board asks through bridge.js. Every request is checked: this Helper's
// script, in a tab's top frame, at 21Board's address. Nothing here goes online.
(function (root) {
  'use strict';
  const OPS = new Set(['hello', 'list', 'get', 'put', 'drop', 'board', 'mine', 'off', 'on']);
  const SETTINGS_MS = 1500;
  // one: a board from origin.js. Each has a B21Board of its own.
  root.B21Board = function (chrome, one, Store, F) {
    const BOARD = one.origin + one.base, store = chrome.storage, local = Store.area(store.local, one.keep), quiet = p => Promise.resolve(p).catch(() => {});
    let policy = Store.policyOf({}), reads = 0;
    const kept = Store.make({ sync: Store.area(store.sync, one.keep), local, policy: () => policy });

    // ---- IT's settings (in a test build, test:policy in storage.local over them)
    async function settings() {
      const n = ++reads;   // (reads can overlap: only the latest one counts)
      let test = null;
      // Chrome can hold this answer back until its policy loads, and with no policy at all, for good. The defaults stand
      // meanwhile. Settings that come later are used then.
      const read = store.managed.get(null).then(v => v || {}, () => ({}));
      let got = await Promise.race([read, new Promise(r => setTimeout(() => r(null), SETTINGS_MS))]);
      if (got === null) { got = {}; read.then(v => { if (Object.keys(v).length) changed(); }); }
      if (one.test) test = (await store.local.get('test:policy').catch(() => ({})))['test:policy'] || null;
      if (n !== reads) return;
      policy = Store.policyOf(test || got);
      await quiet(store.session.set({ settings: policy }));
    }
    async function changed() {
      await settings();
      await kept.clearOnce();
      await tell({ b21ev: 'ready' });
    }
    // Chrome stops this page when it's idle. The settings it had stand while it reads them again, so the board never waits.
    async function start() {
      const had = (await store.session.get('settings').catch(() => ({}))).settings;
      if (!had) return settings();
      policy = Store.policyOf(had);
      quiet(settings().then(() => { if (JSON.stringify(policy) !== JSON.stringify(Store.policyOf(had))) return changed(); }));
    }

    // ---- the board's tabs. (Chrome gives the addresses of only the websites the Helper may use, 21Board's among them.)
    const tabs = () => chrome.tabs.query({ url: BOARD + '*' }).catch(() => []);
    const tell = async m => { for (const t of await tabs()) quiet(chrome.tabs.sendMessage(t.id, m, { frameId: 0 })); };
    // A board open before the Helper came, or before an update: the bridge goes in, and says ready.
    const enter = async () => { for (const t of await tabs()) await quiet(chrome.scripting.executeScript({ target: { tabId: t.id, frameIds: [0] }, files: ['origin.js', 'chrome/bridge.js'] })); };

    // ---- which device this is: Chrome's own details, where IT manages the device and installed the Helper
    async function device() {
      const da = chrome.enterprise && chrome.enterprise.deviceAttributes, out = { pid: '', loc: '', asset: '' };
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
      return Object.assign({ ext: chrome.runtime.getManifest().version, v: 1 }, await kept.run('hello', {}), await device());
    }

    // ---- messages and changes
    const fromBoard = s => !!s && s.id === chrome.runtime.id && s.frameId === 0 && s.origin === one.origin && typeof s.url === 'string' && s.url.startsWith(BOARD) && !!s.tab;
    const ready = start();
    chrome.runtime.onMessage.addListener((m, from, answer) => {
      if (!m || m.b21 !== 'chrome' || !OPS.has(m.op) || !fromBoard(from)) return false;   // (no answer at all)
      ready.then(() => (m.op === 'hello' ? hello() : kept.run(m.op, m.m))).then(answer, e => answer({ error: String(e && e.message || e) }));
      return true;
    });
    // A change in Chrome Sync reaches the board at once. (Scripts in a page can't hear it: the storage is locked.)
    store.onChanged.addListener((c, area) => {
      if (area === 'managed' || (area === 'local' && one.test && c['test:policy'])) return void quiet(changed());
      const keys = area === 'sync' ? Object.keys(c).filter(k => k.startsWith(one.keep)).map(k => k.slice(one.keep.length)).filter(F.ours) : [];
      if (!keys.length) return;
      quiet(kept.sweep());   // (turned off: what arrives late goes)
      // When each change came, for the status page: the last 100 times, never what changed.
      if (keys.some(k => /^b21\.h\./.test(k))) quiet(local.get('arrivals').then(v => local.set({ arrivals: (v.arrivals || []).concat(Date.now()).slice(-100) })));
      quiet(tell({ b21ev: 'changed', keys }));
    });
    chrome.runtime.onInstalled.addListener(d => { if (d.reason === 'install' || d.reason === 'update') quiet(ready.then(enter)); });
    quiet(ready.then(() => kept.clearOnce()).then(() => kept.sweep()));
    return { kept, ready };
  };
})(self);
