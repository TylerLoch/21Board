// Who the Helper listens to, in Node, with a stand-in Chrome:  node --test helper/test/messages.test.js
// Its background page takes a message only from its own script, in a Mini Browser right under 21Board. Its script in that
// page, and that page, take one only from the same window. tests/suites/helper.js tries it all in Chrome.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const Rules = require('../sites/rules.js'), Sites = require('../sites/background.js');
const one = { boards: [{ origin: 'https://board.example', host: 'board.example', base: '/', keep: '' }, { origin: 'https://try.example', host: 'try.example', base: '/21Board/', keep: 'try.example:' }], test: false }, WIDGET = 'https://board.example/widgets/mini-browser/index.html';
const settle = (ms = 10) => new Promise(r => setTimeout(r, ms));

// Chrome as the background page sees it: frames by tab (id, parent, url, doc), and what it was asked to do.
function world({ frames = {}, managed = {}, dynamic = [], tabs = {} } = {}) {
  const on = {}, did = { sent: [], closed: [], injected: [], rules: [], made: [], windows: [], early: new Map() };
  const event = name => ({ addListener: f => { (on[name] = on[name] || []).push(f); } });
  const frame = (tab, f) => f && { frameId: f[0], parentFrameId: f[1], url: f[2], documentId: f[3], parentDocumentId: ((frames[tab] || []).find(p => p[0] === f[1]) || [])[3], errorOccurred: !!f[4] };
  const all = tab => (frames[tab] || []).map(f => frame(tab, f)), session = new Map();
  const chrome = {
    runtime: { id: 'helper', onMessage: event('message') },
    storage: { managed: { get: async () => managed }, onChanged: event('storage') },
    webNavigation: Object.assign({ getFrame: async ({ tabId, frameId }) => all(tabId).find(f => f.frameId === frameId) || null, getAllFrames: async ({ tabId }) => all(tabId) },
      ...['onBeforeNavigate', 'onCommitted', 'onDOMContentLoaded', 'onHistoryStateUpdated', 'onReferenceFragmentUpdated', 'onErrorOccurred', 'onCreatedNavigationTarget'].map(n => ({ [n]: event(n) }))),
    declarativeNetRequest: { getDynamicRules: async () => dynamic, updateDynamicRules: async o => { did.rules.push(o); dynamic = o.addRules; }, getSessionRules: async () => Array.from(session.values()),
      updateSessionRules: async o => { for (const id of o.removeRuleIds || []) session.delete(id); for (const r of o.addRules || []) session.set(r.id, r); } },
    scripting: { executeScript: async o => { did.injected.push(o); }, registerContentScripts: async l => { for (const s of l) { if (did.early.has(s.id)) throw new Error('Duplicate script ID'); did.early.set(s.id, s); } }, unregisterContentScripts: async () => { did.early.clear(); } },
    tabs: { query: async () => [], get: async id => { if (id in tabs) return { id, windowId: 100 + id }; throw new Error('no tab'); }, remove: async id => { did.closed.push(id); delete tabs[id]; emit('tabRemoved', id); }, sendMessage: async (tab, m, to) => { did.sent.push([tab, to.documentId, m]); }, onRemoved: event('tabRemoved') },
    windows: { get: async () => ({ type: 'popup' }), update: async (id, o) => { did.windows.push([id, o.state]); }, create: async o => { did.made.push(o); tabs[900] = 1; return { tabs: [{ id: 900 }] }; } }
  };
  const emit = async (name, ...a) => { for (const f of on[name] || []) f(...a); await settle(); };
  const ask = (m, from) => new Promise(r => { let kept = false; for (const f of on.message) kept = f(m, from, r) || kept; if (!kept) r('ignored'); });
  const sites = Sites(chrome, one, Rules, () => {});
  return { chrome, did, emit, ask, sites, session, frames, tabs, said: op => did.sent.filter(s => s[2].op === op).map(s => s[2]) };
}
const BOARD = [[0, -1, 'https://board.example/', 'top'], [5, 0, WIDGET, 'mini'], [6, 5, 'https://kids.example/', 'site']];
const mini = (o = {}) => Object.assign({ id: 'helper', tab: { id: 1 }, frameId: 5, documentId: 'mini', url: WIDGET, origin: 'https://board.example' }, o);
const start = async (o = {}) => { const w = world(Object.assign({ frames: { 1: BOARD.map(f => f.slice()) }, tabs: { 1: 1 } }, o)); await w.sites.ready; await w.ask({ b21: 'sites', op: 'hello' }, mini()); await w.ask({ b21: 'sites', op: 'state', locked: false, kiosk: false }, mini()); await settle(); return w; };
const nav = (o = {}) => Object.assign({ tabId: 1, frameId: 6, parentFrameId: 5, parentDocumentId: 'mini', documentId: 'site2', url: 'https://kids.example/2', transitionType: 'manual_subframe' }, o);

