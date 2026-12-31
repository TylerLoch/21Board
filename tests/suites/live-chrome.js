// Live sync through Chrome (labs; board.js, sections 13e and 13f): two devices with the 21Board Helper, on one board in
// Chrome with no Drive folder, find each other with no code. Each keeps a small live file there, beside its board. The
// Helper's real bridge.js and store.js run against a stand-in Chrome Sync (tests/lib.js, chromeSync), and every socket to
// 21cast.ccsd21.org is answered by the stand-in (matchServer), never the real one.
'use strict';
module.exports = T => {
  const { ok, skip, BASE, fs, path, http, ROOT, TYPES, boardUp, openSettings, addNote, typeAndTime, notesText, chromeSync, helperDevice, chanWaits, chanState, eventually, syncWaits, nameDevice, linkFolder, addWin, drawPic,
    CLOCK, matchServer, autoWaits, liveSwitch, liveRecord, LIVE_FILE_RE, hear, heard, countRounds, roundsRun, helperTestBuild, helperProfile, helperMissing } = T;
  const CROS = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = (fn, ms = 15000) => eventually(fn, ms);

  // ---- devices
  // Short waits, and Live's card and messages watched. lookChrome stays long, so what comes is found by the Helper's word
  // for it, never by the next look. (twoChrome: a minute, but for the check of it. waits: others)
  const settle = async d => {
    await syncWaits(d.p, { idle: 2500 }); await chanWaits(d.p); await autoWaits(d.p, Object.assign({ lookChrome: 60000, twoChrome: 3000 }, d.waits)); await hear(d.p);
    await d.p.evaluate(() => { window.__cards = 0; new MutationObserver(() => { const c = document.getElementById('live-card'), open = !!(c && c.classList.contains('open')); if (open && !window.__cardOpen) window.__cards++; window.__cardOpen = open; }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); });
    return d;
  };
  // A Chromebook with the Helper, open and ready, named label. opts: helperDevice's, waits, and welcome (a new device, which takes the board in Chrome).
  const book = async (browser, hub, label, errors, server, opts = {}) => {
    const d = Object.assign(await helperDevice(browser, hub, Object.assign({ ua: CROS }, opts)), { label, waits: opts.waits });
    await d.c.addInitScript(CLOCK);
    await d.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label));
    d.p.on('pageerror', e => errors.push(label + ': ' + e.message));
    await d.p.goto(BASE); await boardUp(d.p, { fonts: false, welcome: !!opts.welcome }); await nameDevice(d.p, label);
    return settle(d);
  };
  const reload = async d => { await d.p.reload(); await boardUp(d.p, { fonts: false }); return settle(d); };
  const devOf = d => d.p.evaluate(() => window.__board21.link.dev());
  // The first device's board goes to Chrome. A second one takes it.
  const toChrome = async (d, hub) => {
    await d.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
    const id = await devOf(d);
    await until(async () => (await chanState(d.p)).state === 'live' && !!(await hub.text(id)), 20000);
    return (await chanState(d.p)).board;
  };
  const took = async (browser, hub, label, errors, server, opts = {}) => {
    const d = await book(browser, hub, label, errors, server, Object.assign({ welcome: true }, opts)), id = await devOf(d);
    await d.p.evaluate(() => window.__board21.chan.look());
    await until(async () => (await chanState(d.p)).state === 'live' && !!(await hub.text(id)), 20000);
    return d;
  };
  const isLive = d => d.p.evaluate(() => { const L = window.__board21.live; return L.open() && !!L.dc && L.dc.readyState === 'open' && L.met; }).catch(() => false);
  const bothLive = (a, b, ms = 20000) => until(async () => await isLive(a) && await isLive(b), ms);
  const ended = (a, b, ms = 10000) => until(async () => !await isLive(a) && !await isLive(b), ms);
  const cards = d => d.p.evaluate(() => window.__cards || 0);
  const looks = async (ds, n = 3) => { for (let i = 0; i < n; i++) { for (const d of ds) await d.p.evaluate(() => window.__board21.chan.look()); await sleep(500); } };   // (a round after each look)

  // ---- live files in Chrome: { of: whose, key, b, rec }, each found by its name
  const records = async hub => {
    const out = [];
    for (const k of hub.keys()) { const h = /^b21\.h\./.test(k) && hub.item(k), m = h && LIVE_FILE_RE.exec(h.n || ''); if (m) { const t = await hub.text(k.slice(6)); out.push({ of: m[1], key: k.slice(6), b: h.b, rec: t ? JSON.parse(t) : null }); } }
    return out;
  };
  const recordOf = async (hub, d) => { const id = await devOf(d); return (await records(hub)).find(r => r.of === id) || null; };
  // How many times something was written to Chrome: a device's board, or its live file.
  const wrote = (hub, key) => hub.area.log.filter(([w, keys]) => w === 'set' && keys.includes('b21.h.' + key)).length;
  const LIVE_KEY = /^l[0-9a-z]{11}$/;
  const texts = async hub => { const out = []; for (const k of hub.keys().filter(x => /^b21\.h\./.test(x))) out.push(await hub.text(k.slice(6)) || ''); return out; };
  const said = async (...ds) => (await Promise.all(ds.map(d => heard(d.p)))).flat();
  const rowOf = async d => { await openSettings(d.p); const t = await d.p.evaluate(() => { const h = document.getElementById('live-h'), g = h && h.nextElementSibling; return g ? { text: g.innerText.replace(/\s+/g, ' ').trim(), sw: !!g.querySelector('[data-act="live-auto"]'), show: !!g.querySelector('[data-act="live-show"]') } : null; }); await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250); return t; };
  const tick = (d, ms) => d.p.evaluate(ms => localStorage.setItem('test-clock', String((+localStorage.getItem('test-clock') || 0) + ms)), ms);
  const noErrors = errors => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));

  return [
    ['Live sync through Chrome: two devices go live with no taps, an edit and photos cross, and they end and start again', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync();
      let A = null, B = null;
      try {
        A = await book(browser, hub, 'Room 12 laptop', errors, server);
        const ik = await addNote(A.p, 'Spelling words'), tk = await addWin(A.p, 'todo', { fonts: false });
        const X = await toChrome(A, hub);
        await until(async () => !!(await recordOf(hub, A)));
        const rA = await recordOf(hub, A);
        ok(rA && rA.rec && rA.rec.open === true && rA.rec.board === X && rA.rec.dev === await devOf(A) && !rA.rec.knock && server.held() === 0, 'alone, the laptop has a live file in Chrome, open, and holds no code: ' + JSON.stringify(rA && rA.rec));
        ok(rA && LIVE_KEY.test(rA.key) && rA.key !== rA.of && rA.b !== X && JSON.stringify(rA.rec).length < 1000, 'under a key of its own, for a board id of its own: ' + JSON.stringify(rA && [rA.key, rA.b]));
        B = await took(browser, hub, 'the smartboard', errors, server, { viewport: { width: 1600, height: 900 } });
        ok(await bothLive(A, B), 'the smartboard opens, and both are live with no taps: ' + JSON.stringify([await isLive(A), await isLive(B)]));
        ok(await cards(A) + await cards(B) === 0 && server.wrong() === 0, 'no code was shown or typed');
        await until(async () => (await said(A, B)).filter(t => /^Live with /.test(t)).length === 2, 5000);
        const s = await said(A, B), rows = [await rowOf(A), await rowOf(B)];
        ok(s.includes('Live with Room 12 laptop.') && s.includes('Live with the smartboard.'), 'each says so once: ' + JSON.stringify(s));
        ok(rows.every(r => r && r.sw && !r.show) && rows[0].text.startsWith('Live with the smartboard') && rows[1].text.startsWith('Live with Room 12 laptop'), 'Settings › Live sync shows the switch and the other device, as with a folder: ' + JSON.stringify(rows));
        // ---- An edit, a photo in a To Do, and the page's photo.
        const ms = await typeAndTime(A, B, ik, 'Spelling words, page 12', 3000);
        ok(ms >= 0, `an edit shows on the other in ${ms} ms`);
        const src = 'data:image/png;base64,' + (await drawPic(A.p, 140, 90)).toString('base64'), id = await A.p.evaluate(s => window.__board21.images.idOf(s), src);
        await A.p.evaluate(async ([k, s, id]) => { const W = window.__board21, v = { title: '', items: [{ id: 'a', name: 'Feed Mr. Goat', emoji: id, done: false }], b21pics: { [id.slice(4)]: s } }; W.state.data.set(k, v); await W.writer.put(`data:${W.state.boardId}:${k}`, 'data', v); }, [tk, src, id]);
        await A.p.setInputFiles('#photo-input', { name: 'Beach.jpg', mimeType: 'image/jpeg', buffer: await drawPic(A.p, 900, 600, 'image/jpeg') });
        const has = d => d.p.evaluate(([s, id]) => { const S = window.__board21.state; return [Array.from(S.data.values()).some(v => v && v.items && v.items.some(x => x.emoji === id) && (v.b21pics || {})[id.slice(4)] === s), (S.media.get('background') || {}).name || '']; }, [src, id]);
        ok(await until(async () => (await has(B)).join() === 'true,Beach.jpg', 15000), 'a photo in a To Do, and the page’s photo, show there too: ' + JSON.stringify(await has(B)));
        await until(async () => (await texts(hub)).filter(t => /Feed Mr\. Goat/.test(t)).length === 2, 20000);
        const inChrome = await texts(hub);
        ok(inChrome.filter(t => /Feed Mr\. Goat/.test(t)).length === 2 && !inChrome.some(t => /data:image|b21pics|Beach/.test(t)), 'both boards are in Chrome, with neither photo');
        // ---- The switch off on one: both end, and the photos stay. An edit after goes through Chrome alone.
        const pub = ((await recordOf(hub, A)) || { rec: {} }).rec.pub;
        ok(await liveSwitch(A.p, false), 'the laptop’s switch is there');
        ok(await ended(A, B) && await until(async () => !(await recordOf(hub, A)), 5000), 'turned off, live sync ends on both, and the laptop’s live file is gone: ' + JSON.stringify((await recordOf(hub, A))));
        const at0 = await A.p.evaluate(() => window.__board21.live.stats.sent);
        await A.p.evaluate(([k, t]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${k}`, 'data', { text: t }); }, [ik, 'After it ended']);
        ok(await until(async () => { await looks([A, B], 1); return (await notesText(B.p)).includes('After it ended'); }, 30000) && await A.p.evaluate(() => window.__board21.live.stats.sent) === at0, 'an edit after goes through Chrome alone');
        ok((await has(A)).join() === 'true,Beach.jpg' && (await has(B)).join() === 'true,Beach.jpg', 'and the photos stay on both: ' + JSON.stringify([await has(A), await has(B)]));
        ok((await rowOf(A)).show, 'with the switch off, Show code and Enter code are there');
        // ---- On again, then the smartboard opened again.
        await liveSwitch(A.p, true);
        ok(await bothLive(A, B) && ((await recordOf(hub, A)) || { rec: {} }).rec.pub !== pub, 'on again, they go live again, with a new key');
        await reload(B);
        ok(await bothLive(A, B), 'opened again, the smartboard goes live again');
        const n = (await said(A, B)).filter(t => /^Live with /.test(t)).length;
        ok(n === 1 && await cards(A) + await cards(B) === 0, `with no word for it on the laptop, and no taps (${n})`);
        noErrors(errors);
      } finally { if (A) await A.close(); if (B) await B.close(); }
    }],

    ['Live sync through Chrome: Turn off, a pause by IT, Erase everything, and a Drive folder each end it, and the live file goes', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync();
      let A = null, B = null, C = null;
      try {
        A = await book(browser, hub, 'Room 12 laptop', errors, server, { drive: true });
        await addNote(A.p, 'Spelling words'); await toChrome(A, hub);
        B = await took(browser, hub, 'the smartboard', errors, server);
        ok(await bothLive(A, B), 'live');
        // ---- Board in Chrome's Turn off, on one. Nothing is left in Chrome but the mark. Turn on, and they're live again.
        const off = A.p.evaluate(() => window.__board21.chan.turnOff()); await A.p.locator('#modal.open .modal-actions .btn', { hasText: 'Turn off' }).click(); await off;
        ok(await ended(A, B) && await until(async () => hub.keys().join() === 'b21.off', 8000), 'Turn off ends it on both, and no live file is left: ' + hub.keys().join());
        await sleep(3000);   // (a write that was on its way would come)
        ok(hub.keys().join() === 'b21.off' && !await A.p.evaluate(() => window.__board21.live.autoRun) && !await B.p.evaluate(() => window.__board21.live.autoRun), 'and none comes after: ' + hub.keys().join());
        ok((await rowOf(A)).show && !(await rowOf(A)).sw, 'Settings › Live sync is as with no folder: a code');
        await A.p.evaluate(() => window.__board21.chan.turnOn());
        ok(await bothLive(A, B, 30000), 'turned on, they go live again');
        // ---- IT pauses it: nothing is read or written, and live sync ends. The pause over, they're live again.
        const told = (await said(A, B)).length;
        await hub.setPolicy({ boardInChrome: false });
        ok(await ended(A, B), 'a pause by IT ends it on both');
        await sleep(1500);   // (what was asked before the pause has its answer)
        const log = hub.area.log.length, asks = [A.asks.length, B.asks.length]; await sleep(6000);   // (a look's time, twice)
        ok(hub.area.log.length === log && [A, B].every((d, i) => d.asks.slice(asks[i]).every(o => o === 'hello')), 'and while it lasts, nothing is read or written: ' + JSON.stringify([A, B].map((d, i) => d.asks.slice(asks[i]))));
        ok((await said(A, B)).length === told, 'and nothing is said on the board: ' + JSON.stringify((await said(A, B)).slice(-3)));
        await hub.setPolicy({ boardInChrome: true });
        ok(await bothLive(A, B, 30000), 'the pause over, they go live again');
        // ---- Erase everything on one. Its live file goes, and its board's copy stays.
        const idB = await devOf(B);
        await openSettings(B.p, ['advanced']); await B.p.click('#settings [data-act="erase"]'); await B.p.locator('#modal.open .modal-actions .btn', { hasText: /Erase/ }).first().click();
        ok(await until(async () => !(await records(hub)).some(r => r.of === idB && r.rec && r.rec.open), 15000) && await until(async () => !await isLive(A), 10000), 'Erase everything ends it, and its live file is gone or closed: ' + JSON.stringify((await records(hub)).map(r => [r.of === idB, r.rec && r.rec.open])));
        ok(hub.keys().includes('b21.b') && !!(await hub.text(await devOf(A))), 'the board stays in Chrome');
        // ---- A Drive folder on one. The folder finds its devices from now on.
        C = await took(browser, hub, 'Room 20 Chromebook', errors, server);
        ok(await bothLive(A, C, 30000), 'another Chromebook goes live with Room 12’s laptop');
        await linkFolder(A.p);
        ok(await until(async () => !await isLive(C), 10000) && await until(async () => !(await recordOf(hub, A)), 8000), 'a Drive folder on the laptop ends it, and its live file in Chrome is gone: ' + JSON.stringify(await recordOf(hub, A)));
        ok(await until(async () => { const r = await liveRecord(A.p); return !!r && r.open; }, 10000), 'it has one in the folder instead');
        await sleep(3000);   // (time for a code, or a live file, that shouldn't be)
        ok(!await isLive(A) && !(await recordOf(hub, A)) && server.held('Room 12 laptop') === 0, 'one place at a time: it knocks nobody in Chrome');
        noErrors(errors);
      } finally { for (const d of [A, B, C]) if (d) await d.close(); }
    }],

    ['Live sync through Chrome: three devices, another board, two pairs, and a device that closed or never answers', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync(), hub2 = chromeSync();
      const all = [];
      const add = async p => { const d = await p; all.push(d); return d; };
      try {
        const A = await add(book(browser, hub, 'Room 12 laptop', errors, server)); await addNote(A.p, 'Spelling words'); const X = await toChrome(A, hub);
        const B = await add(took(browser, hub, 'the smartboard', errors, server));
        ok(await bothLive(A, B), 'two are live');
        // ---- A third on the same board, and one with a board of its own.
        const C = await add(took(browser, hub, 'Room 20 Chromebook', errors, server));
        const D = await add(book(browser, hub, 'Room 30 Chromebook', errors, server, { late: true })); await addNote(D.p, 'Room 30 board');
        await D.arrive();   // (the Helper comes to a device with pages of its own)
        await until(async () => (await chanState(D.p)).state === 'offer');
        await sleep(6000);   // (longer than a crossed start waits, here)
        ok(await isLive(A) && await isLive(B) && !await isLive(C), 'a third leaves them be, and waits');
        ok((await chanState(D.p)).state === 'offer' && !(await recordOf(hub, D)) && !await isLive(D) && server.sockets('Room 30 Chromebook') === 0 && !(await rowOf(D)).sw, 'a device with a board of its own has no live file, and connects to nobody');
        // ---- Two pairs of one teacher at once.
        const E = await add(took(browser, hub, 'Room 40 Chromebook', errors, server));
        ok(await bothLive(C, E, 30000) && await isLive(A) && await isLive(B), 'a fourth goes live with the third: two pairs on one board');
        const count = async () => (await records(hub)).map(r => wrote(hub, r.key)).join();
        await sleep(5000);   // (a knock for a device that's live with another is let go, and that's written once)
        const n = await count(); await looks(all, 6);
        ok(await count() === n, `then no live file is written round after round (${n}, then ${await count()})`);
        ok(new Set((await records(hub)).map(r => r.key)).size === 4 && (await records(hub)).every(r => r.rec && r.rec.board === X), 'each of the four has one of its own');
        // ---- Another teacher's board, through the same matching service.
        const F = await add(book(browser, hub2, 'the other laptop', errors, server)); await addNote(F.p, 'Another class'); await toChrome(F, hub2);
        const G = await add(took(browser, hub2, 'the other smartboard', errors, server));
        ok(await bothLive(F, G, 30000), 'another teacher’s two devices go live with each other');
        ok([...await notesText(A.p), ...await notesText(C.p)].every(t => !/Another class/.test(t)) && !(await notesText(F.p)).includes('Spelling words'), 'and nothing crosses between the two boards');
        // ---- One of a pair ends it. Its partner, and nobody else, is free.
        await liveSwitch(E.p, false);
        ok(await until(async () => !await isLive(C) && !await isLive(E), 10000) && await isLive(A) && await isLive(B), 'one ends its pair, and the other pair goes on');
        noErrors(errors);
      } finally { for (const d of all) await d.close(); }
    }],

    ['Live sync through Chrome: a device that’s gone makes nobody wait, and its old live file goes', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync(), waits = { newcomer: 6000 };
      let A = null, B = null, C = null;
      try {
        A = await book(browser, hub, 'Room 12 laptop', errors, server, { waits }); await addNote(A.p, 'Spelling words'); const X = await toChrome(A, hub);
        B = await took(browser, hub, 'the smartboard', errors, server, { waits });
        ok(await bothLive(A, B), 'live');
        // The smartboard loses power: its live file still says open, and nobody answers there.
        const was = await recordOf(hub, B), text = await hub.text(was.key), head = hub.item('b21.h.' + was.key), chunk = hub.item('b21.c.' + was.key + '.0');
        await B.close(); B = null;
        await hub.area.set({ ['b21.h.' + was.key]: head, ['b21.c.' + was.key + '.0']: chunk });
        await until(async () => !await isLive(A), 15000);
        ok(JSON.parse(text).open === true && (await records(hub)).find(r => r.of === was.of).rec.open === true, 'the smartboard is gone, and its live file says open');
        const kA = (await recordOf(hub, A)).key, w0 = wrote(hub, kA);
        await sleep(14000);   // (twice as long as a knock is kept, here)
        const w1 = wrote(hub, kA); await sleep(6000);   // (as long as one more would take)
        ok(w1 - w0 <= 2 && wrote(hub, kA) === w1 && server.held('Room 12 laptop') === 0, `the laptop knocks, lets go of its code, and doesn’t knock on and on (${w0}, ${w1}, ${wrote(hub, kA)}; ${server.held('Room 12 laptop')} held)`);
        // Another device opens beside it, while the laptop, reloaded, knocks the one that's gone.
        await reload(A); await until(async () => ((await recordOf(hub, A)) || { rec: {} }).rec.knock, 6000);
        C = await took(browser, hub, 'Room 20 Chromebook', errors, server, { waits });
        ok(await bothLive(A, C, 15000), 'another device goes live with the laptop all the same');
        // Two months on, the old live file goes. A device's board stays, and so does a live file still in use.
        await hub.area.set({ ['b21.h.' + was.key]: Object.assign({}, head, { t: Date.now() - 61 * 864e5 }) });
        const other = 'l' + '0'.repeat(11), stray = Object.assign({}, head, { n: 'notes.txt', t: 1 }); await hub.area.set({ ['b21.h.' + other]: stray });
        await A.p.evaluate(async () => { const L = window.__board21.link; L.dailyAt = 0; await L.check(true, true); });
        ok(await until(async () => !(await records(hub)).some(r => r.of === was.of), 8000) && !!(await recordOf(hub, A)) && !!(await recordOf(hub, C)) && !!(await hub.text(was.of)) && !!hub.item('b21.h.' + other), 'a live file 60 days old goes, and nothing else does: ' + JSON.stringify((await records(hub)).map(r => r.of === was.of)));
        ok(X === (await chanState(A.p)).board, 'the board is the same');
        noErrors(errors);
      } finally { for (const d of [A, B, C]) if (d) await d.close(); }
    }],

    ['Live sync through Chrome: a live file is never taken for a device’s, a full or busy Chrome says nothing, and the board’s own saves come first', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync();
      let A = null, B = null;
      try {
        A = await book(browser, hub, 'Room 12 laptop', errors, server, { limits: { min: 6, hour: 240 }, waits: { twoChrome: 60000 } }); const ik = await addNote(A.p, 'Spelling words'); const X = await toChrome(A, hub);
        await until(async () => !!(await recordOf(hub, A)));
        // ---- What every release looks at (Chan.heads: the board's id, and a device file's name), and what room may drop.
        const old = r => ({ b: r.b === X, name: /^21Board \((.{0,60})\) \[([0-9a-z]{4,8})\]( \(\d+\))?\.21board$/i.test(hub.item('b21.h.' + r.key).n) }), r0 = await recordOf(hub, A);
        ok(r0 && !old(r0).b && !old(r0).name, 'neither its board nor its name is a device file’s, so 2026.12.30-1 and -2 leave it alone too');
        const seen = await A.p.evaluate(async () => { const W = window.__board21, C = W.chan; await C.look(); const n = { heads: C.heads().map(h => h.n), others: C.others().length, files: Array.from(W.link.files.keys()), status: C.status() }; const asks = []; const ask = C.ask; C.ask = function (op, x) { asks.push([op, x]); return ask.call(this, op, x); }; n.room = await C.room({}, Object.assign(new Error('full'), { name: 'QuotaExceededError', need: 400 })); C.ask = ask; n.dropped = asks.filter(a => a[0] === 'drop').length; return n; });
        ok(seen.heads.length === 1 && seen.others === 0 && seen.files.length === 1 && seen.heads.concat(seen.files).every(n => /\.21board$/.test(n)) && !seen.room && seen.dropped === 0, 'the board counts one device, itself, and drops no live file to make room: ' + JSON.stringify(seen));
        ok(/No other device/.test(seen.status) || !/Latest change/i.test(seen.status), 'Settings › Board in Chrome names no other device: ' + JSON.stringify(seen.status));
        // ---- Room for the board: however often a live file is due, two a minute are written, and an edit goes at once.
        const w0 = wrote(hub, r0.key);
        await A.p.evaluate(async () => { const L = window.__board21.live; for (let i = 0; i < 8; i++) { L.writeLive(); await new Promise(r => setTimeout(r, 450)); } });
        ok(wrote(hub, r0.key) - w0 <= 1, `two live files a minute at most (${wrote(hub, r0.key) - w0} more)`);
        await A.p.evaluate(k => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${k}`, 'data', { text: 'Saved at once' }); }, ik);
        ok(await until(async () => /Saved at once/.test(await hub.text(r0.of) || ''), 8000) && !await A.p.evaluate(() => window.__board21.link.unsent), 'and the board’s own save goes at once');
        // ---- Chrome full. The board's file is there, and no live file fits. Nothing is said, and it goes once there's room.
        const said0 = (await said(A)).length, quota = hub.area.limits.QUOTA_BYTES;
        await hub.area.remove(['b21.h.' + r0.key, 'b21.c.' + r0.key + '.0']); hub.area.limits.QUOTA_BYTES = hub.area.bytes() + 60;
        B = await book(browser, hub, 'the smartboard', errors, server, { welcome: true, waits: { again: 2500 } }); await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Saved at once'), 20000); await sleep(4000);   // (its board doesn't fit either, and Settings says so)
        ok(!(await recordOf(hub, B)) && !await isLive(B) && (await said(A)).length === said0 && !(await said(B)).some(t => /live/i.test(t)), 'with Chrome full there’s no live file, and nothing is said of it: ' + JSON.stringify([(await said(A)).slice(said0), await said(B)]));
        hub.area.limits.QUOTA_BYTES = quota;
        await A.p.evaluate(() => { const L = window.__board21.live; L.wTimes = []; L.writeLive(); }); await B.p.evaluate(() => window.__board21.link.retryNow());
        ok(await bothLive(A, B, 30000), 'once there’s room, they go live');
        // ---- The Helper busy: its answer to each live file. Tried again later, with nothing said.
        await liveSwitch(B.p, false); await until(async () => !(await recordOf(hub, B)), 5000);
        const run = B.store.run; let busy = 0; B.store.run = (op, m) => (op === 'put' && LIVE_KEY.test((m || {}).dev || '') ? (busy++, Promise.resolve({ busy: true })) : run(op, m));
        const n0 = (await said(B)).length; await liveSwitch(B.p, true);
        ok(await until(async () => busy > 0, 8000) && !await isLive(B) && (await said(B)).length === n0, `busy: nothing is said (${busy} tries)`);
        B.store.run = run;
        ok(await bothLive(A, B, 30000), 'and a later try goes through');
        noErrors(errors);
      } finally { if (A) await A.close(); if (B) await B.close(); }
    }],

    ['Live sync through Chrome: a device alone writes its live file once, and nothing more for an hour', async browser => {
      const errors = [], server = matchServer({ mode: 'new' }), hub = chromeSync();
      let A = null;
      try {
        A = await book(browser, hub, 'Room 12 laptop', errors, server, { waits: { lookChrome: 700 } }); await addNote(A.p, 'Spelling words'); await toChrome(A, hub);
        await until(async () => !!(await recordOf(hub, A)));
        await sleep(3000);   // (its board's last save, and its answer)
        const n = hub.area.log.filter(x => x[0] === 'set').length, r = await recordOf(hub, A); await countRounds(A.p);
        for (let i = 0; i < 6; i++) { await tick(A, 10 * 60e3); await looks([A], 2); }
        ok(r && wrote(hub, r.key) === 1 && server.sockets('Room 12 laptop') === 0 && server.held() === 0, `one live file, no socket, no code (${r && wrote(hub, r.key)}, ${server.sockets('Room 12 laptop')})`);
        ok(hub.area.log.filter(x => x[0] === 'set').length === n, `and nothing is written to Chrome for an hour on the clock (${n}, ${hub.area.log.filter(x => x[0] === 'set').length})`);
        ok(await roundsRun(A.p) === 0 && !await isLive(A), `nor does a round run for it (${await roundsRun(A.p)})`);
        noErrors(errors);
      } finally { if (A) await A.close(); }
    }],

    ['Live sync through Chrome, in the real Helper: its live file is kept, the status page lists it, and it says closed as the tab closes', async browser => {
      const why = await helperMissing(); if (why) return skip(why);
      const server = http.createServer((req, rs) => {
        const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, p.replace(/^\/app/, '').replace(/\/$/, '/index.html'));
        if (!/^\/app\//.test(p) || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404); rs.end(); return; }
        rs.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); rs.end(fs.readFileSync(f));
      });
      await new Promise(r => server.listen(0, '127.0.0.1', r));
      const B = `http://board.test:${server.address().port}`, P = await helperProfile(helperTestBuild(B, '/app/'), { args: ['--unsafely-treat-insecure-origin-as-secure=' + B] });   // (WebRTC's keys need a secure address, as 21Board's is)
      try {
        const sw = await P.sw(), items = () => sw.evaluate(() => chrome.storage.sync.get(null)), id = await sw.evaluate(() => chrome.runtime.id);
        // The live file, read as the Helper reads it.
        const file = () => sw.evaluate(async () => { const F = self.B21F, all = await chrome.storage.sync.get(null), k = Object.keys(all).find(k => /^b21\.h\./.test(k) && /^21Board live /.test(all[k].n)); if (!k) return null; const dev = k.slice(6); let s = ''; for (let i = 0; i < all[k].c; i++) s += all[F.key.chunk(dev, i)] || ''; const b = F.unb64(s); return { n: all[k].n, dev, whole: await F.hash(b) === all[k].k, rec: JSON.parse(await F.gunzip(b)) }; });
        await P.ctx.addInitScript(CLOCK); await P.ctx.routeWebSocket(/21cast\.ccsd21\.org/, ws => matchServer({}).accept(ws, 'Room 12 laptop'));
        const open = async () => { const p = await P.ctx.newPage(); await p.goto(B + '/app/'); await boardUp(p, { fonts: false }); await syncWaits(p); await chanWaits(p); await autoWaits(p); return p; };
        let p = await open(); await nameDevice(p, 'Room 12 laptop'); await addNote(p, 'Spelling words');
        await p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        ok(await until(async () => { const f = await file(); return !!f && f.rec.open; }, 20000), 'the board opens, and its live file is in Chrome Sync, open');
        const st = await P.ctx.newPage(); await st.goto(`chrome-extension://${id}/chrome/status.html`);
        const text = () => st.evaluate(() => document.body.innerText);
        await until(async () => /21Board live \[/.test(await text()), 8000);
        const rows = (await text()).split('\n').filter(l => /\.(21board|json)\t/.test(l));
        ok(rows.length === 2 && rows.some(l => /^21Board \(Room 12 laptop\).*This board$/.test(l)) && rows.some(l => /^21Board live \[[0-9a-z]{12}\]\.json\t.*Another board$/.test(l)), 'the status page lists the device’s board, and the live file by its name: ' + JSON.stringify(rows));
        // Closed, a few times over: each time the live file says so. Opened again, it's open.
        const shut = [];
        for (let i = 0; i < 4; i++) {
          await sw.evaluate(() => chrome.storage.local.remove('budget'));   // (six saves a minute, the Helper's most. These are quicker than a teacher)
          if (i) { p = await open(); await until(async () => { const f = await file(); return !!f && f.rec.open; }, 15000); }
          if (i % 2) await p.close({ runBeforeUnload: true }); else await p.close();
          shut.push(await until(async () => { const f = await file(); return !!f && f.whole && f.rec.open === false && !f.rec.knock; }, 5000));
        }
        ok(shut.every(Boolean), 'and says closed each time the tab closes: ' + JSON.stringify([shut, (await file()).rec]));
        ok(Object.keys(await items()).filter(k => /^b21\.h\./.test(k)).length === 2, 'with one live file, not one a time');
        ok(P.outside.length === 0, 'nothing left the tests’ sites: ' + P.outside.slice(0, 3).join(' '));
      } finally { await P.close(); server.close(); }
    }]
  ];
};
