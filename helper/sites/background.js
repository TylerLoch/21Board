// 21Board Helper, websites: the background page's part. rules.json takes the refusals off by itself. This tells each
// Mini Browser window where its own website is, keeps pop-ups in the window, and minds the windows a sign-in opens.
//
// page: a Mini Browser window's own page, right under 21Board's top page. Known by its document, which only Chrome
//   gives out, so nothing a website sends can name one. A website window is a frame whose parent is a page.
// win: a window opened to sign in. kind 'signin' is a pop-up of the website's own, and 'small' is the website itself, opened by the
//   teacher from the message that a sign-in page won't open.
// A Player is a page too (mini: false), for one thing only: Live sync, where what's done in a Google file here is done on
// the teacher's other device as well (follow.js).
// Nothing is stored. Chrome stops this page when it's idle, so each page's own script (widget.js) keeps what's needed
// to go on, and is asked for it at the next start.
(function (root) {
  'use strict';
  const BLANK_MS = 10e3, SENT_MS = 30e3, OWN_MS = 60e3, OTHER_MS = 5 * 60e3, SETTINGS_MS = 1500;
  root.B21Sites = function (chrome, b21, Rules, PAGE, AGAIN) {
    const R = Rules.make(b21), nav = chrome.webNavigation, dnr = chrome.declarativeNetRequest;
    const pages = new Map(), wins = new Map(), checks = new Map();
    let set = { on: true, never: [] };
    const quiet = p => Promise.resolve(p).catch(() => null);
    const hostOf = url => { const u = R.web(url); return u ? u.hostname : ''; }, bare = h => h.replace(/^www\./, '');
    const later = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); };

    // ---- IT's settings
    async function apply(got) {
      const next = R.readSettings(got), had = JSON.stringify(set);
      const rules = await dnr.getDynamicRules();
      if (JSON.stringify(R.settingsIn(rules)) !== JSON.stringify(next)) await dnr.updateDynamicRules({ removeRuleIds: rules.map(r => r.id), addRules: R.added(next) });
      set = next;
      if (JSON.stringify(set) !== had) for (const p of pages.values()) tell(p, state());
      if (!set.on) rest();
    }
    // Chrome can hold this read back until its policy loads. The rules from last time stand until then.
    const settings = () => quiet(chrome.storage.managed.get(null)).then(v => apply(v || {}));
    const state = () => ({ op: set.on ? 'here' : 'off', never: Rules.NEVER.concat(set.never) });
    const popups = p => set.on && !p.locked && !p.kiosk;

    // ---- The Mini Browser windows
    const tell = (p, m) => quiet(chrome.tabs.sendMessage(p.tab, Object.assign({ b21: 'sites' }, m), { documentId: p.doc }));
    const under = d => pages.get(d.parentDocumentId) || null;   // (the page this frame is the website of)
    // A page is one only while Chrome's own frame tree says so: the widget's address, right under 21Board in the top page.
    async function inBoard(tab, frame, doc) {
      const [f, top] = await Promise.all([quiet(nav.getFrame({ tabId: tab, frameId: frame })), quiet(nav.getFrame({ tabId: tab, frameId: 0 }))]);
      return !!f && !!top && f.documentId === doc && f.parentFrameId === 0 && R.board(top.url) && new URL(top.url).origin === new URL(f.url).origin && (R.widget(f.url) ? 'mini' : R.player(f.url) ? 'player' : '');
    }
    async function meet(tab, frame, doc, said) {
      const kind = await inBoard(tab, frame, doc);
      if (!kind) return null;
      const p = pages.get(doc) || { tab, frame, doc, mini: kind === 'mini', follow: said.follow || null, locked: true, kiosk: true, site: null, met: !!said.again, seen: new Set() };
      p.locked = said.locked !== false; p.kiosk = said.kiosk !== false;
      if (pages.has(doc)) return p;
      pages.set(doc, p);
      for (const h of Array.isArray(said.seen) ? said.seen : []) p.seen.add(h);
      for (const w of Array.isArray(said.wins) ? said.wins : []) if (await quiet(chrome.tabs.get(w.tab))) wins.set(w.tab, Object.assign(w, { page: doc, board: tab, held: w.arrived }));
      if (said.again) await catchUp(p, true);   // (it slept. Otherwise, once the page has heard it's here.)
      return p;
    }
    // A website that opened before the Helper came, or while it slept (again).
    async function catchUp(p, again) {
      const all = await quiet(nav.getAllFrames({ tabId: p.tab })) || [], site = all.find(f => f.parentDocumentId === p.doc);
      if (p.site || !site || !R.web(site.url)) return;
      if (!p.mini) { p.site = site.errorOccurred ? null : { frame: site.frameId, doc: site.documentId, url: site.url, tapped: true }; return; }
      if (again) p.site = site.errorOccurred ? null : { frame: site.frameId, doc: site.documentId, url: site.url, tapped: true };
      else if (site.errorOccurred) tell(p, { op: 'failed', url: site.url, refused: true, tapped: false, signin: R.signin(site.url) });
      else at(p, site, { late: true });
    }
    // At each start: every Mini Browser window open now. One with no script, or an old one's, gets this one's.
    async function find() {
      for (const t of await quiet(chrome.tabs.query({ url: b21.boards.map(b => b.origin + '/*') })) || []) {
        for (const f of await quiet(nav.getAllFrames({ tabId: t.id })) || []) {
          if (f.parentFrameId !== 0 || !(R.widget(f.url) || R.player(f.url))) continue;
          const said = await quiet(chrome.tabs.sendMessage(t.id, { b21: 'sites', op: 'who' }, { documentId: f.documentId }));
          if (said) await meet(t.id, f.frameId, f.documentId, Object.assign(said, { again: true }));
          else await quiet(chrome.scripting.executeScript({ target: { tabId: t.id, documentIds: [f.documentId] }, files: ['origin.js', 'sites/widget.js'] }));
        }
      }
      const left = (await dnr.getSessionRules()).map(r => r.id).filter(id => !wins.has(id) && !wins.has(Rules.other(id)));
      if (left.length) await dnr.updateSessionRules({ removeRuleIds: left });
      rest();
    }
    const ready = (async () => {
      set = R.settingsIn(await dnr.getDynamicRules());
      await Promise.race([settings(), new Promise(r => later(r, SETTINGS_MS))]);
      await find();
    })().catch(() => {});

    // ---- Service workers, off before the page comes (early.js). page.js does it a moment after, and on a slow device a
    // website can win that moment. Its service worker then brings the refusal back, and no script gets in to take it off.
    // Chrome goes by a website's name, not its window. So the script loads in that website's other tabs, and does nothing there.
    const EARLY = new Set();
    let turn = Promise.resolve();
    function early(url) {
      const h = bare(hostOf(url));
      if (!h || EARLY.has(h) || !set.on || R.never(url, set.never)) return;
      EARLY.add(h);
      const s = { id: 'early ' + h, matches: [(b21.test ? '*' : 'https') + '://*.' + h + '/*'], js: ['origin.js', 'sites/early.js'], world: 'MAIN', runAt: 'document_start', allFrames: true, persistAcrossSessions: false };
      turn = turn.then(() => chrome.scripting.registerContentScripts([s])).catch(() => {});   // (there already, from before the Helper slept: Chrome keeps that one)
    }
    // With no Mini Browser open, it loads nowhere.
    function rest() { if (pages.size && set.on) return; EARLY.clear(); turn = turn.then(() => chrome.scripting.unregisterContentScripts()).catch(() => {}); }

    // ---- Live sync: what a person does in a website goes to the same one on the teacher's other device, and back
    // (follow.js), from this window to that one, through 21Board. A frame inside the website is named by the way to it:
    // each step its address, and which one of those it is.
    const trees = new Map();   // tab -> its frames, asked for once, until one comes or goes
    const frames = tab => { if (!trees.has(tab)) trees.set(tab, quiet(nav.getAllFrames({ tabId: tab })).then(l => l || [])); return trees.get(tab); };
    const nameOf = url => { const u = R.web(url); return u ? u.origin + u.pathname : String(url || '').slice(0, 40); };
    const kids = (all, doc) => all.filter(f => f.parentDocumentId === doc).sort((a, b) => a.frameId - b.frameId);
    function wayTo(all, p, doc) {
      const way = [];
      for (let f = all.find(x => x.documentId === doc); f && f.documentId !== p.site.doc; f = all.find(x => x.documentId === f.parentDocumentId)) {
        const like = kids(all, f.parentDocumentId).filter(x => nameOf(x.url) === nameOf(f.url));
        way.unshift([nameOf(f.url), like.findIndex(x => x.documentId === f.documentId)]);
        if (way.length > 8) return null;
      }
      return way;
    }
    function alongWay(all, p, way) {
      let doc = p.site.doc;
      for (const [name, i] of way) {
        const here = kids(all, doc), like = here.filter(x => nameOf(x.url) === name), host = here.filter(x => hostOf(x.url) === hostOf(name));
        const f = like[i] || like[0] || (host.length === 1 ? host[0] : null);
        if (!f) return '';
        doc = f.documentId;
      }
      return doc;
    }
    // The page whose website a document is in, or null.
    async function siteOf(tab, doc) {
      const mine = Array.from(pages.values()).filter(p => p.tab === tab && p.site);
      const own = mine.find(p => p.site.doc === doc || p.past === doc);   // (past: the page a link just left)
      if (own || !mine.length) return own || null;
      const all = await frames(tab);
      for (let f = all.find(x => x.documentId === doc), n = 0; f && n < 10; f = all.find(x => x.documentId === f.parentDocumentId), n++) { const p = mine.find(x => x.site && x.site.doc === f.documentId); if (p) return p; }
      return null;
    }
    const followed = url => !!set.on && !!R.web(url) && !R.never(url, set.never) && !R.signin(url);
    function watch(p, doc, url) {
      if (!p.follow || !followed(url)) return;
      const target = { tabId: p.tab, documentIds: [doc] };
      quiet(chrome.scripting.executeScript({ target, world: 'MAIN', injectImmediately: true, func: AGAIN }));
      quiet(chrome.scripting.executeScript({ target, injectImmediately: true, files: ['sites/follow.js'] })).then(() => quiet(chrome.tabs.sendMessage(p.tab, { b21: 'sites', op: 'follow', on: !!p.follow, sound: p.follow && p.follow.sound }, { documentId: doc })));
    }
    // On, off, or another device has the sound: every frame of the website hears so.
    function within(all, p) { const docs = [], add = doc => { for (const f of all) if (f.documentId === doc || (doc && f.parentDocumentId === doc)) if (!docs.includes(f)) { docs.push(f); if (f.documentId !== doc) add(f.documentId); } }; add(p.site.doc); return docs; }
    async function follow(p) {
      if (!p.site) return;
      const docs = within(await frames(p.tab), p);
      if (!docs.some(f => f.documentId === p.site.doc)) docs.push({ documentId: p.site.doc, url: p.site.url });
      for (const f of docs) if (p.follow) watch(p, f.documentId, f.url); else quiet(chrome.tabs.sendMessage(p.tab, { b21: 'sites', op: 'follow', on: false }, { documentId: f.documentId }));
    }
    // Every other frame of the website hears that a copy (again) or a person (mine) is at work in this one (again.js).
    const arm = (all, p, doc, what) => { for (const f of within(all, p)) if (f.documentId !== doc && followed(f.url)) quiet(chrome.tabs.sendMessage(p.tab, { b21: 'sites', op: 'arm', what }, { documentId: f.documentId })); };
    // A frame came inside a website.
    async function inside(d) {
      if (!Array.from(pages.values()).some(p => p.tab === d.tabId && p.follow && p.site)) return;
      const p = await siteOf(d.tabId, d.parentDocumentId);
      if (p) watch(p, d.documentId, d.url);
    }

    // ---- Where each website is
    function at(p, d, o = {}) {
      if (!p.mini) { p.site = { frame: d.frameId, doc: d.documentId, url: d.url, tapped: true }; tell(p, { op: 'at', url: d.url, step: false, same: false, late: false, tapped: true, signin: false }); watch(p, d.documentId, d.url); return; }
      const was = p.site;
      p.past = was ? was.doc : '';
      if (R.web(d.url)) p.seen.add(bare(hostOf(d.url)));   // (not the frame's own blank page)
      p.site = { frame: d.frameId, doc: d.documentId, url: d.url, tapped: R.never(d.url, set.never) };   // (no script there to hear a tap)
      tell(p, { op: 'at', url: d.url, step: d.transitionType === 'manual_subframe', same: false, late: !!o.late, tapped: !was || was.tapped, signin: R.signin(d.url), sent: (d.transitionQualifiers || []).includes('server_redirect') });   // (sent: the website sent it on to an address of its own)
      if (!set.on || R.never(d.url, set.never)) return;
      early(d.url);   // (a redirect led here, or it opened before the Helper came)
      dress(p, d);
    }
    // The Helper's scripts, in a website's page.
    function dress(p, d) {
      const target = { tabId: p.tab, documentIds: [d.documentId] };
      quiet(chrome.scripting.executeScript({ target, world: 'MAIN', injectImmediately: true, func: PAGE, args: [popups(p) ? Rules.SIGNIN : []] }));
      quiet(chrome.scripting.executeScript({ target, injectImmediately: true, files: ['sites/frame.js'] }));
      watch(p, d.documentId, d.url);
    }
    function moved(d) {   // (inside one page)
      const p = under(d);
      if (!p || !p.site) return;
      p.site.url = d.url;
      if (p.mini) tell(p, { op: 'at', url: d.url, step: d.transitionType === 'manual_subframe', same: true, late: false, tapped: p.site.tapped, signin: R.signin(d.url) });
    }
    nav.onBeforeNavigate.addListener(async d => { await ready; if (d.frameId === 0) return winGoes(d); const p = under(d); if (p && p.mini) { early(d.url); tell(p, { op: 'going', url: d.url }); } });
    nav.onCommitted.addListener(async d => {
      trees.delete(d.tabId);
      await ready;
      if (d.frameId === 0) { for (const p of Array.from(pages.values())) if (p.tab === d.tabId) forget(p); return winAt(d); }
      openerMoved(d);
      const p = under(d);
      if (p) at(p, d); else inside(d).catch(() => {});
    });
    // On a slow device Chrome can lose them, with no error: they run in the blank page it's about to replace. So once the
    // page is there, it's asked, and gets them again if they're gone.
    nav.onDOMContentLoaded.addListener(async d => {
      await ready;
      const p = d.frameId ? under(d) : null, there = () => p && p.mini && p.site && p.site.doc === d.documentId && set.on && !R.never(d.url, set.never);
      if (!there()) return;
      const r = await quiet(chrome.scripting.executeScript({ target: { tabId: p.tab, documentIds: [d.documentId] }, func: () => !!self.b21site }));
      if (r && r[0] && r[0].result === false && there()) dress(p, d);
    });
    nav.onHistoryStateUpdated.addListener(async d => { await ready; if (d.frameId) moved(d); });
    nav.onReferenceFragmentUpdated.addListener(async d => { await ready; if (d.frameId) moved(d); });
    nav.onErrorOccurred.addListener(async d => {
      await ready;
      if (d.frameId === 0) return winFailed(d);
      const p = under(d);
      if (!p || !p.mini) return;
      // ABORTED: a download, or another page asked for first. The website stays where it was.
      if (/ERR_ABORTED/.test(d.error)) return tell(p, { op: 'stopped', url: d.url });
      const tapped = !p.site || p.site.tapped;
      p.site = null;
      tell(p, { op: 'failed', url: d.url, refused: /ERR_BLOCKED_BY_(RESPONSE|CSP)$/.test(d.error), tapped, signin: R.signin(d.url) });
    });

    // ---- Windows a website opens. The website's frame may open them, so a sign-in can answer it. Everything but a
    // sign-in closes at once, and opens in the website's own window instead.
    // The frames from the one that opened it up to the website, and its page. null: not a website's.
    async function openedBy(d) {
      const all = await quiet(nav.getAllFrames({ tabId: d.sourceTabId })) || [], by = id => all.find(f => f.frameId === id), chain = [];
      if (!by(d.sourceFrameId)) return { page: null, chain };   // (it's gone already. 21Board's own frames stay.)
      for (let f = by(d.sourceFrameId); f && f.frameId > 0; f = by(f.parentFrameId)) { chain.push(f); if (pages.has(f.parentDocumentId)) return pages.get(f.parentDocumentId).mini ? { page: pages.get(f.parentDocumentId), chain } : null; }
      return null;
    }
    async function opened(d) {
      const from = wins.get(d.sourceTabId);
      if (from ? from.kind === 'small' : !Array.from(pages.values()).some(p => p.mini && p.tab === d.sourceTabId)) return;
      const by = from ? { page: pages.get(from.page), chain: [] } : await openedBy(d);
      if (!by) return;
      const p = by.page, url = d.url || 'about:blank', site = by.chain.length ? by.chain[by.chain.length - 1].url : from ? from.site : '';
      if (p && popups(p) && (R.popup(url, site, set.never) || (url === 'about:blank' && !from))) return keep(d.tabId, p, site, by.chain, from, url);
      await quiet(chrome.tabs.remove(d.tabId));
      if (p && !from && R.web(url)) tell(p, { op: 'open', url });
    }
    nav.onCreatedNavigationTarget.addListener(d => {
      const check = ready.then(() => opened(d)).catch(() => {}).then(() => { if (checks.get(d.tabId) === check) checks.delete(d.tabId); });
      checks.set(d.tabId, check);
    });
    async function keep(tab, p, site, chain, from, url) {
      const w = { tab, kind: 'signin', page: p.doc, board: p.tab, site, frames: from ? from.frames : chain.map(f => f.frameId), blank: url === 'about:blank', sent: false, arrived: false, held: false, early: false, went: [], start: url, made: Date.now(), left: 0,
        hosts: from ? from.hosts : Array.from(new Set(chain.map(f => hostOf(f.url)).filter(h => h && !Rules.SIGNIN.some(s => Rules.under(h, s))))) };
      wins.set(tab, w); share(p);
      // A small window of its own, even when the website asked for a tab. A blank one waits out of sight.
      const t = await quiet(chrome.tabs.get(tab)), box = t && await quiet(chrome.windows.get(t.windowId));
      if (box && box.type !== 'popup') await quiet(chrome.windows.create({ tabId: tab, type: 'popup', width: 520, height: 680, focused: true }));
      if (w.blank) { const now = await quiet(chrome.tabs.get(tab)); if (now) await quiet(chrome.windows.update(now.windowId, { state: 'minimized' })); later(sweep, BLANK_MS + 100); later(sweep, SENT_MS + 100); }
    }
    const ids = tab => [tab, Rules.other(tab)];
    async function hold(w) { await quiet(dnr.updateSessionRules({ removeRuleIds: ids(w.tab), addRules: R.hold(w.tab, w.hosts, w.went) })); w.held = true; }
    const share = p => tell(p, { op: 'wins', wins: Array.from(wins.values()).filter(w => w.page === p.doc) });
    const own = (w, url) => w.hosts.some(h => Rules.under(hostOf(url), h));
    const shut = w => quiet(chrome.tabs.remove(w.tab));
    // The website sent it somewhere that isn't a sign-in: that opens in the window.
    function out(w, url) { const p = pages.get(w.page); shut(w); if (p && R.web(url)) tell(p, { op: 'open', url }); }
    const mine = async d => { await checks.get(d.tabId); const w = wins.get(d.tabId); return w && w.kind === 'signin' ? w : null; };
    async function winGoes(d) {
      const w = await mine(d);
      if (!w) return;
      w.start = d.url; w.sent = R.signin(d.url); w.early = w.arrived && !w.held;
      // Before its first page shows, only the website can have asked. After it, the rules above hold the website back. (A
      // blank one waits for the page to come: a website may send it on to the sign-in from an address of its own.)
      if (!w.blank && !w.arrived && !w.sent) out(w, d.url);
    }
    async function winAt(d) {
      const w = await mine(d);
      if (!w) return;
      const p = pages.get(w.page), signin = R.popup(d.url, w.site, set.never);
      if (d.url === 'about:blank' && w.blank) return;
      if (!signin && !(R.web(d.url) && (w.arrived || R.signin(w.start)))) return out(w, d.url);
      // The rules come with the first page, not before. A sign-in can send that first request straight on, and Chrome
      // still counts it as the website's. In the moment until they're there (early), the website could send the window on.
      // Chrome marks a move the page made itself as it loaded. A form's could be either's, so it stays, for five minutes.
      if (w.early && !signin && !own(w, d.url) && d.transitionType === 'link' && !(d.transitionQualifiers || []).includes('client_redirect')) return out(w, d.url);
      const blank = w.blank, first = !w.arrived, h = hostOf(d.url), further = !signin && !own(w, d.url) && !w.went.includes(h);
      if (further) w.went.push(h);
      if (first || further) hold(w);
      w.blank = false; w.arrived = true;
      if (blank) { const t = await quiet(chrome.tabs.get(w.tab)); if (t) quiet(chrome.windows.update(t.windowId, { state: 'normal', focused: true })); }
      // left: when it closes. A sign-in page can stay. One of the website's own has answered by then, so it gets a minute.
      // Any other, such as a school's login, gets five.
      const ms = signin ? 0 : own(w, d.url) ? OWN_MS : OTHER_MS;
      w.left = ms && Math.min(w.left || Infinity, Date.now() + ms);
      if (ms) later(sweep, ms + 100);
      if (p) share(p);
    }
    async function winFailed(d) {
      const w = await mine(d);
      if (!w) return;
      if (/ERR_ABORTED/.test(d.error)) { if (d.url === w.start) { w.sent = false; sweep(); } }   // (the website stopped it, so a blank one's 10 seconds count again)
      else if (w.blank || /ERR_BLOCKED_BY_CLIENT/.test(d.error)) out(w, d.url);
    }
    // The website, or the frame in it that opened the window, went on to another website, which could steer it.
    function openerMoved(d) { const h = hostOf(d.url); for (const w of wins.values()) if (w.kind === 'signin' && w.board === d.tabId && w.frames.includes(d.frameId) && !w.hosts.includes(h) && !R.signin(d.url)) shut(w); }
    function sweep() { for (const w of wins.values()) { const end = w.blank ? w.made + (w.sent ? SENT_MS : BLANK_MS) : w.left; if (end && Date.now() >= end) shut(w); } }
    chrome.tabs.onRemoved.addListener(async tab => {
      await ready;
      trees.delete(tab);
      for (const p of Array.from(pages.values())) if (p.tab === tab) forget(p);
      const w = wins.get(tab);
      if (!w) return;
      wins.delete(tab);
      quiet(dnr.updateSessionRules({ removeRuleIds: ids(tab) }));
      const p = pages.get(w.page);
      if (p) { share(p); if (w.kind === 'small') tell(p, { op: 'closed' }); }
    });
    function forget(p) { pages.delete(p.doc); for (const w of wins.values()) if (w.page === p.doc && w.kind === 'signin') shut(w); rest(); }
    // The website itself, in a small window, to sign in. One for each Mini Browser window, and
    // only at an address a website can have.
    async function small(p, url) {
      if (!popups(p) || !R.web(url) || !p.seen.has(bare(hostOf(url))) || b21.boards.some(b => Rules.under(hostOf(url), b.host))) return;
      const had = Array.from(wins.values()).find(w => w.kind === 'small' && w.page === p.doc), t = had && await quiet(chrome.tabs.get(had.tab));
      if (t) return quiet(chrome.windows.update(t.windowId, { focused: true, state: 'normal' }));
      const box = await quiet(chrome.windows.create({ url, type: 'popup', width: 960, height: 720, focused: true }));
      if (!box || !box.tabs || !box.tabs[0]) return;
      wins.set(box.tabs[0].id, { tab: box.tabs[0].id, kind: 'small', page: p.doc, board: p.tab });
      share(p);
    }

    // ---- What the Helper's own scripts say. Chrome fills in from: this extension, the tab, the frame, and the document.
    const num = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 1e5;
    async function hear(m, from) {
      await ready;
      const tab = from.tab.id, doc = from.documentId;
      if (R.ours(from.origin)) {   // widget.js
        if (!R.widget(from.url) && !R.player(from.url)) return null;
        const p = pages.get(doc);
        if (m.op === 'hello') return await meet(tab, from.frameId, doc, m) ? state() : null;
        if (!p || p.tab !== tab) return null;
        if (m.op === 'state') {
          p.locked = m.locked !== false; p.kiosk = m.kiosk !== false;
          if (!popups(p)) for (const w of wins.values()) if (w.page === doc) shut(w);
          if (!p.met) { p.met = true; catchUp(p); }
        }
        if (m.op === 'follow') { p.follow = m.on ? { sound: /^(here|there|starter)$/.test(m.sound) ? m.sound : 'starter' } : null; if (!p.site) await catchUp(p, true); await follow(p); }
        if (m.op === 'act' && p.follow && p.site && Array.isArray(m.f) && m.f.length < 9 && m.m && typeof m.m === 'object') {
          const all = await frames(tab), to = m.f.length ? alongWay(all, p, m.f) : p.site.doc;
          if (to && /^(tap|down|up|key|words|submit)$/.test(m.m.k)) arm(all, p, to, 'again');
          if (to) quiet(chrome.tabs.sendMessage(tab, { b21: 'sites', op: 'act', m: m.m }, { documentId: to }));
          return null;
        }
        if (!p.mini) { if (m.op === 'bye') forget(p); return null; }
        if (m.op === 'alive') sweep();
        if (m.op === 'bye') forget(p);
        if (m.op === 'small' && typeof m.url === 'string') small(p, m.url);
        if (m.op === 'reload' && p.site) quiet(chrome.tabs.sendMessage(tab, { b21: 'sites', op: 'reload' }, { documentId: p.site.doc }));
        if (m.op === 'scroll' && p.site && [m.x, m.y, m.dx, m.dy, m.id].every(num)) quiet(chrome.tabs.sendMessage(tab, { b21: 'sites', op: 'scroll', x: m.x, y: m.y, dx: m.dx, dy: m.dy, id: m.id }, { documentId: p.site.doc }));
        return null;
      }
      if (m.op === 'arm') {   // follow.js, too
        const q = /^(mine|typed|stale)$/.test(m.what) && await siteOf(tab, doc);
        if (q && q.follow && q.site) arm(await frames(tab), q, doc, m.what);
        return null;
      }
      if (m.op === 'act') {   // follow.js
        const q = await siteOf(tab, doc);
        if (!q || !q.follow || !m.m || typeof m.m !== 'object') return null;
        const f = q.site.doc === doc || q.past === doc ? [] : wayTo(await frames(tab), q, doc);
        if (f) tell(q, { op: 'act', f, m: m.m, fast: m.fast === true });
        return null;
      }
      const p = Array.from(pages.values()).find(q => q.mini && q.tab === tab && q.site && q.site.doc === doc);   // frame.js
      if (!p) return null;
      if (m.op === 'tap') p.site.tapped = true;
      if (m.op === 'page' && typeof m.title === 'string') {
        tell(p, { op: 'title', title: m.title.slice(0, 200) });
        if (num(m.status) && m.status >= 400 && R.signin(p.site.url)) tell(p, { op: 'turned', url: p.site.url });
      }
      return null;
    }
    chrome.runtime.onMessage.addListener((m, from, answer) => {
      if (!m || m.b21 !== 'sites' || typeof m.op !== 'string' || !from || from.id !== chrome.runtime.id || !from.tab || !(from.frameId > 0) || !from.documentId) return false;
      hear(m, from).then(answer, () => answer(null));
      return true;
    });
    chrome.storage.onChanged.addListener((c, area) => { if (area === 'managed') ready.then(settings); });
    return { pages, wins, apply, ready, sweep };
  };
  if (typeof module === 'object' && module.exports) module.exports = root.B21Sites;
})(typeof self !== 'undefined' ? self : globalThis);