test('hello is taken only from the Mini Browser right under 21Board, by Chrome’s frame tree', async () => {
  const hello = { b21: 'sites', op: 'hello', locked: false, kiosk: false }, met = async (frames, from, m = hello) => { const w = world({ frames: { 1: frames }, tabs: { 1: 1 } }); await w.sites.ready; const r = await w.ask(m, from); return [r === 'ignored' || r === null ? null : r.op, w.sites.pages.size]; };
  assert.deepEqual(await met(BOARD, mini()), ['here', 1]);
  const none = [null, 0], inside = [[0, -1, 'https://evil.example/', 'x'], [4, 0, 'https://board.example/', 'top'], [5, 4, WIDGET, 'mini']];
  assert.deepEqual(await met(inside, mini()), none, '21Board inside another page');
  assert.deepEqual(await met([[0, -1, 'https://evil.example/', 'x'], [5, 0, WIDGET, 'mini']], mini()), none, 'the widget inside another page');
  assert.deepEqual(await met([[0, -1, 'https://board.example/docs/', 'top'], [5, 0, WIDGET, 'mini']], mini()), none, 'another page of 21Board’s host on top');
  assert.deepEqual(await met([BOARD[0], [5, 0, 'https://board.example/widgets/notes/index.html', 'mini']], mini()), none, 'another widget');
  const TRY = 'https://try.example/21Board/widgets/mini-browser/index.html', tried = mini({ url: TRY, origin: 'https://try.example' });
  assert.deepEqual(await met([BOARD[0], [5, 0, TRY, 'mini']], tried), none, 'one 21Board’s window inside the other');
  assert.equal((await met([[0, -1, 'https://try.example/21Board/', 'top'], [5, 0, TRY, 'mini']], tried))[1], 1, 'the second address, on its own');
  for (const [what, o] of Object.entries({ 'another extension': { id: 'other' }, 'no tab': { tab: undefined }, 'the top page': { frameId: 0 }, 'a website': { origin: 'https://kids.example', url: 'https://kids.example/' }, 'another document': { documentId: 'old' }, 'no document': { documentId: undefined }, 'another port': { origin: 'https://board.example:81', url: WIDGET.replace('.example', '.example:81') } })) assert.deepEqual(await met(BOARD, mini(o)), none, what);
  for (const m of [null, 'hello', { op: 'hello' }, { b21: 'other', op: 'hello' }, { b21: 'sites', op: 7 }]) assert.deepEqual(await met(BOARD, mini(), m), none, JSON.stringify(m));
});

test('a window hears only of its own website', async () => {
  const w = await start(); w.did.sent.length = 0;
  await w.emit('onCommitted', nav());
  assert.deepEqual(w.did.sent.map(s => [s[1], s[2].op, s[2].url, s[2].step]), [['mini', 'at', 'https://kids.example/2', true]]);
  w.did.sent.length = 0;
  await w.emit('onCommitted', nav({ frameId: 9, parentFrameId: 6, parentDocumentId: 'site2' })); await w.emit('onCommitted', nav({ parentDocumentId: 'other' })); await w.emit('onErrorOccurred', nav({ parentDocumentId: undefined, error: 'net::ERR_BLOCKED_BY_RESPONSE' }));
  assert.deepEqual(w.did.sent, [], 'not of a frame inside it, or of another page’s');
  assert.ok(w.did.injected.every(i => i.target.documentIds.length === 1 && ['site', 'site2'].includes(i.target.documentIds[0])), 'scripts go only into its document');
  const n = w.did.injected.length; await w.emit('onCommitted', nav({ url: 'https://mail.google.com/', documentId: 'd' })); assert.equal(w.did.injected.length, n, 'and into none on the never list');
});

test('scripts Chrome lost as a website opened go in again, once, and only there', async () => {
  const w = await start(), run = w.chrome.scripting.executeScript, asks = () => w.did.injected.filter(i => !i.injectImmediately).length, sent = () => w.did.injected.filter(i => i.injectImmediately).length;
  let there = false; w.chrome.scripting.executeScript = async o => { await run(o); return o.injectImmediately ? undefined : [{ result: there }]; };
  w.did.injected.length = 0; await w.emit('onCommitted', nav()); const n = sent(); assert.ok(n >= 2);
  await w.emit('onDOMContentLoaded', nav()); assert.deepEqual([asks(), sent()], [1, 2 * n], 'gone, so they go in again');
  assert.ok(w.did.injected.slice(-n).every(i => i.target.documentIds[0] === 'site2'), 'into the same page');
  there = true; await w.emit('onDOMContentLoaded', nav()); assert.deepEqual([asks(), sent()], [2, 2 * n], 'there, so nothing goes in');
  there = false;
  for (const o of [{ documentId: 'old' }, { frameId: 0, parentFrameId: -1 }, { frameId: 9, parentFrameId: 6, parentDocumentId: 'site2' }, { parentDocumentId: 'other' }]) await w.emit('onDOMContentLoaded', nav(o));
  await w.emit('onCommitted', nav({ url: 'https://mail.google.com/', documentId: 'd' })); await w.emit('onDOMContentLoaded', nav({ url: 'https://mail.google.com/', documentId: 'd' }));
  assert.deepEqual([asks(), sent()], [2, 2 * n], 'never an older page, 21Board, a frame inside, another window’s, or the never list');
});

test('a website that opened before the Helper is found once, refused or not', async () => {
  const late = async error => { const w = world({ frames: { 1: [BOARD[0], BOARD[1], [6, 5, 'https://kids.example/', 'site', error]] }, tabs: { 1: 1 } }), state = locked => w.ask({ b21: 'sites', op: 'state', locked, kiosk: false }, mini()); await w.sites.ready; await w.ask({ b21: 'sites', op: 'hello' }, mini()); for (const locked of [false, true, false]) { await state(locked); await settle(); } return w.did.sent.map(s => [s[2].op, s[2].late, s[2].refused]); };
  assert.deepEqual(await late(false), [['at', true, undefined]]); assert.deepEqual(await late(true), [['failed', undefined, true]]);
});

test('what the scripts may ask, with every type checked', async () => {
  const w = await start(), ask = m => w.ask(Object.assign({ b21: 'sites' }, m), mini()), site = (m, o) => w.ask(Object.assign({ b21: 'sites' }, m), Object.assign({ id: 'helper', tab: { id: 1 }, frameId: 6, documentId: 'site', url: 'https://kids.example/', origin: 'https://kids.example' }, o));
  await ask({ op: 'scroll', x: 1, y: 2, dx: 3, dy: 4, id: 1 }); assert.deepEqual(w.did.sent.at(-1), [1, 'site', { b21: 'sites', op: 'scroll', x: 1, y: 2, dx: 3, dy: 4, id: 1 }]);
  const n = w.did.sent.length;
  for (const bad of [{ x: '1' }, { dy: NaN }, { dx: Infinity }, { id: null }]) await ask(Object.assign({ op: 'scroll', x: 1, y: 2, dx: 3, dy: 4, id: 1 }, bad));
  await site({ op: 'scroll', x: 1, y: 2, dx: 3, dy: 4, id: 1 }); await site({ op: 'page', title: 5 }); await site({ op: 'page', title: 'Old' }, { documentId: 'gone' }); await site({ op: 'page', title: 'Inside' }, { frameId: 9, documentId: 'in' });
  assert.equal(w.did.sent.length, n, 'nothing else gets through');
  await site({ op: 'page', title: 'T'.repeat(900), status: 403 }); assert.equal(w.said('title')[0].title.length, 200); assert.equal(w.said('turned').length, 0, 'a 403 counts only on a sign-in page');
  await w.emit('onCommitted', nav({ url: 'https://accounts.google.com/in', documentId: 'g' })); await site({ op: 'page', title: 'Sorry', status: 403 }, { documentId: 'g', url: 'https://accounts.google.com/in', origin: 'https://accounts.google.com' }); assert.equal(w.said('turned').length, 1);
  // The small window: only for a website this window has shown, one at a time, and not on a locked board. A blank page is no
  // website. It stays off the list, and opens nothing even if it were there.
  await w.emit('onCommitted', nav({ url: 'about:blank', documentId: 'blank' })); assert.deepEqual(Array.from(w.sites.pages.get('mini').seen), ['kids.example', 'accounts.google.com']);
  w.sites.pages.get('mini').seen.add('');
  for (const url of ['https://other.example/', 'https://board.example/', 'javascript:1', 'http://kids.example/', 'about:blank', 'chrome://version/', 7]) await ask({ op: 'small', url });
  await site({ op: 'small', url: 'https://kids.example/' }); await settle(); assert.equal(w.did.made.length, 0);
  await ask({ op: 'small', url: 'https://www.kids.example/' }); await settle(); await ask({ op: 'small', url: 'https://kids.example/' }); await settle(); assert.deepEqual(w.did.made.map(o => [o.url, o.type]), [['https://www.kids.example/', 'popup']]);
  await w.emit('tabRemoved', 900); assert.equal(w.said('closed').length, 1);
  await ask({ op: 'state', locked: true, kiosk: false }); await ask({ op: 'small', url: 'https://kids.example/' }); await settle(); assert.equal(w.did.made.length, 1);
});

test('a window a website opens stays only for a sign-in, and only the sign-in moves it', async () => {
  const w = await start(), open = async (id, url, o = {}) => { w.tabs[id] = 1; await w.emit('onCreatedNavigationTarget', Object.assign({ tabId: id, sourceTabId: 1, sourceFrameId: 6, url }, o)); }, top = (id, url, o) => Object.assign({ tabId: id, frameId: 0, parentFrameId: -1, url }, o);
  await open(20, 'https://kids.example/game'); assert.deepEqual([w.did.closed, w.said('open').map(m => m.url)], [[20], ['https://kids.example/game']]);
  await open(21, 'https://accounts.google.com/o'); assert.deepEqual(w.did.closed, [20]); assert.ok(!w.session.has(21), 'nothing holds it until its first page, since a sign-in can send it straight on');
  await w.emit('onBeforeNavigate', top(21, 'https://accounts.google.com/o')); await w.emit('onCommitted', top(21, 'https://accounts.google.com/o')); assert.deepEqual(w.session.get(21).condition.initiatorDomains, ['kids.example']); await w.emit('onBeforeNavigate', top(21, 'https://kids.example/back')); await w.emit('onCommitted', top(21, 'https://kids.example/back')); assert.deepEqual(w.did.closed, [20], 'it comes back to the website');
  await w.emit('onErrorOccurred', top(21, 'https://kids.example/game', { error: 'net::ERR_BLOCKED_BY_CLIENT' })); assert.deepEqual(w.did.closed, [20, 21], 'the website can’t send it on');
  await open(22, 'https://accounts.google.com/o'); await w.emit('onBeforeNavigate', top(22, 'https://games.example/')); assert.deepEqual(w.did.closed.slice(2), [22], 'or anywhere before the sign-in shows');
  await open(23, 'https://accounts.google.com/o'); await open(24, 'https://games.example/', { sourceTabId: 23, sourceFrameId: 0 }); assert.deepEqual(w.did.closed.slice(3), [24], 'a sign-in window opens no other');
  await w.emit('onCommitted', nav({ url: 'https://evil.example/' })); assert.deepEqual(w.did.closed.slice(4), [23], 'it closes when the website goes on to another');
  await open(25, 'https://help.example/', { sourceFrameId: 5 }); await open(26, 'https://help.example/', { sourceFrameId: 0 }); await open(27, 'https://help.example/', { sourceTabId: 8 }); assert.equal(w.did.closed.length, 5, '21Board’s own links, and other tabs’, are left alone');
  await open(28, 'https://games.example/', { sourceFrameId: 77 }); assert.deepEqual(w.did.closed.slice(5), [28], 'one from a frame that’s gone is a website’s');
  await open(31, 'https://accounts.google.com/o'); await w.emit('onCommitted', top(31, 'https://accounts.google.com/o')); await w.emit('onCommitted', top(31, 'https://kids.example/back')); await open(32, 'about:blank'); w.sites.sweep(); assert.equal(w.did.closed.length, 6);
  const real = Date.now; try { Date.now = () => real() + 11e3; w.sites.sweep(); assert.deepEqual(w.did.closed.slice(6), [32], 'a blank one closes after 10 seconds'); await settle(); Date.now = () => real() + 61e3; w.sites.sweep(); assert.deepEqual(w.did.closed.slice(7), [31], 'and one left on the website’s own page after a minute'); } finally { Date.now = real; }
  // A page the sign-in went to that isn't the website's own, such as a school's login, moves itself, and closes after five
  // minutes. A blank one closes after 10 seconds, or 30 while a sign-in is on its way to it.
  await open(33, 'https://accounts.google.com/o'); await w.emit('onBeforeNavigate', top(33, 'https://accounts.google.com/o')); await w.emit('onCommitted', top(33, 'https://sso.example/in')); assert.deepEqual([w.session.get(33).condition.excludedRequestDomains.at(-1), w.session.get(Rules.other(33)).condition.excludedInitiatorDomains.at(-1)], ['sso.example', 'sso.example']);
  for (const id of [34, 35]) { await open(id, 'about:blank'); await w.emit('onBeforeNavigate', top(id, 'https://accounts.google.com/slow')); }
  await w.emit('onErrorOccurred', top(34, 'https://accounts.google.com/slow', { error: 'net::ERR_ABORTED' })); assert.equal(w.did.closed.length, 8);
  const at = async (s, id, what) => { Date.now = () => real() + s * 1000; w.sites.sweep(); await settle(); assert.deepEqual(w.did.closed.splice(8), [].concat(id), what); };
  try { await at(11, 34, 'one the website stopped'); await at(31, 35, 'one still on its way'); await at(299, [], 'a school’s login'); await at(301, 33, 'a school’s login left up'); } finally { Date.now = real; }
  // The moment before Chrome has the rules: the page's own move stays, and the website's closes the window.
  w.chrome.declarativeNetRequest.updateSessionRules = () => new Promise(() => {});
  for (const [id, transitionQualifiers] of [[36, ['client_redirect']], [37, []]]) { await open(id, 'https://accounts.google.com/o'); await w.emit('onCommitted', top(id, 'https://accounts.google.com/o')); await w.emit('onBeforeNavigate', top(id, 'https://sso.example/in')); await w.emit('onCommitted', top(id, 'https://sso.example/in', { transitionType: 'link', transitionQualifiers })); }
  assert.deepEqual(w.did.closed.splice(8), [37]); await w.emit('tabRemoved', 36);
  await w.ask({ b21: 'sites', op: 'state', locked: true, kiosk: false }, mini()); await open(29, 'https://accounts.google.com/o'); await open(30, 'about:blank'); assert.deepEqual(w.did.closed.slice(8), [29, 30], 'locked, none stays');
});

test('a sign-in window open while the Helper slept goes on where it was', async () => {
  const w = world({ frames: { 1: BOARD }, tabs: { 1: 1, 40: 1 } }), top = o => Object.assign({ tabId: 40, frameId: 0, parentFrameId: -1, url: 'https://sso.example/in', transitionType: 'link', transitionQualifiers: [] }, o);
  await w.sites.ready; await w.ask({ b21: 'sites', op: 'hello', locked: false, kiosk: false, wins: [{ tab: 40, kind: 'signin', page: 'old', board: 1, site: 'https://kids.example/', frames: [6], hosts: ['kids.example'], went: [], blank: false, arrived: true, held: false, start: 'https://accounts.google.com/o', left: 0 }] }, mini());
  await w.emit('onBeforeNavigate', top()); await w.emit('onCommitted', top()); assert.deepEqual(w.did.closed, []);
});

test('IT’s settings: read, applied at once, and kept while Chrome holds them back', async () => {
  const w = await start({ managed: { neverSites: ['kids.example'] } });
  assert.deepEqual(w.did.rules.at(-1).addRules.map(r => r.condition.requestDomains), [['kids.example']]);
  w.did.sent.length = 0; await w.sites.apply({ on: false }); assert.deepEqual(w.did.sent.map(s => s[2].op), ['off']);
  await w.sites.apply({ on: false }); assert.equal(w.did.rules.length, 2, 'the same settings write nothing');
  const slow = world({ dynamic: Rules.make(one).added({ on: false, never: [] }) }); slow.chrome.storage.managed.get = () => new Promise(() => {});
  const wait = settle(2000); await Promise.race([slow.sites.ready, wait]); assert.equal(slow.did.rules.length, 0); assert.equal((await slow.chrome.declarativeNetRequest.getDynamicRules()).length, 1);
});

// The two ends in the Mini Browser's page: the Helper's script there, and the widget's own helper.js.
function windowOf(file, more = {}) {
  const heard = [], posted = [], box = vm.createContext(Object.assign({ console, setTimeout, clearTimeout, setInterval: () => 0, performance, URL, location: { origin: 'https://board.example', protocol: 'https:' }, addEventListener: (t, f) => { if (t === 'message') heard.push(f); }, postMessage: (m, to) => posted.push([m, to]), requestAnimationFrame: f => f() }, more));
  box.self = box.window = box; box.top = box.parent = {};
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', file), 'utf8'), box);
  const own = vm.runInContext('window', box), say = (data, o = {}) => heard.forEach(f => f(Object.assign({ data, source: own, origin: 'https://board.example' }, o)));
  return { box, posted, say };
}
test('the page and the Helper’s script in it hear only their own window', async () => {
  const asked = [], hears = [], doc = { documentElement: { setAttribute() {}, removeAttribute() {}, hasAttribute: () => false } };
  const s = windowOf('helper/sites/widget.js', { B21: one, document: doc, chrome: { runtime: { id: 'helper', sendMessage: async m => { asked.push(m); return null; }, onMessage: { addListener: f => hears.push(f) } } } });
  asked.length = 0;
  let kept; for (const m of [{ op: 'at', url: 'about:blank' }, { op: 'at', url: 'https://www.kids.example/' }, { op: 'who' }]) hears[0]({ b21: 'sites', ...m }, { id: 'helper' }, k => { kept = k; });
  assert.deepEqual(Array.from(kept.seen), ['kids.example'], 'it keeps the websites it was told of, and no blank page');
  const small = { b21helper: 1, to: 'helper', op: 'small', url: 'https://kids.example/' };
  s.say(small, { source: {} }); s.say(small, { origin: 'https://kids.example' }); for (const m of [null, 'x', { ...small, b21helper: 2 }, { ...small, to: 'page' }, { ...small, op: 'hello2' }, { ...small, op: 'constructor' }, { ...small, url: 7 }, { ...small, url: 'x'.repeat(5000) }, { ...small, op: 'scroll', x: 'a' }]) s.say(m);
  assert.deepEqual(asked, []); s.say(small); assert.deepEqual(asked.map(m => ({ ...m })), [{ op: 'small', url: 'https://kids.example/', b21: 'sites' }]);

  const E = require('../../widgets/mini-browser/engine.js'), saw = [], el = { onclick: null }, frame = { setAttribute() {}, getAttribute: () => '', contentWindow: { location: { replace: u => saw.push('replace ' + u) } }, set src(u) { saw.push('src ' + u); } };
  const W = { E, Sites: { refuses: () => '', nameOf: () => '' }, OWN: ['board.example'], SANDBOX: 'allow-scripts', t: k => k, trail: [], at: -1, frame, url: 'https://kids.example/', screen: 'site', locked: false, kiosk: false, markName: () => '', srcOf: u => u, putOut: why => saw.push('out ' + why), keep: u => saw.push('keep ' + u), show() {}, wont: n => saw.push('wont ' + n), redraw() {}, arrived() {}, left() {}, refresh() {}, went() {} };
  const p = windowOf('widgets/mini-browser/helper.js', { document: { getElementById: () => el, documentElement: doc.documentElement } }), H = p.box.B21MiniHelper(W), at = (url, o) => ({ b21helper: 1, to: 'page', op: 'at', url, step: true, same: false, tapped: true, ...o });
  p.say(at('https://evil.example/')); assert.equal(H.here, false); p.say({ b21helper: 1, to: 'page', op: 'here', never: [] }, { source: {} }); assert.equal(H.here, false, 'a website can’t say the Helper is here');
  p.say({ b21helper: 1, to: 'page', op: 'here', never: [] }); assert.equal(H.here, true); p.say(at('https://kids.example/')); assert.equal(H.now(), 'https://kids.example/');
  for (const [m, o] of [[at('https://evil.example/'), { source: {} }], [at('https://evil.example/'), { origin: 'https://evil.example' }], [at(7)], [{ ...at('https://evil.example/'), to: 'helper' }], [{ ...at('https://evil.example/'), op: 'toString' }]]) p.say(m, o);
  assert.equal(H.now(), 'https://kids.example/'); assert.deepEqual(saw, []);
  // An address the two rules refuse never opens or shows, whatever says it.
  p.say({ b21helper: 1, to: 'page', op: 'open', url: 'javascript:1' }); p.say({ b21helper: 1, to: 'page', op: 'open', url: 'https://board.example/' }); assert.deepEqual(saw, []);
  p.say(at('https://board.example:8443/')); assert.deepEqual(saw, ['out own']);
});

test('service workers are off before a website’s page comes, by its name, only while a Mini Browser is open', async () => {
  const w = await start({ managed: { neverSites: ['never.example'] } }), names = () => Array.from(w.did.early.values(), s => s.matches.join()).sort().join(' ');
  assert.equal(names(), 'https://*.kids.example/*');   // (the one that was open already)
  for (const url of ['https://www.maps.example/a', 'https://maps.example/b', 'https://sub.never.example/', 'https://mail.google.com/', 'https://shop.example/checkout']) await w.emit('onBeforeNavigate', nav({ url }));
  await w.emit('onBeforeNavigate', nav({ url: 'https://other.example/', parentDocumentId: 'another page' }));
  assert.equal(names(), 'https://*.kids.example/* https://*.maps.example/*');
  for (const s of w.did.early.values()) assert.deepEqual([s.js, s.world, s.runAt, s.allFrames, s.persistAcrossSessions], [['origin.js', 'sites/early.js'], 'MAIN', 'document_start', true, false]);
  await w.ask({ b21: 'sites', op: 'bye' }, mini()); await settle();
  assert.equal(names(), '');
});

test('early.js turns register() off only in a website window, and leaves nothing behind', () => {
  const code = ['origin.js', 'sites/early.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n'), us = 'https://boardapp.ccsd21.org', lab = 'https://tylerloch.github.io';
  const off = up => { const register = () => {}, C = function () {}; C.prototype.register = register; const g = { ServiceWorkerContainer: C, location: { ancestorOrigins: up }, DOMException, Promise }; g.self = g; vm.runInNewContext(code, g); assert.ok(!('B21' in g)); return C.prototype.register !== register; };
  assert.deepEqual([[us, us], [], [us], ['https://evil.example', us], [us, 'https://evil.example'], [us, us, us], [lab, lab], [lab, us]].map(off), [true, false, false, false, false, false, true, false]);
});

// ---- Live sync (follow.js): what a person does goes only from a followed website to its own window, and back.
const DEEP = BOARD.concat([[7, 6, 'https://game.example/play', 'game'], [8, 6, 'https://game.example/play?b', 'game b'], [9, 0, 'https://board.example/widgets/youtube-player/index.html', 'player'], [10, 9, 'https://docs.google.com/presentation/d/x/embed', 'deck']]);
const site = (o = {}) => Object.assign({ id: 'helper', tab: { id: 1 }, frameId: 6, documentId: 'site', url: 'https://kids.example/', origin: 'https://kids.example' }, o);
const act = (m, o = {}) => Object.assign({ b21: 'sites', op: 'act', m }, o), follows = w => w.did.injected.filter(o => (o.files || []).includes('sites/follow.js')).map(o => o.target.documentIds[0]);

test('a website is followed only while its window asks, in every frame of it, and never a sign-in page or the never list', async () => {
  const w = await start({ frames: { 1: DEEP.map(f => f.slice()) } });
  await w.ask(act({ k: 'tap' }), site()); assert.equal(w.said('act').length, 0, 'nothing goes over before the window asks');
  await w.ask({ b21: 'sites', op: 'follow', on: true, sound: 'here' }, mini()); await settle();
  assert.deepEqual(follows(w).sort(), ['game', 'game b', 'site']);
  await w.ask(act({ k: 'tap' }), site()); await w.ask(act({ k: 'tap' }), site({ frameId: 8, documentId: 'game b' }));
  assert.deepEqual(w.did.sent.filter(s => s[2].op === 'act').map(s => [s[1], s[2].f]), [['mini', []], ['mini', [['https://game.example/play', 1]]]]);
  // back in: to the website, and to the same frame inside it
  w.did.sent.length = 0;
  await w.ask(act({ k: 'tap' }, { f: [] }), mini()); await w.ask(act({ k: 'tap' }, { f: [['https://game.example/play', 1]] }), mini()); await w.ask(act({ k: 'tap' }, { f: [['https://elsewhere.example/', 0]] }), mini()); await settle();
  assert.deepEqual(w.did.sent.filter(s => s[2].op === 'act').map(s => s[1]), ['site', 'game b']);
  // a website can't ask, nor speak for a window that isn't its own
  await w.ask({ b21: 'sites', op: 'follow', on: true, sound: 'here' }, site()); w.did.sent.length = 0;
  await w.ask(act({ k: 'tap' }), site({ documentId: 'nobody' })); assert.equal(w.said('act').length, 0);
  // the next page: a sign-in page and the never list aren't followed
  w.did.injected.length = 0;
  for (const url of ['https://accounts.google.com/in', 'https://mail.google.com/box']) await w.emit('onCommitted', nav({ url }));
  assert.deepEqual(follows(w), []);
  await w.emit('onCommitted', nav({ url: 'https://kids.example/3' })); assert.deepEqual(follows(w), ['site2']);
  // off again
  w.did.sent.length = 0; await w.ask({ b21: 'sites', op: 'follow', on: false }, mini()); await settle();
  assert.ok(w.did.sent.some(s => s[2].op === 'follow' && s[2].on === false)); w.did.sent.length = 0;
  await w.ask(act({ k: 'tap' }), site({ documentId: 'site2' })); assert.equal(w.said('act').length, 0);
});

test('a Player gets one thing from the Helper: its Google file is followed. No other script goes in it', async () => {
  const w = world({ frames: { 1: DEEP.map(f => f.slice()) }, tabs: { 1: 1 } }), player = mini({ frameId: 9, documentId: 'player', url: 'https://board.example/widgets/youtube-player/index.html' });
  await w.sites.ready; await w.ask({ b21: 'sites', op: 'hello', locked: false, kiosk: false }, player); await settle();
  assert.deepEqual(w.did.injected.map(o => o.target.documentIds && o.target.documentIds[0]).filter(d => d === 'deck'), []);
  await w.ask({ b21: 'sites', op: 'follow', on: true, sound: 'starter' }, player); await settle();
  assert.deepEqual(follows(w), ['deck']); assert.ok(!w.did.injected.some(o => (o.files || []).includes('sites/frame.js')));
  await w.ask(act({ k: 'slide', s: 'id.p' }), site({ frameId: 10, documentId: 'deck', url: 'https://docs.google.com/presentation/d/x/embed', origin: 'https://docs.google.com' }));
  assert.deepEqual(w.did.sent.filter(s => s[2].op === 'act').map(s => s[1]), ['player']);
});
