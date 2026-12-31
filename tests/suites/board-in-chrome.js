// Board in Chrome (board.js, section 13e): the board kept in Chrome Sync through the 21Board Helper, so it opens on any
// school Chrome device the teacher signs in to. These run the Helper's real bridge.js and store.js against a stand-in
// Chrome Sync (tests/lib.js, chromeSync and helperDevice).
'use strict';
module.exports = T => {
  const { ok, BASE, boardUp, openSettings, settingsStill, addNote, typeNote, notesText, HELPER_V, chromeSync, helperDevice, chanWaits, chanState, eventually, syncWaits, nameDevice, linkFolder, syncNow, readFolder, deliver, addWin, frameNamed, exchange, picOpen, picFile, drawPic, CLOCK, setClock,
    matchServer, liveDev, liveWaits, pairLive, liveSwitch } = T;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const CROS = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36';
  const about = async p => { await openSettings(p, ['about']); const t = await p.locator('#settings .about').innerText(); await p.keyboard.press('Escape'); await sleep(300); return t; };
  const chanText = async p => { await openSettings(p); return p.locator('#settings [data-sec="chan"]').innerText({ timeout: 2000 }).catch(() => ''); };
  const closeSettings = async p => { await p.keyboard.press('Escape'); await sleep(300); };
  const toasts = p => p.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map(t => t.innerText).join(' | '));
  const uids = p => p.evaluate(() => window.__board21.pages.ids().map(b => (window.__board21.pages.info.get(b) || {}).uid).filter(Boolean).sort());
  // A board on a device, up and ready, with Board Sync's and Board in Chrome's waits shortened.
  async function up(d, { welcome = false } = {}) {
    await d.p.goto(BASE);
    await boardUp(d.p, { fonts: false, welcome });
    await syncWaits(d.p);
    await chanWaits(d.p);
  }
  const until = (fn, ms = 15000) => eventually(fn, ms);
  // Erase everything's question, cancelled.
  const eraseText = async p => { await openSettings(p, ['advanced']); await p.click('#settings [data-act="erase"]'); await p.waitForSelector('#modal.open'); const t = await p.locator('#modal').innerText(); await p.keyboard.press('Escape'); await sleep(300); await closeSettings(p); return t; };
  // The board on p goes to Chrome (it seeds) and is applied there. Returns its id.
  const toChrome = async (p, hub) => {
    await p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
    await until(async () => (await chanState(p)).state === 'live' && hub.heads().length > 0, 20000);
    const X = (await chanState(p)).board;
    await until(async () => (await p.evaluate(() => (window.__board21.link.sync || {}).folder)) === X, 20000);
    return X;
  };
  // A window's content, and settings, saved as its widget would.
  const setWin = (p, ik, data, conf) => p.evaluate(async ([ik, d, c]) => { const B = window.__board21, w = B.state.wins.get(ik), b = B.state.boardId; for (const [k, map, v, n] of [['data', B.state.data, d, 'data'], ['conf', B.state.conf, c, 'config']]) if (v) { map.set(ik, v); await B.writer.put(`${k}:${b}:${ik}`, k, v); w.post(n, { [n]: v, reason: 'remote' }); } }, [ik, data, conf || null]);
  // Settings › Board in Chrome › Turn off, answered.
  const turnOff = async p => {
    const done = p.evaluate(() => window.__board21.chan.turnOff());
    await p.locator('#modal.open .modal-actions .btn', { hasText: 'Turn off' }).click();
    await done;
  };
  // The board id in each device file in Chrome, and b21.b's.
  const chromeIds = async hub => {
    const out = [];
    for (const k of hub.heads()) { const t = await hub.text(k.slice(6)); if (t) out.push(JSON.parse(t).sync.folder); }
    return { b: (hub.item('b21.b') || {}).id || null, files: out };
  };
  // ---- For the suites with Live sync, at the end (labs).
  // A Chromebook with the Helper, its socket to 21Cast's matching service answered by the stand-in.
  const cbook = async (browser, hub, server, errors, label, opts = {}) => {
    const d = await helperDevice(browser, hub, Object.assign({ ua: CROS }, opts));
    await d.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label));
    d.p.on('pageerror', e => errors.push(label + ': ' + e.message));
    return d;
  };
  // Where a device's rounds go, its board, Live sync, and Board in Chrome.
  const info = p => p.evaluate(() => {
    const W = window.__board21, L = W.link, V = W.live, d = L.door(), s = L.sync || {};
    return { door: d && d === L.dir ? 'drive' : d === W.channelDir ? 'chrome' : d && d === V.door() ? 'live' : d ? '?' : null, live: V.state,
      mode: s.mode || null, want: s.want || null, folder: s.folder || null, chan: W.chan.rec().state };
  });

  return [
    ['Board in Chrome: with no Helper or in a kiosk, nothing changes. With it, About names it', async browser => {
      const hub = chromeSync();
      // No Helper: a board used for a while writes nothing of Board in Chrome's, shows none of it, and only says hello.
      const none = await helperDevice(browser, hub, { helper: false });
      try {
        await none.c.addInitScript(() => { window.__b21x = []; addEventListener('message', e => { if (e.data && e.data.b21x) window.__b21x.push(e.data); }); });
        await up(none);
        const ik = await addNote(none.p, 'Spelling words');
        await typeNote(none.p, ik, 'Spelling words and math');   // (a teacher types for a moment)
        await none.p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); return window.__board21.pages.create({ end: true, name: 'Math' }); });
        await none.p.reload(); await boardUp(none.p, { fonts: false });
        await sleep(4000);   // (past the time a Helper has to answer, 3 s here)
        const said = await none.p.evaluate(() => window.__b21x.map(m => m.op || m)), link = await none.p.evaluate(async () => (await window.__board21.store.getAll()).map(r => r.key).filter(k => /^link:chan/.test(k)));
        ok(said.length > 0 && said.every(o => o === 'hello'), 'no Helper: the board posts hello, and nothing else: ' + JSON.stringify(said));
        ok(!link.length, 'no Helper: no link:chan is written: ' + JSON.stringify(link));
        const a = await about(none.p);
        ok(/Your work is stored only on this device\./.test(a) && !/Helper|Chrome/.test(a), 'no Helper: About is as without it: ' + JSON.stringify(a));
        await openSettings(none.p);
        ok(!await none.p.locator('#settings [data-sec="chan"]').count(), 'no Helper: no Board in Chrome in Settings');
        await closeSettings(none.p);
      } finally { await none.close(); }
      // Kiosk mode: not even hello.
      const kiosk = await helperDevice(browser, hub);
      try {
        await kiosk.p.goto(BASE + '?kiosk=yes');
        await boardUp(kiosk.p, { fonts: false });
        await sleep(1500);   // (longer than the board takes to say hello)
        ok(kiosk.asks.length === 0, 'a kiosk says no hello: ' + JSON.stringify(kiosk.asks));
        const k = await kiosk.p.evaluate(() => { window.__board21.chan.start(); return window.__board21.chan.shown(); });
        ok(k === false, 'and shows nothing of it');
      } finally { await kiosk.close(); }
      // With the Helper: About names it. A blank board writes nothing.
      const d = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(d);
        ok(await until(async () => d.asks.includes('hello')), 'with the Helper, the board says hello');
        const a = await about(d.p);
        ok(a.includes('21Board Helper ' + HELPER_V), 'About names the Helper and its version: ' + JSON.stringify(a));
        ok(hub.keys().length === 0, 'R3: a blank board writes nothing to Chrome: ' + JSON.stringify(hub.keys()));
      } finally { await d.close(); }
    }],

    ['Board in Chrome: the first device seeds, a new device takes at 0 taps, and edits go both ways', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      try {
        await A.c.addInitScript(CLOCK);
        await up(A);
        // The guard: nothing for a blank board; a board with a note seeds once the guard passes.
        await sleep(2000);   // (looks at Chrome, which could write)
        ok(hub.keys().length === 0, 'a blank board never seeds');
        await A.p.evaluate(() => window.__board21.chan.waits.fresh = 60000);
        const ikA = await addNote(A.p, 'Spelling words');
        await sleep(2500);   // (past the wait it had, 1.5 s, and a round)
        ok(!hub.keys().includes('b21.b'), 'within the guard, nothing is written: ' + JSON.stringify(hub.keys()));
        await setClock(A.p, 864e5);
        await A.p.evaluate(() => window.__board21.chan.look()); await sleep(1500);   // (a round after the look, which could write)
        ok(!hub.keys().includes('b21.b'), 'a clock put a day ahead doesn’t end the guard: ' + JSON.stringify(hub.keys()));
        await setClock(A.p, -864e5);
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 1000; window.__board21.chan.look(); });
        await until(async () => hub.keys().includes('b21.b') && hub.heads().length > 0);
        ok(hub.keys().includes('b21.b'), 'R4: past the guard, the first device seeds b21.b, also with its clock put a day back');
        await setClock(A.p, 0);
        const sA = await chanState(A.p);
        ok(sA.state === 'live' && sA.board && hub.item('b21.b').id === sA.board, 'R4: it is live, on its own board id: ' + JSON.stringify(sA));
        await until(async () => /Your board now opens on any school Chrome device\./.test(await toasts(A.p)));
        ok(/Your board now opens on any school Chrome device\./.test(await toasts(A.p)), 'the first-time message');
        // Device things never travel.
        const head = hub.heads()[0];
        const text = await hub.text(head.slice(6));
        ok(text && /"format":"21board"/.test(text.replace(/\s/g, '')), 'the Chrome text is a device file');
        ok(text && !/"(locked|welcome|lastBackupAt|activeBoard|devMode)"/.test(text), 'no device things in the Chrome text');
        // A brand-new device takes at 0 taps, with the welcome showing "Looking for your board…" first.
        hub.held = true;
        await up(B, { welcome: true });
        await until(async () => B.p.evaluate(() => /Looking for your board…/.test((document.getElementById('welcome') || {}).innerText || '')), 6000);
        ok(await B.p.evaluate(() => /Looking for your board…/.test((document.getElementById('welcome') || {}).innerText || '')), 'the welcome says "Looking for your board…"');
        hub.release();
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words'), 20000);
        ok((await notesText(B.p)).includes('Spelling words'), 'the new device has the board, 0 taps');
        // (the page B showed before goes at the round after the take, as with Board Sync)
        await until(async () => JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)));
        ok(JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)), 'the same page uids: ' + JSON.stringify([await uids(B.p), await uids(A.p)]));
        ok(await B.p.evaluate(() => window.__board21.state.settings.welcome) === 'seeded', 'welcome is seeded');
        ok(await B.p.evaluate(() => !document.body.classList.contains('welcoming')), 'the welcome has gone');
        await until(async () => /Your board is here\./.test(await toasts(B.p)));
        ok(/Your board is here\./.test(await toasts(B.p)), '"Your board is here."');
        ok((await chanState(B.p)).state === 'live', 'the new device is live');
        // Live: an edit on A shows on B, and back.
        await typeNote(A.p, ikA, 'Spelling words and math');   // (a teacher types for a moment)
        await until(async () => (await notesText(B.p)).includes('Spelling words and math'), 20000);
        ok((await notesText(B.p)).includes('Spelling words and math'), 'an edit on A shows on B');
        await addNote(B.p, 'From the panel');
        await until(async () => (await notesText(A.p)).includes('From the panel'), 20000);
        ok((await notesText(A.p)).includes('From the panel'), 'a note added on B shows on A');
        // scan's contract: a head whose name isn't a device file's is skipped.
        await hub.area.set({ 'b21.h.zzzzzzzzzzzz': Object.assign({}, hub.item(head), { n: 'notes.txt' }) });
        await sleep(1500);   // (a look, which could read it)
        ok(await A.p.evaluate(() => !Array.from(window.__board21.link.files.keys()).includes('notes.txt')), 'a head named outside LINK_FILE_RE is skipped');
        // Not a backup.
        ok(await A.p.evaluate(() => !window.__board21.state.settings.lastBackupAt), 'a Chrome write is not a backup');
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: the offer, Turn off and on, IT paused, Erase everything, and the promise line', async browser => {
      const hub = chromeSync();
      // (A Chromebook names itself after the location IT set for it)
      const A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), C = await helperDevice(browser, hub, { ua: CROS, late: true });
      try {
        await up(A);
        await addNote(A.p, 'From the laptop');
        await A.p.evaluate(() => window.__board21.chan.look());
        await until(async () => hub.keys().includes('b21.b') && hub.heads().length > 0);
        // About and Erase on a live device.
        const a = await about(A.p);
        ok(/Your work is stored only on your devices and in your school Google account\./.test(a), 'About on a live device has the promise line: ' + JSON.stringify(a));
        // A device with pages of its own: the offer.
        await C.p.goto(BASE);
        await boardUp(C.p, { fonts: false });
        await addNote(C.p, 'Mine here');
        await syncWaits(C.p); await chanWaits(C.p);
        await C.arrive();   // (the Helper arrives on a device that has pages of its own)
        await until(async () => C.asks.includes('list'));
        await until(async () => (await chanState(C.p)).state === 'offer');
        ok((await chanState(C.p)).state === 'offer', 'a device with its own pages gets the offer');
        ok((await notesText(C.p)).includes('Mine here') && !(await notesText(C.p)).includes('From the laptop'), 'nothing taken without a tap');
        await until(async () => /Your board from Room 112 is ready\./.test(await toasts(C.p)));
        ok(/Your board from Room 112 is ready\./.test(await toasts(C.p)), 'the message once');
        const t = await chanText(C.p);
        ok(/Your board from Room 112 is ready/.test(t), 'Settings keeps the offer: ' + JSON.stringify(t));
        await C.p.click('#settings [data-act="chan-show"]');
        await C.p.waitForSelector('#modal', { state: 'visible' });
        const dlg = await C.p.locator('#modal').innerText();
        ok(/Your board from Room 112 is ready/.test(dlg) && /This device has pages of its own\./.test(dlg), 'its dialog: ' + JSON.stringify(dlg));
        // (the label the round gives Board history, read as the round passes it, as board-sync-merge.js does)
        await C.p.evaluate(() => { const H = window.__board21.history, bm = H.beforeMerge.bind(H); window.__labels = []; H.beforeMerge = function (pages, label, hist) { window.__labels.push(label); return bm(pages, label, hist); }; });
        await C.p.click('#modal button:has-text("Use Room 112’s board")');
        await until(async () => (await notesText(C.p)).includes('From the laptop'), 20000);
        ok((await notesText(C.p)).includes('From the laptop'), 'Use: Room 112’s board is here');
        ok((await chanState(C.p)).state === 'live', 'and the device is live');
        await until(async () => (await C.p.evaluate(() => window.__labels)).length > 0, 10000);   // (the page shown then goes at the round after)
        const hist = JSON.stringify(await C.p.evaluate(() => window.__labels));
        ok(/switchFrom/.test(hist) && /Room 112/.test(hist), 'a Board history version first, named for the device: ' + hist);
        // Erase everything's dialog line.
        await openSettings(A.p, ['advanced']);
        await A.p.click('#settings [data-act="erase"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        ok(/The copy in Chrome stays\./.test(await A.p.locator('#modal').innerText()), 'Erase everything says "The copy in Chrome stays."');
        await A.p.keyboard.press('Escape'); await sleep(300); await closeSettings(A.p);
        // Turn off: b21.off and nothing else; the others stop and keep their boards.
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-off"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        const ask = (await A.p.locator('#modal').innerText()).replace(/\s+/g, ' ');
        ok(ask.startsWith('Turn off Board in Chrome? Board in Chrome turns off on all your Chrome devices. The copy in Chrome is deleted. Each device keeps its own board.'), 'the Turn off dialog: ' + JSON.stringify(ask));
        await A.p.click('#modal button:has-text("Turn off")');
        await until(async () => JSON.stringify(hub.keys()) === '["b21.off"]');
        ok(JSON.stringify(hub.keys()) === '["b21.off"]', 'Turn off leaves only b21.off: ' + JSON.stringify(hub.keys()));
        await until(async () => (await chanState(C.p)).state === 'off');
        ok((await chanState(C.p)).state === 'off' && (await notesText(C.p)).includes('From the laptop'), 'the other device stops and keeps its board');
        ok(/Board in Chrome is off on all your Chrome devices\./.test(await toasts(A.p)), '"Board in Chrome is off on all your Chrome devices."');
        await closeSettings(A.p);
        const off = await chanText(A.p);
        ok(/Off on all your Chrome devices/.test(off), 'Settings says off: ' + JSON.stringify(off));
        ok(/Your work is stored only on this device\./.test(await about(A.p)), 'off, About is as today');
        // Turn on: carry, no doubled pages.
        const pagesBefore = (await uids(A.p)).length;
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-on"]');
        await until(async () => hub.keys().includes('b21.b') && !hub.keys().includes('b21.off') && hub.heads().length > 0);
        ok(!hub.keys().includes('b21.off') && hub.keys().includes('b21.b'), 'Turn on seeds again');
        ok((await chanState(A.p)).state === 'live' && (await uids(A.p)).length === pagesBefore, 'carry, no doubled pages');
        await closeSettings(A.p);
        // IT paused: nothing read or written, and Settings says so.
        await hub.setPolicy({ boardInChrome: false });
        await sleep(800);
        const before = hub.keys().join();
        await addNote(A.p, 'While paused');
        await sleep(2500);   // (looks at Chrome, which could write)
        ok(hub.keys().join() === before, 'paused, nothing is written');
        const ps = await chanText(A.p);
        ok(/Your school turned this off/.test(ps) && /Boards stay on every device\./.test(ps), 'Settings says paused: ' + JSON.stringify(ps));
        await closeSettings(A.p);
        ok((await notesText(A.p)).includes('While paused'), 'the board stays');
        // Erase everything ran: the board in Chrome is offered in Settings, and never comes by itself.
        await hub.setPolicy({ boardInChrome: true });
        await until(async () => { await C.p.evaluate(() => window.__board21.chan.look()); return (await chanState(C.p)).state === 'live'; });
        await openSettings(C.p, ['advanced']);
        await C.p.click('#settings [data-act="erase"]');
        await C.p.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click();
        ok(await until(async () => { const s = await chanState(C.p); return s.state === 'erased' && !!s.board; }, 20000), 'R11: after Erase everything, the device knows of the board in Chrome');
        for (let i = 0; i < 3; i++) { await C.p.evaluate(() => window.__board21.chan.look()); await sleep(700); }
        ok(!await notesText(C.p) && hub.keys().includes('b21.b'), 'R11: nothing comes by itself, and Chrome keeps its copy: ' + JSON.stringify([await notesText(C.p), hub.keys()]));
        await closeSettings(C.p);
        ok(/Your board from Room 112 is ready/.test(await chanText(C.p)), 'R11: Settings offers it');
        await C.p.click('#settings [data-act="chan-show"]');
        ok(await until(async () => (await notesText(C.p)).includes('From the laptop'), 20000), 'R11: Show brings it back');
      } finally { await A.close(); await C.close(); }
    }],

    ['Board in Chrome: a file still arriving, two devices seed at once, everything gone with no off, and its own file kept', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      const heads = () => hub.heads();
      let D = null;
      try {
        // Two devices with boards of their own seed at once: one b21.b wins, the other stops, removes its items, and offers.
        await up(A); await up(B);
        await addNote(A.p, 'Seed from A');
        await addNote(B.p, 'Seed from B');
        await Promise.all([A, B].map(d => d.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); })));
        await until(async () => { const s = [await chanState(A.p), await chanState(B.p)]; return s.some(x => x.state === 'live') && s.some(x => x.state === 'offer'); }, 20000);
        const sA = await chanState(A.p), sB = await chanState(B.p);
        const win = sA.state === 'live' ? A : B, lose = win === A ? B : A, sw = win === A ? sA : sB, sl = win === A ? sB : sA;
        ok(sw.state === 'live' && sl.state === 'offer', 'one seed wins, the other offers: ' + JSON.stringify([sA, sB, hub.item('b21.b')]));
        ok(hub.item('b21.b').id === sw.board && sl.board === sw.board, 'one b21.b, and the other offers that board: ' + JSON.stringify([hub.item('b21.b'), sl.board]));
        const loseDev = await lose.p.evaluate(() => window.__board21.link.dev());
        await until(async () => !hub.keys().includes('b21.h.' + loseDev));
        ok(!hub.keys().includes('b21.h.' + loseDev), 'the other removed its items: ' + JSON.stringify(hub.keys()));
        ok((await notesText(lose.p)).includes(lose === A ? 'Seed from A' : 'Seed from B'), 'and kept its board');
        // (the offer waits for a tap, look after look)
        for (let i = 0; i < 3; i++) { await lose.p.evaluate(() => window.__board21.chan.look()); await sleep(1000); }   // (a round after each look)
        const held = await chanState(lose.p), mine = await notesText(lose.p);
        ok(held.state === 'offer' && !mine.includes(lose === A ? 'Seed from B' : 'Seed from A'), 'the offer still waits for a tap: ' + JSON.stringify([held.state, mine]));
        // Turned off, then turned on from the device that was only offered it: that device's own board goes up, as another one.
        await turnOff(win.p);
        await until(async () => { await lose.p.evaluate(() => window.__board21.chan.look()); return (await chanState(lose.p)).state === 'off'; });
        await lose.p.evaluate(() => window.__board21.chan.turnOn());
        await until(async () => { await win.p.evaluate(() => window.__board21.chan.look()); return heads().length === 1 && (await chanState(win.p)).state === 'offer'; }, 20000);
        await sleep(2000);   // (a round on each, which could mix them)
        const both = [await notesText(win.p), await notesText(lose.p)];
        ok((await chanState(win.p)).state === 'offer' && both.every(t => t.split('Seed from').length === 2), 'Turn on from a device that was only offered the board: its own goes up, and the other is offered it: ' + JSON.stringify([await chanState(win.p), both]));
        await A.close(); await B.close();
        D = await helperDevice(browser, hub, { ua: CROS });
        // A file still arriving (a chunk not here yet) is never merged, and is read again once it comes.
        const head = heads()[0], dev = head.slice(6), ck = 'b21.c.' + dev + '.0', chunk = hub.item(ck);
        ok(!!chunk, 'the winner\'s file is in Chrome: ' + JSON.stringify(hub.keys()));
        hub.held = true;
        await hub.area.remove([ck]);
        await up(D);
        await D.p.evaluate(() => window.__board21.chan.look());
        await sleep(3000);   // (a round, which could take what’s there)
        const early = await notesText(D.p);
        ok(!/Seed from/.test(early), 'a file with a chunk still to come isn\'t merged: ' + JSON.stringify(early));
        hub.release();
        await hub.area.set({ [ck]: chunk });
        await until(async () => /Seed from/.test(await notesText(D.p)), 20000);
        ok(/Seed from/.test(await notesText(D.p)), 'it is read again once the chunk comes');
        ok((await chanState(D.p)).state === 'live', 'and the device is live');
        // Everything vanished, with no b21.off: the device on the board writes it again, no take, nothing doubled.
        const board = hub.item('b21.b').id, pages = (await uids(D.p)).length, notes = await notesText(D.p);
        await hub.area.remove(hub.keys());
        await D.p.evaluate(() => window.__board21.chan.look());
        const dDev = await D.p.evaluate(() => window.__board21.link.dev());
        await until(async () => hub.keys().includes('b21.b') && hub.keys().includes('b21.h.' + dDev), 20000);
        ok(hub.keys().includes('b21.b') && hub.item('b21.b').id === board, 'b21.b again, the same board: ' + JSON.stringify(hub.keys()));
        ok(hub.keys().includes('b21.h.' + dDev), 'its file again');
        ok((await chanState(D.p)).state === 'live' && (await uids(D.p)).length === pages && (await notesText(D.p)) === notes, 'no take, nothing doubled');
        // Link never removes this device's own file from Chrome.
        const own = hub.item('b21.h.' + dDev).n;
        await D.p.evaluate(n => window.__board21.channelDir.removeEntry(n), own);
        ok(hub.keys().includes('b21.h.' + dDev), 'removeEntry leaves this device\'s file in Chrome');
      } finally { await A.close(); await B.close(); if (D) await D.close(); }
    }],

    // ---- What its reviews found: each check states the safe behavior.
    ['Board in Chrome: IT’s clear stays cleared, and Turn on puts every file back', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      const devOf = d => d.p.evaluate(() => window.__board21.link.dev());
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 500; window.__board21.chan.look(); });
        await until(async () => hub.keys().includes('b21.b') && hub.heads().length > 0, 20000);
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words') && (await chanState(B.p)).state === 'live', 20000);
        const a = await devOf(A), b = await devOf(B);
        await addNote(B.p, 'From B');
        await until(async () => hub.keys().includes('b21.h.' + b), 20000);
        // IT's clearBoardInChrome: everything goes, and no open board writes it back.
        await hub.setPolicy({ clearBoardInChrome: true });
        for (let i = 0; i < 6; i++) { await Promise.all([A, B].map(d => d.p.evaluate(() => window.__board21.chan.look()))); await sleep(1000); }   // (a round after each look, which could write)
        await addNote(A.p, 'After the clear');
        await sleep(3000);   // (a round after the note)
        ok(hub.keys().length === 0, 'while clearBoardInChrome is true, Chrome stays empty: ' + JSON.stringify(hub.keys()));
        const cs = await chanText(A.p);
        ok(/Your school turned this off/.test(cs), 'Settings says the school turned it off: ' + JSON.stringify(cs));
        await closeSettings(A.p);
        ok((await notesText(A.p)).includes('After the clear') && (await notesText(B.p)).includes('Spelling words'), 'each board stays');
        ok(/Your work is stored only on this device\./.test(await about(A.p)), 'cleared, About claims no copy in Chrome');
        // The switch off again: the board comes back.
        await hub.setPolicy({ clearBoardInChrome: false });
        await until(async () => { await Promise.all([A, B].map(d => d.p.evaluate(() => window.__board21.chan.look()))); return hub.keys().includes('b21.h.' + a) && hub.keys().includes('b21.h.' + b); }, 30000);
        ok(hub.keys().includes('b21.b'), 'the switch off: the board is back in Chrome: ' + JSON.stringify(hub.keys()));
        // Turn off on A, then Turn on from B: both files are back with no edit.
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-off"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        await A.p.click('#modal button:has-text("Turn off")');
        await until(async () => JSON.stringify(hub.keys()) === '["b21.off"]');
        await closeSettings(A.p);
        await until(async () => (await chanState(B.p)).state === 'off');
        await chanText(B.p);
        await B.p.click('#settings [data-act="chan-on"]');
        await until(async () => hub.keys().includes('b21.h.' + b), 10000);
        ok(hub.keys().includes('b21.h.' + b), 'Turn on writes this device’s file at once: ' + JSON.stringify(hub.keys()));
        await closeSettings(B.p);
        await until(async () => { await A.p.evaluate(() => window.__board21.chan.look()); return hub.keys().includes('b21.h.' + a); }, 15000);
        ok(hub.keys().includes('b21.h.' + a), 'the other device’s file is back too, with no edit: ' + JSON.stringify(hub.keys()));
        const st = await chanText(A.p);
        ok(!/Not saved to Chrome yet/.test(st) && /Saved from this device/.test(st), 'the other device says it is saved: ' + JSON.stringify(st));
        await closeSettings(A.p);
        // IT pauses it: the copy stays in Chrome, and About and Erase say so.
        await hub.setPolicy({ boardInChrome: false });
        await until(async () => A.p.evaluate(() => window.__board21.chan.paused()));
        ok(/Your work is stored only on your devices and in your school Google account\./.test(await about(A.p)), 'paused, About still names the copy in Chrome');
        await openSettings(A.p, ['advanced']);
        await A.p.click('#settings [data-act="erase"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        ok(/The copy in Chrome stays\./.test(await A.p.locator('#modal').innerText()), 'paused, Erase everything says the copy in Chrome stays');
        await A.p.keyboard.press('Escape'); await sleep(300); await closeSettings(A.p);
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: Add these pages keeps this device’s pages after its board was replaced', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS }), D = await helperDevice(browser, hub, { ua: CROS, late: true });
      try {
        await up(A);
        await addNote(A.p, 'Mine on A');
        await A.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await until(async () => (await chanState(A.p)).state === 'live' && hub.heads().length > 0, 20000);
        const X = (await chanState(A.p)).board;
        await until(async () => (await A.p.evaluate(() => (window.__board21.link.sync || {}).folder)) === X, 20000);
        // A doesn't look for a while. Chrome empties, and B, with pages of its own, seeds a board of its own.
        await A.p.evaluate(() => { const C = window.__board21.chan; C.__ln = C.lookNow; C.lookNow = async () => {}; });
        await hub.area.remove(hub.keys());
        await up(B);
        await addNote(B.p, 'From B');
        await B.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await until(async () => (await chanState(B.p)).state === 'live' && hub.item('b21.b') && hub.item('b21.b').id !== X, 20000);
        await A.p.evaluate(() => { const C = window.__board21.chan; C.lookNow = C.__ln; C.look(); });
        await until(async () => { await A.p.evaluate(() => window.__board21.chan.look()); return (await chanState(A.p)).state === 'offer'; }, 20000);
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-show"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        await sleep(400);   // (a message goes in 260 ms)
        ok(!/Your board from .* is ready/.test(await toasts(A.p)), 'the offer’s message goes when its dialog opens: ' + JSON.stringify(await toasts(A.p)));
        await A.p.click('#modal button:has-text("Add these pages")');
        await until(async () => (await notesText(A.p)).includes('From B'), 20000);
        await sleep(4000);   // (the rounds after the join, which could take a page away)
        const text = await notesText(A.p);
        ok(text.includes('From B') && text.includes('Mine on A'), 'Add these pages: the board from B, and A’s own pages: ' + JSON.stringify(text));
        await until(async () => (await notesText(B.p)).includes('Mine on A'), 20000);
        ok((await notesText(B.p)).includes('Mine on A'), 'and A’s pages reach B');
        // Tapped in a second tab, while the first one looks at Chrome too: the choice waits for the round that decides,
        // in whichever tab it runs.
        await D.p.goto(BASE); await boardUp(D.p, { fonts: false }); await addNote(D.p, 'Mine on D');
        await syncWaits(D.p); await chanWaits(D.p); await D.arrive();
        ok(await until(async () => (await chanState(D.p)).state === 'offer'), 'a third device, with pages of its own, gets the offer');
        const tab2 = await D.c.newPage();
        await tab2.goto(BASE); await boardUp(tab2, { fonts: false }); await syncWaits(tab2); await chanWaits(tab2); await D.arrive();
        const mine = await uids(D.p);
        await Promise.all([tab2.evaluate(() => window.__board21.chan.use('join')), D.p.evaluate(async () => { for (let i = 0; i < 10; i++) { await window.__board21.chan.look(); await new Promise(r => setTimeout(r, 200)); } })]);
        ok(await until(async () => (await notesText(D.p)).includes('From B'), 20000), 'its first tab shows the board from Chrome too');
        await sleep(2000);   // (a round after the one that decides could still take a page away)
        const now = await uids(D.p);
        ok(mine.every(u => now.includes(u)) && (await notesText(D.p)).includes('Mine on D'), 'and keeps its own pages: ' + JSON.stringify(await notesText(D.p)));
        // Turned off in one tab, the other tab stops too.
        await turnOff(D.p);
        ok(await until(() => tab2.evaluate(() => { const L = window.__board21.link; return !L.alt && !L.problem(); })), 'Turn off in one tab closes Chrome’s door in the other');
      } finally { await A.close(); await B.close(); await D.close(); }
    }],

    ['Board in Chrome: a device’s own name, and the words for a board shared through Chrome', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), B = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 500; window.__board21.chan.look(); });
        await until(async () => hub.heads().length > 0, 20000);
        const a = await A.p.evaluate(() => window.__board21.link.dev());
        ok(/^21Board \(Room 112\) /.test((hub.item('b21.h.' + a) || {}).n || ''), 'a Chromebook with a location IT set names itself after it: ' + JSON.stringify(hub.item('b21.h.' + a)));
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words') && (await chanState(B.p)).state === 'live', 20000);
        const b = await B.p.evaluate(() => window.__board21.link.dev());
        await addNote(B.p, 'From B');
        await until(async () => hub.keys().includes('b21.h.' + b), 20000);
        const nb = (hub.item('b21.h.' + b) || {}).n || '';
        ok(/^21Board \(Chromebook\) /.test(nb) && !/laptop/.test(nb), 'one with no location is a Chromebook, never the laptop: ' + JSON.stringify(nb));
        // (a device's name before its file is read is its file's: "the" comes back for the four 21Board gives. '' is another device)
        const say = (d, label) => d.p.evaluate(label => window.__board21.chan.nameOf({ dev: 'zzzzzzzzzzzz', n: `21Board (${label}) [zzzz].21board` }), label);
        ok(await say(B, 'Chromebook') === '' && await say(A, 'Chromebook') === 'the Chromebook', 'a device with this device’s own name is another device, and elsewhere it is the Chromebook');
        ok(JSON.stringify([await say(A, 'laptop'), await say(A, 'laptop 2'), await say(A, 'Кабинет 5')]) === '["the laptop","laptop 2","Кабинет 5"]', 'a name a teacher typed stays as it was typed');
        // Delete page on a device that shares its board through Chrome only.
        await B.p.evaluate(() => window.__board21.pages.create({ end: true, name: 'Math' })); await sleep(700);
        await B.p.evaluate(() => { window.__board21.pages.remove(); });
        await B.p.locator('#modal.open').waitFor();
        const del = (await B.p.locator('#modal.open p').innerText()).replace(/\s+/g, ' ');
        ok(/deleted here and on your other devices\./.test(del), 'Delete page says it goes on the other devices too: ' + JSON.stringify(del));
        await B.p.locator('#modal.open .btn', { hasText: 'Cancel' }).click();
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: too big for Chrome, and a Helper that stops answering, in Chrome’s words', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), Z = await helperDevice(browser, chromeSync(), { ua: CROS });
      const errs = [];
      A.p.on('pageerror', e => errs.push(String(e && e.message || e)));
      const corner = () => A.p.evaluate(() => Array.from(document.querySelectorAll('.folder-note')).filter(b => !b.hidden && b.offsetParent).map(b => b.innerText).join(' | '));
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 0; window.__board21.chan.look(); });
        await until(async () => (await chanState(A.p)).state === 'live' && hub.heads().length > 0, 20000);
        await sleep(1500);   // (the round after the first write)
        // A round that doesn't finish, for an error in 21Board: never "Saved". Once: Settings alone says so. Twice in a row:
        // the note and one message too. All of it goes by itself once a round works.
        await A.p.evaluate(() => { const W = window.__board21, was = W.merge.join; W.link.waits.retry = 0; window.__works = () => { W.merge.join = was; }; W.merge.join = () => { throw new Error('(a test’s)'); }; });
        const round = () => A.p.evaluate(() => window.__board21.link.round('full')), oops = /Not synced with Chrome\. 21Board keeps trying\./;
        await round();
        const once = [await chanText(A.p), await corner(), await toasts(A.p)];
        ok(oops.test(once[0]) && !/Saved from/.test(once[0]) && !once[1] && !oops.test(once[2]), 'a round that doesn’t finish: Settings says so, with no note and no message yet: ' + JSON.stringify(once));
        await closeSettings(A.p); await round(); await round();
        ok(/Not synced/.test(await corner()) && (await toasts(A.p)).split(oops).length === 2, 'rounds that keep failing: the note, and one message: ' + JSON.stringify([await corner(), await toasts(A.p)]));
        await A.p.evaluate(() => window.__works());
        ok(await until(async () => { await A.p.evaluate(() => window.__board21.link.check(true)); return !(await corner()) && !oops.test(await toasts(A.p)); }, 15000), 'once a round works, the note and the message go by themselves: ' + JSON.stringify([await corner(), await toasts(A.p)]));
        const well = await chanText(A.p);
        ok(/Saved from/.test(well), 'and Settings says it’s saved again: ' + JSON.stringify(well));
        await closeSettings(A.p);
        // A note whose words barely compress: the board passes Chrome's 20 KB.
        const words = []; let x = 12345;
        for (let i = 0; i < 9000; i++) { x = (x * 1103515245 + 12345) % 2147483648; words.push(x.toString(36)); }
        await addNote(A.p, words.join(' '));
        await until(async () => /too big for Chrome/.test(await toasts(A.p)), 15000);
        const t = await toasts(A.p);
        ok(/too big for Chrome/.test(t) && !/folder/i.test(t), 'the message is Chrome’s, not the folder’s: ' + JSON.stringify(t));
        const st = await chanText(A.p);
        ok(/too big for Chrome/.test(st) && !/Saved from/.test(st), 'Settings says too big, not saved: ' + JSON.stringify(st));
        await closeSettings(A.p);
        // Chrome has an old copy: About says so, and Erase everything doesn't count on it.
        const old = [await about(A.p), await eraseText(A.p)];
        ok(/your school Google account/.test(old[0]) && !/The copy in Chrome stays/.test(old[1]), 'an old copy in Chrome: About names it, and Erase everything doesn’t say it stays: ' + JSON.stringify(old));
        ok(/Not synced/.test(await corner()), 'the board shows Not synced: ' + JSON.stringify(await corner()));
        // The Helper stops answering: no page error, and Chrome's words once a minute has passed.
        A.store.run = () => new Promise(() => {});
        await A.p.evaluate(() => { window.__board21.chan.waits.ask = 800; });
        await until(async () => A.p.evaluate(() => !!(window.__board21.link.trouble && window.__board21.link.trouble.kind === 'missing')), 30000);
        await A.p.evaluate(() => { const t = window.__board21.link.trouble; t.since -= 61000; t.said = false; window.__board21.link.check(true); });
        await until(async () => /Chrome isn’t answering/.test(await toasts(A.p)), 20000);
        const q = await toasts(A.p);
        ok(/Chrome isn’t answering/.test(q) && !/folder/i.test(q), 'a quiet Helper is said in Chrome’s words: ' + JSON.stringify(q));
        ok(!errs.some(e => /Cannot read properties of null/.test(e)), 'no page error from a quiet Helper: ' + JSON.stringify(errs.slice(0, 3)));
        ok(/Not synced/.test(await corner()), 'the board shows Not synced: ' + JSON.stringify(await corner()));
        // Too big from the start: nothing claims a copy. Once it fits, the first message comes.
        await up(Z);
        const big = await addNote(Z.p, words.join(' '));
        await Z.p.evaluate(() => { window.__board21.chan.waits.fresh = 0; window.__board21.chan.look(); });
        await until(async () => /too big for Chrome/.test(await toasts(Z.p)), 20000);
        const none = [await toasts(Z.p), await about(Z.p), await eraseText(Z.p)];
        ok(!/now opens on any/.test(none[0]) && /stored only on this device\./.test(none[1]) && !/The copy in Chrome stays/.test(none[2]), 'too big from the start: no first message, and About and Erase everything claim no copy: ' + JSON.stringify(none));
        await typeNote(Z.p, big, 'Spelling words');   // (a teacher types for a moment)
        ok(await until(async () => /Your board now opens on any school Chrome device\./.test(await toasts(Z.p)), 20000), 'once it’s saved to Chrome, the first message comes: ' + JSON.stringify(await toasts(Z.p)));
      } finally { await A.close(); await Z.close(); }
    }],

    ['Board in Chrome and Board Sync on one device: the Drive folder comes first, its files stay as they are without the Helper, and Unlink goes back to Chrome', async browser => {
      // One device with the Helper, and one without, do the same on a folder of their own. What each writes there is the
      // same, once the times are left out and the ids each device makes up are numbered in the order they come.
      const hub = chromeSync(), D = await helperDevice(browser, hub, { drive: true }), N = await helperDevice(browser, hub, { drive: true, helper: false });
      const plain = text => { const seen = new Map(); return text.replace(/\b1[0-9]{12}\b|"\d{4}-\d\d-\d\dT[^"]*"/g, 'TIME').replace(/"[0-9a-f]{8}-[0-9a-f-]{27}"|"[0-9a-z]{8,16}"|\[[0-9a-z]{4,8}\]/g, x => { if (!seen.has(x)) seen.set(x, '#' + seen.size); return seen.get(x); }).replace(/"sum":"[0-9a-f]{32}"/g, '"sum":"#"'); };
      const files = async d => { const all = await readFolder(d.p), out = {}; for (const [n, t] of Object.entries(all)) if (!/^21Board live \[/.test(n)) out[plain(n)] = plain(t); return out; };   // (labs: not Live sync's own file, new at each start)
      try {
        const got = [];
        for (const d of [D, N]) {
          await up(d); await d.p.evaluate(() => { window.__board21.chan.waits.fresh = 600000; });   // (so it never puts a board in Chrome before the folder)
          const ik = await addNote(d.p, 'Field trip');
          await linkFolder(d.p, 'the laptop');
          await typeNote(d.p, ik, 'Field trip on Friday');   // (a teacher types for a moment)
          await d.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
          await syncNow(d.p); await sleep(1500);   // (a few of Board in Chrome's looks)
          await syncNow(d.p);
          got.push(await files(d));
        }
        const [a, b] = got, own = Object.keys(a).find(n => /^21Board \(laptop\)/.test(n));
        ok(own && /Field trip on Friday/.test(a[own]), 'the folder has the device’s file, with the change: ' + JSON.stringify(Object.keys(a)));
        ok(JSON.stringify(a) === JSON.stringify(b), 'with the Helper, the folder’s files are what they are without it: ' + (() => { for (const n of new Set(Object.keys(a).concat(Object.keys(b)))) if (a[n] !== b[n]) { const x = a[n] || '', y = b[n] || ''; let i = 0; while (i < x.length && x[i] === y[i]) i++; return JSON.stringify([n, x.slice(Math.max(0, i - 60), i + 60), y.slice(Math.max(0, i - 60), i + 60)]); } return 'the same'; })());
        ok(!hub.keys().length && !D.asks.some(o => ['put', 'board', 'mine', 'off', 'on'].includes(o)), 'and nothing goes to Chrome: ' + JSON.stringify([hub.keys(), Array.from(new Set(D.asks))]));
        ok(await N.p.evaluate(() => !('chanWant' in window.__board21.link.sync)), 'without the Helper, Board Sync’s record has nothing of Board in Chrome’s');
        const t = await chanText(D.p);
        ok(/Board Sync keeps this board/.test(t) && !/Turn off|Turn on|Show/.test(t), 'Settings says Board Sync keeps this board: ' + JSON.stringify(t));
        await closeSettings(D.p);
      } finally { await D.close(); await N.close(); }
      // A device whose board is in Chrome links a folder that already has another device's board. Its pages are added at the
      // end, as on a device that never synced.
      const L = await helperDevice(browser, chromeSync(), { ua: CROS, drive: true }), S = await helperDevice(browser, hub, { drive: true, helper: false });
      try {
        await up(S); await addNote(S.p, 'From the smartboard'); await linkFolder(S.p, 'the smartboard'); await syncNow(S.p);
        await up(L); await addNote(L.p, 'Laptop plan');
        await L.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await until(async () => (await chanState(L.p)).state === 'live' && await L.p.evaluate(() => !!(window.__board21.link.sync || {}).wroteAt), 20000);
        const mine = await uids(L.p);
        await deliver(S.p, L.p);
        await linkFolder(L.p); await syncNow(L.p); await syncNow(L.p);
        const now = await uids(L.p), t = await notesText(L.p);
        ok(mine.every(u => now.includes(u)) && t.includes('Laptop plan') && t.includes('From the smartboard'), 'Board Sync set up after Board in Chrome: the folder’s board, and this device’s pages: ' + JSON.stringify([now.length, t]));
      } finally { await L.close(); await S.close(); }
      // A device whose board is in Chrome links a Drive folder with a board of its own, then unlinks it. Its board stays.
      // It goes to Chrome again if no other device has one there. If one has, that board is only offered.
      for (const two of [false, true]) {
        const h = chromeSync(), E = await helperDevice(browser, h, { ua: CROS, drive: true }), F = two ? await helperDevice(browser, h, { ua: CROS }) : null, what = two ? 'two devices: ' : 'one device: ';
        try {
          await up(E); await addNote(E.p, 'Field trip');
          const X = await toChrome(E.p, h);
          if (F) { await up(F, { welcome: true }); ok(await until(async () => (await notesText(F.p)).includes('Field trip'), 20000), what + 'the second one takes the board from Chrome'); await until(async () => h.heads().length === 2, 20000); }
          await linkFolder(E.p);
          ok(await E.p.evaluate(() => { const L = window.__board21.link; return !!L.dir && L.door() === L.dir && !L.altDoor() && L.ready(); }), what + 'the folder comes first');
          await sleep(1500);   // (what was on its way to Chrome)
          const kept = () => JSON.stringify(h.keys().map(k => [k, h.item(k)])), before = kept();
          await addNote(E.p, 'Typed on Board Sync'); await syncNow(E.p); await sleep(2000);   // (a few looks at Chrome)
          ok(kept() === before, what + 'what’s in Chrome stays as it was');
          if (!two) { const t = await eraseText(E.p); ok(!/The copy in Chrome stays/.test(t), what + 'it’s an old one now, so Erase everything doesn’t count on it: ' + JSON.stringify(t)); }
          await E.p.evaluate(() => window.__board21.link.unlink());
          await E.p.reload(); await boardUp(E.p, { fonts: false }); await syncWaits(E.p); await chanWaits(E.p);
          const dev = await E.p.evaluate(() => window.__board21.link.dev());
          if (two) {
            ok(await until(async () => (await chanState(E.p)).state === 'offer' && (await chanState(E.p)).board === X, 20000), what + 'after Unlink, the board in Chrome is offered: ' + JSON.stringify(await chanState(E.p)));
            await addNote(F.p, 'From the other one'); await sleep(4000);   // (it goes to Chrome, and a round here could take it)
            ok(!(await notesText(E.p)).includes('From the other one'), what + 'and nothing of it comes without a tap');
          } else {
            await addNote(E.p, 'After unlink');
            ok(await until(async () => /After unlink/.test((await h.text(dev)) || ''), 20000), what + 'after Unlink, its board goes to Chrome again');
          }
          const t = await notesText(E.p), ids = await chromeIds(h);
          ok(t.includes('Typed on Board Sync') && ids.files.length === 1 && ids.files[0] === ids.b, what + 'its own notes stay, and Chrome has one board: ' + JSON.stringify([t, ids]));
        } finally { await E.close(); if (F) await F.close(); }
      }
    }],

    ['Board in Chrome: pictures stay on each device, and nothing waits for them', async browser => {
      const hub = chromeSync(), A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), B = await helperDevice(browser, hub, { ua: CROS });
      const photo = p => p.evaluate(() => (window.__board21.state.media.get('background') || {}).name || '');
      const kept = p => p.evaluate(async () => { const all = (await window.__board21.store.getAll()).filter(r => r.value); return [all.some(r => /^data:\d+:youtube-player/.test(r.key) && r.value.picture) && 'picture', all.some(r => /^media:\d+:background$/.test(r.key)) && 'photo']; });
      const addPhoto = async (d, name) => { await d.p.setInputFiles('#photo-input', { name, mimeType: 'image/jpeg', buffer: await drawPic(d.p, 900, 600, 'image/jpeg') }); await until(async () => !!await photo(d.p)); };
      const looks = async () => { for (let i = 0; i < 4; i++) { for (const d of [A, B]) await d.p.evaluate(() => window.__board21.chan.look()); await sleep(700); } };   // (a round after each look)
      const go = (p, name) => p.evaluate(async name => { const P = window.__board21.pages, b = P.ids().find(b => P.info.get(b).name === name); for (let i = 0; i < 20 && window.__board21.state.boardId !== b; i++) { await P.go(b); await new Promise(r => setTimeout(r, 200)); } }, name);
      try {
        // A small picture in a Player, an image of the teacher's own in a This or That (its content and its settings), and
        // a second page with a background photo.
        await up(A);
        await addNote(A.p, 'Spelling words');
        await addWin(A.p, 'youtube-player', { fonts: false });
        await picOpen(A.p, picFile('Class.jpg', await drawPic(A.p, 160, 120, 'image/jpeg'), 'image/jpeg'));
        const own = await addWin(A.p, 'this-or-that', { fonts: false }), src = 'data:image/png;base64,' + (await drawPic(A.p, 60, 40)).toString('base64');
        await A.p.evaluate(async ([ik, src]) => {
          const B = window.__board21, id = await B.images.add(src, 'Yellow bus'), card = (word, emoji) => ({ word, emoji, picked: true });
          const setup = { idea: 'pets', question: 'Which one?', a: card('Bus', id), b: card('Car', '🚗') }, pics = { b21pics: { [id.slice(4)]: src } };
          const data = Object.assign({ a: 0, b: 0, setup, undo: [] }, pics), conf = Object.assign({}, setup, pics);
          B.state.data.set(ik, data); B.state.conf.set(ik, conf);
          await B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', data); await B.writer.put(`conf:${B.state.boardId}:${ik}`, 'conf', conf);
        }, [own, src]);
        await A.p.evaluate(() => window.__board21.pages.create({ end: true, name: 'Math' }));
        await go(A.p, 'Math'); await addPhoto(A, 'Beach.jpg');
        await toChrome(A.p, hub);
        await until(async () => await hub.text(await A.p.evaluate(() => window.__board21.link.dev())), 20000);
        const text = await hub.text(await A.p.evaluate(() => window.__board21.link.dev())) || '';
        ok(/Spelling words/.test(text) && /Which one\?/.test(text) && !/data:(image|application)|Beach|Yellow bus/.test(text), 'no picture is in the Chrome text, whatever its size, nor the name of an image in Mine: ' + JSON.stringify((text.match(/.{60}data:(image|application).{20}|.{60}(Beach|Yellow bus)/) || [''])[0]));
        // A new device takes the board. Nobody touches anything, and the first device keeps every picture.
        await up(B, { welcome: true });
        await until(async () => (await uids(B.p)).length === 2 && JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)), 20000);
        const b = await B.p.evaluate(() => window.__board21.link.dev());
        await until(async () => hub.keys().includes('b21.h.' + b), 20000);
        await looks();
        ok(JSON.stringify(await kept(A.p)) === '["picture","photo"]', 'a new device takes the board, and the first keeps its picture and its background photo: ' + JSON.stringify(await kept(A.p)));
        // Its Player never comes. Its This or That does, without the image. Nothing looks for either picture round after round.
        const has = await B.p.evaluate(async () => { const all = await window.__board21.store.getAll(), t = (all.find(r => /^data:\d+:this-or-that/.test(r.key)) || {}).value; return [!!t && t.setup.a.word, !!t && !!t.b21pics, all.filter(r => /^(inst:\d+:youtube-player|pin:my-image)/.test(r.key)).length]; });
        ok(JSON.stringify(has) === '["Bus",false,0]', 'the This or That comes with its words. The Player with the picture, and the image in Mine, stay on their device: ' + JSON.stringify(has));
        await B.p.evaluate(() => { const L = window.__board21.link, r = L.round; window.__rounds = 0; L.round = function (...x) { window.__rounds++; return r.apply(L, x); }; });
        await looks();
        ok(await B.p.evaluate(() => window.__rounds) === 0, 'with nothing changing, it runs no rounds: ' + await B.p.evaluate(() => window.__rounds));
        // A background photo is this device's alone, but Live sync brings it when two devices are open. So with its switch on,
        // the words say all devices. Off, adding or removing one here changes no other device, and they say so.
        await go(B.p, 'Math'); await addPhoto(B, 'Forest.jpg');
        await openSettings(B.p, ['bg']); const on = await B.p.locator('#bg-block .bg-scope').innerText(); await closeSettings(B.p); await liveSwitch(B.p, false); await looks();
        ok(on === 'This page, on all your devices.', 'with Live sync’s switch on, Background says all devices: ' + JSON.stringify(on));
        await openSettings(B.p, ['bg']);
        const scope = await B.p.locator('#bg-block .bg-scope').innerText();
        await B.p.click('#settings [data-act="photo-remove"]'); await B.p.waitForSelector('#modal.open');
        const ask = await B.p.locator('#modal').innerText();
        ok(scope === 'This device only.' && /removed from this page\./.test(ask) && !/other devices/.test(ask), 'Background and Remove photo say this device: ' + JSON.stringify([scope, ask]));
        await B.p.locator('#modal.open .btn', { hasText: 'Remove photo' }).click(); await until(async () => !await photo(B.p)); await closeSettings(B.p);
        await looks();
        ok(await photo(A.p) === 'Beach.jpg', 'a photo removed on one device stays on the other: ' + JSON.stringify(await photo(A.p)));
        // A page with a photo on one device, deleted on the other, goes on both.
        await B.p.evaluate(() => { window.__board21.pages.remove(); });
        await B.p.locator('#modal.open .btn', { hasText: /^Delete/ }).first().click();
        ok(await until(async () => { await looks(); return (await uids(A.p)).length === 1 && (await uids(B.p)).length === 1; }, 40000), 'a page with a photo, deleted on another device, goes here too: ' + JSON.stringify([(await uids(A.p)).length, (await uids(B.p)).length]));
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: a window goes with its words, and its photo stays where it was added. Then Board Sync brings the photo too', async browser => {
      const hub = chromeSync(), A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112', drive: true }), B = await helperDevice(browser, hub, { ua: CROS, drive: true });
      const errs = []; for (const d of [A, B]) d.p.on('pageerror', e => errs.push(String(e && e.message || e)));
      const looks = async () => { for (let i = 0; i < 4; i++) { for (const d of [A, B]) await d.p.evaluate(() => window.__board21.chan.look()); await sleep(700); } };   // (a round after each look)
      const IDS = ['todo', 'this-or-that', 'first-then-board', 'task-timer', 'mini-browser'];
      try {
        await up(A);
        const png = 'data:image/png;base64,' + (await drawPic(A.p, 120, 80, 'image/png')).toString('base64'), goat = await A.p.evaluate(s => window.__board21.images.add(s, 'Photo from the farm trip'), png), h = goat.slice(4), pics = { b21pics: { [h]: png } };
        const setup = { idea: 'pets', question: null, a: { word: 'Goats', emoji: goat, picked: true }, b: { word: 'Horses', emoji: '🐴', picked: true } }, card = (key, label, icon) => ({ id: key, label, icon, category: 'Mine' });
        // Each window as its widget saves it. words: what it shows of them. The image goes from Mine: each window has its own.
        const made = {
          todo: { data: { title: '', items: [{ id: 'a', name: 'Feed Mr. Goat', emoji: goat, done: false }, { id: 'b', name: 'Read', emoji: '📚', done: false }] }, words: ['Feed Mr. Goat', 'Read'] },
          'this-or-that': { data: { a: 0, b: 0, setup, undo: [] }, conf: Object.assign({}, setup), words: ['Goats', 'Horses'] },
          'first-then-board': { data: { first: card('mine-aaaa1111', 'Goat pen', goat), then: { id: 'free-play', label: 'Free choice', icon: '🧩', category: 'Reward' }, firstDone: false, thenDone: false, undo: [], day: null, recent: [], pairs: [], mine: [{ key: 'mine-aaaa1111', name: 'Goat pen', emoji: goat }] }, words: ['Goat pen', 'Free choice'] },
          'task-timer': { data: { totalMode: 'sum', totalMinutes: 60, tasks: [['Goat visit', goat], ['Math', '✏️']].map(([name, emoji], i) => ({ emoji, name, minutes: 20 - i * 5, color: ['#4f8ef7', '#14b8a6'][i] })), activeIndex: 0, secondsLeft: 1200, running: false, endsAt: null, alarm: false }, words: ['Goat visit'] },
          'mini-browser': { data: { bookmarks: [{ id: 'a0', url: 'https://example.org/0', name: 'Goat farm', emoji: goat }], url: '', view: null }, words: ['Goat farm'] }
        };
        const ik = {};
        for (const id of IDS) {
          ik[id] = await addWin(A.p, id, { fonts: false });
          await setWin(A.p, ik[id], Object.assign({}, made[id].data, pics), made[id].conf && Object.assign({}, made[id].conf, pics));
        }
        await A.p.evaluate(id => window.__board21.images.remove(id), goat);
        await toChrome(A.p, hub);
        const a = await A.p.evaluate(() => window.__board21.link.dev());
        await until(async () => /Goat farm/.test(await hub.text(a) || ''), 20000);
        const text = await hub.text(a) || '';
        ok(IDS.every(id => made[id].words.every(w => text.includes(w))) && !/data:image|b21pics|farm trip/.test(text), 'every window’s words are in what goes to Chrome, and no image, nor its name: ' + JSON.stringify((text.match(/.{40}(data:image|b21pics|farm trip).{20}/) || [''])[0]));

        // ---- The other device: every window, with its words, and 🖼️ for the photo.
        await up(B, { welcome: true });
        await until(async () => (await B.p.evaluate(() => window.__board21.state.wins.size)) === IDS.length && JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)), 20000);
        const recs = p => p.evaluate(async () => Object.fromEntries((await window.__board21.store.getAll()).filter(r => /^(data|conf):/.test(r.key)).map(r => [r.key.replace(/^(\w+):\d+:([^:]+):\d+$/, '$1 $2'), r.value])));
        const rb = await recs(B.p);
        ok(IDS.every(id => rb['data ' + id] && !rb['data ' + id].b21pics) && rb['conf this-or-that'] && rb['conf this-or-that'].a.word === 'Goats' && !rb['conf this-or-that'].b21pics, 'the other device has all five, and This or That’s settings, without the photo: ' + JSON.stringify(Object.keys(rb)));
        // At its smallest and on the whole board: the words and 🖼️, whole, inside the window. No image that didn't load.
        const look = ikey => frameNamed(B.p, ikey).evaluate(() => {
          const out = { text: document.body.innerText, pics: 0, bad: [] }, seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
          for (const i of document.querySelectorAll('img')) if (seen(i) && !(i.complete && i.naturalWidth)) out.bad.push('an image didn’t load');
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n; (n = w.nextNode());) {
            if (n.data.trim() !== '🖼️' || !seen(n.parentElement)) continue;
            const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); out.pics++;
            if (b.width < 6 || b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) out.bad.push('🖼️ at ' + [b.left, b.top, b.width, b.height].map(Math.round));
          }
          return out;
        });
        const said = [], ribbon = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('#ribbon').click();   // (Mini Browser's bookmarks)
        await ribbon(B.p, await B.p.evaluate(() => Array.from(window.__board21.state.wins.keys()).find(k => k.startsWith('mini-browser:'))));
        for (const id of IDS) for (const full of [false, true]) {
          const k = await B.p.evaluate(([id, full]) => { const W = window.__board21, k = Array.from(W.state.wins.keys()).find(k => k.startsWith(id + ':')), m = W.catalog().find(x => x.id === id).win; W.setMaximized(k, full); if (!full) W.setRect(k, { x: 20, y: 20, w: m.minWidth, h: m.minHeight + 40 }); return k; }, [id, full]);
          await sleep(500);   // (a widget settles its size)
          const v = await look(k); if (!v.pics || v.bad.length || (full && !made[id].words.every(w => v.text.includes(w)))) said.push(`${id}${full ? ' on the whole board' : ' at its smallest'}: ${v.pics} 🖼️, ${v.bad.join('; ')}, ${JSON.stringify(v.text.slice(0, 80))}`);
          await B.p.evaluate(k => window.__board21.setMaximized(k, false), k);
        }
        ok(!said.length, 'each window shows 🖼️ for the photo, whole, and its words, at its smallest and on the whole board: ' + said.join(' / '));

        // ---- Changed there: a To Do by hand, and the others as their widgets save (the SDK's save). Here, each change is there, and each photo.
        const kb = await B.p.evaluate(() => Object.fromEntries(Array.from(window.__board21.state.wins.keys()).map(k => [k.split(':')[0], k])));
        const tf = B.p.frameLocator(`.win[data-ikey="${kb.todo}"] iframe`);
        const whole = async (d, k, on) => { await d.p.evaluate(([k, on]) => window.__board21.setMaximized(k, on), [k, on]); await sleep(400); };   // (in front, whole)
        await whole(B, kb.todo, true); await tf.locator('#list .row:nth-child(2) .check').click(); await tf.locator('#add').click(); await B.p.keyboard.type('Pack up'); await tf.locator('#list .row:nth-child(1) .name').fill('Feed the goat'); await sleep(700); await whole(B, kb.todo, false);   // (a name's own suggestion comes 0.5 s after typing)
        const save = (id, f, conf) => frameNamed(B.p, kb[id]).evaluate(([v, conf]) => window.Board21[conf ? 'saveConfig' : 'save'](v), [f(JSON.parse(JSON.stringify(rb[(conf ? 'conf ' : 'data ') + id]))), !!conf]);
        await save('this-or-that', v => Object.assign(v, { a: 3 })); await save('this-or-that', v => Object.assign(v, { question: 'Which do you like?' }), true);
        await save('first-then-board', v => Object.assign(v, { firstDone: true })); await save('task-timer', v => { v.tasks[1].name = 'Science'; return v; }); await save('mini-browser', v => { v.bookmarks.push({ id: 'a1', url: 'https://example.org/1', name: 'Maps' }); return v; });
        await B.p.evaluate(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') a.blur(); });
        const here = async () => { const r = await recs(A.p), d = id => r['data ' + id] || {}; return { r, came: [d('todo').items.map(x => x.name + (x.done ? ' done' : '')).join() === 'Feed the goat,Read done,Pack up', d('this-or-that').a === 3, (r['conf this-or-that'] || {}).question === 'Which do you like?', d('first-then-board').firstDone === true, d('task-timer').tasks[1].name === 'Science', d('mini-browser').bookmarks.length === 2], photo: Object.entries(r).filter(([, v]) => JSON.stringify(v).includes(goat)).map(([k, v]) => [k, ((v.b21pics || {})[h]) === png]) }; };
        await until(async () => { await looks(); return (await here()).came.every(Boolean); }, 40000);
        const now = await here();
        ok(now.came.every(Boolean) && now.photo.length === 6 && now.photo.every(x => x[1]), 'changes made there are here, and every window, and This or That’s settings, still has its photo: ' + JSON.stringify([now.came, now.r['data todo'].items.map(x => x.name + x.done), now.photo]));
        await whole(A, ik['mini-browser'], true); await ribbon(A.p, ik['mini-browser']); await whole(A, ik['mini-browser'], false);
        const drawn = () => Promise.all(IDS.map(id => frameNamed(A.p, ik[id]).evaluate(src => [...document.querySelectorAll('img, svg image')].filter(i => i.getClientRects().length && (i.getAttribute('src') || i.getAttribute('href')) === src && i.naturalWidth !== 0).length, png)));
        ok(await until(async () => (await drawn()).every(n => n > 0)), 'and shows it: ' + JSON.stringify(await drawn()));
        // ---- The item with the photo deleted here, and Go back in Board history.
        const v1 = await A.p.evaluate(() => window.__board21.history.capture('manual', { label: 'Kept' }));
        const ta = A.p.frameLocator(`.win[data-ikey="${ik.todo}"] iframe`), row = ta.locator('#list .row:nth-child(1)'); await whole(A, ik.todo, true); await row.locator('.name').click(); await row.locator('.more').click(); await ta.locator('#rowmenu [data-act="delete"]').click(); await whole(A, ik.todo, false);
        const names = async (p, k) => (await p.evaluate(k => ((window.__board21.state.data.get(k) || {}).items || []).map(x => x.name).join(), k));
        const off = await until(async () => { await looks(); return await names(B.p, kb.todo) === 'Read,Pack up'; }, 30000);
        await A.p.evaluate(id => window.__board21.history.restore(id, {}), v1); await looks();
        ok(off && await names(A.p, ik.todo) === 'Feed the goat,Read,Pack up' && await until(async () => { await looks(); return await names(B.p, kb.todo) === 'Feed the goat,Read,Pack up'; }, 30000) && (await here()).photo.every(x => x[1]), 'deleted here, then Go back: the item is back on both, with its photo here');

        // ---- Both link a folder, the first device first. It keeps its photo, and the other gets it. Nothing is there twice.
        await linkFolder(A.p, 'the laptop'); await deliver(A.p, B.p); await linkFolder(B.p, 'the smartboard'); await exchange(A, B); await exchange(A, B);
        const both = await Promise.all([A, B].map(async d => { const r = await recs(d.p); return [await d.p.evaluate(() => window.__board21.state.insts.size), Object.values(r).filter(v => JSON.stringify(v).includes(goat)).map(v => (v.b21pics || {})[h] === png)]; }));
        ok(both.every(([n, l]) => n === IDS.length && l.length === 6 && l.every(Boolean)), 'linked to one folder: both have every window once, each with its photo: ' + JSON.stringify(both));
        ok(!errs.length, 'no page errors: ' + errs.slice(0, 3).join(' | '));
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: a photo comes back from Board history, and a list unpinned on another device is here once', async browser => {
      const hub = chromeSync(), A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      const looks = async (n = 4) => { for (let i = 0; i < n; i++) { for (const d of [A, B]) await d.p.evaluate(() => window.__board21.chan.look()); await sleep(700); } };
      try {
        await up(A);
        // A To Do with a photo, a This or That with one only in its settings, and a pinned To Do with one. None is in Mine.
        const img = [], pics = i => ({ b21pics: { [img[i].id.slice(4)]: img[i].src } });
        for (const i of [0, 1, 2]) { const src = 'data:image/png;base64,' + (await drawPic(A.p, 60 + i, 40)).toString('base64'); img.push({ src, id: await A.p.evaluate(s => window.__board21.images.add(s, 'Goat'), src) }); }
        const list = emoji => ({ title: '', items: [{ id: 'a', name: 'Feed Mr. Goat', emoji, done: false }] }), cards = emoji => ({ idea: 'pets', question: null, a: { word: 'Goats', emoji, picked: true }, b: { word: 'Horses', emoji: '🐴', picked: true } });
        const todo = await addWin(A.p, 'todo', { fonts: false }), tot = await addWin(A.p, 'this-or-that', { fonts: false }), jobs = await addWin(A.p, 'todo', { fonts: false });
        await setWin(A.p, todo, Object.assign(list(img[0].id), pics(0)));
        await setWin(A.p, tot, { a: 0, b: 0, setup: null, undo: [] }, Object.assign(cards(img[1].id), pics(1)));
        await setWin(A.p, jobs, Object.assign(list(img[2].id), pics(2)));
        const pin = await A.p.evaluate(async ([ik, ids]) => { const W = window.__board21; await W.pins.pin(ik, 'Jobs'); for (const id of ids) await W.images.remove(id); await W.history.capture('manual', { label: 'Kept' }); return W.pins.all()[0].inst.wid; }, [jobs, img.map(x => x.id)]);
        await toChrome(A.p, hub); await up(B, { welcome: true });
        await until(async () => (await B.p.evaluate(() => window.__board21.state.wins.size)) === 3, 20000); await looks(3);

        // ---- Both photos replaced there, then put back there. Here, Board history can't be read the first time.
        const here = () => A.p.evaluate(([a, b]) => { const S = window.__board21.state, d = S.data.get(a), c = S.conf.get(b), has = (v, e) => (/^img:/.test(e) ? !!(v.b21pics || {})[e.slice(4)] : e); return [has(d, d.items[0].emoji), has(c, c.a.emoji)].join(); }, [todo, tot]);
        await setWin(B.p, todo, list('🐐')); await setWin(B.p, tot, null, cards('🐐'));
        const off = await until(async () => { await looks(1); return await here() === '🐐,🐐'; }, 30000);
        await A.p.evaluate(() => { const H = window.__board21.history, was = H.images; window.__asked = 0; H.images = async function (...x) { if (++window.__asked === 1) throw new DOMException('Timed out', 'TimeoutError'); return was.apply(this, x); }; });
        await setWin(B.p, todo, list(img[0].id)); await setWin(B.p, tot, null, cards(img[1].id));
        await until(async () => { await looks(1); return await here() === 'true,true'; }, 30000);
        ok(off && await here() === 'true,true', 'a photo no window here has any more comes back from Board history, once it can be read, from a window’s content or only its settings: ' + await here());

        // ---- The pin unpinned from a window on a new page there, while this device is off: the list is in that window, and nowhere else.
        await A.p.evaluate(() => { const L = window.__board21.link; window.__round = L.round; L.round = async () => {}; });
        await B.p.evaluate(async wid => { const W = window.__board21, wait = () => new Promise(r => setTimeout(r, 800)); await W.pages.create(); await wait(); await W.pins.open(wid); await wait(); await W.pins.unpin(Array.from(W.state.insts.entries()).find(([, i]) => i.pin === wid)[0]); }, pin);
        await looks(3); await A.p.evaluate(() => { window.__board21.link.round = window.__round; });
        const kept = () => A.p.evaluate(async () => { const all = await window.__board21.store.getAll(), W = window.__board21; return [W.pins.all().length, all.filter(r => /^data:\d+:todo/.test(r.key)).length, all.filter(r => r.key.startsWith('unpinned:')).length].join(); });
        await until(async () => { await looks(1); return /^0,2/.test(await kept()); }, 30000);
        ok(await kept() === '0,2,0', 'unpinned there from a window this device never had: that window has the list, so Recently unpinned doesn’t: ' + await kept());
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: an empty page gives way, and work of its own never does without a tap', async browser => {
      const hub = chromeSync(), A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' });
      const D = await helperDevice(browser, hub, { ua: CROS, late: true }), E = await helperDevice(browser, hub, { ua: CROS, late: true });
      const looks = async d => { for (let i = 0; i < 4; i++) { await d.p.evaluate(() => window.__board21.chan.look()); await sleep(700); } };   // (a round after each look, which could take or add)
      try {
        await up(A); await addNote(A.p, 'From A'); await toChrome(A.p, hub);
        // One page, empty, with a name and a color of its own: the board replaces it, and no page is added anywhere.
        await up(D); await D.p.evaluate(() => window.__board21.updateBoard({ name: 'Science', background: { color: '#ffeecc', pattern: 'none' } })); await sleep(400);
        await D.arrive();
        await until(async () => (await notesText(D.p)).includes('From A'), 20000); await looks(D); await looks(A);
        ok(JSON.stringify(await uids(D.p)) === JSON.stringify(await uids(A.p)) && (await uids(A.p)).length === 1, 'an empty page with a name and a color is replaced, and isn’t added to the board: ' + JSON.stringify([await uids(A.p), await uids(D.p)]));
        // A page whose only window is closed, with work in it: the board is only offered.
        await up(E); const ik = await addNote(E.p, 'Closed, but kept'); await E.p.evaluate(ik => window.__board21.closeWin(ik), ik); await sleep(600);
        await E.arrive();
        await until(async () => (await chanState(E.p)).state !== 'none', 20000); await looks(E); await looks(A);
        ok((await chanState(E.p)).state === 'offer' && (await uids(E.p)).length === 1 && (await uids(A.p)).length === 1, 'work in a closed window: the board is offered, and nothing changes: ' + JSON.stringify([(await chanState(E.p)).state, (await uids(E.p)).length, (await uids(A.p)).length]));
        // Erase everything with the offer waiting: the board never comes by itself.
        await openSettings(E.p, ['advanced']);
        await E.p.click('#settings [data-act="erase"]');
        await E.p.locator('#modal.open .btn', { hasText: /^Erase everything$/ }).click();
        await until(async () => E.p.evaluate(() => window.__board21.state.settings.welcome === 'open' && !window.__board21.state.insts.size), 20000);
        await looks(E);
        ok((await chanState(E.p)).state === 'erased' && !await notesText(E.p), 'R11: erased with an offer waiting, no board comes by itself: ' + JSON.stringify([(await chanState(E.p)).state, await notesText(E.p)]));
        // New work since: Show asks first.
        await addNote(E.p, 'New work');
        await chanText(E.p);
        await E.p.click('#settings [data-act="chan-show"]');
        const asked = await E.p.waitForSelector('#modal.open', { timeout: 5000 }).then(() => E.p.locator('#modal').innerText(), () => '');
        ok(/This device has pages of its own\./.test(asked) && await notesText(E.p) === 'New work', 'erased, then new work: Show asks first: ' + JSON.stringify([asked, await notesText(E.p)]));
      } finally { await A.close(); await D.close(); await E.close(); }
    }],

    ['Board in Chrome: when Chrome is full, the copy of a device that wasn’t used lately makes room', async browser => {
      const hub = chromeSync(), A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), B = await helperDevice(browser, hub, { ua: CROS }), C = await helperDevice(browser, hub, { ua: CROS, loc: 'Library' });
      const devOf = d => d.p.evaluate(() => window.__board21.link.dev()), has = dev => hub.keys().includes('b21.h.' + dev);
      const older = async dev => { const k = 'b21.h.' + dev, h = hub.item(k); await hub.area.set({ [k]: Object.assign({}, h, { t: h.t - 3 * 864e5 }) }); };   // (last saved three days before)
      try {
        // A has a picture, which B never gets. C has nothing B lacks.
        await up(A); await addNote(A.p, 'Spelling words');
        await addWin(A.p, 'youtube-player', { fonts: false }); await picOpen(A.p, picFile('Class.jpg', await drawPic(A.p, 160, 120, 'image/jpeg'), 'image/jpeg'));
        await toChrome(A.p, hub); const a = await devOf(A);
        await up(C, { welcome: true }); await until(async () => (await notesText(C.p)).includes('Spelling words'), 20000); await addNote(C.p, 'From C'); const c = await devOf(C);
        await until(async () => /From C/.test(await hub.text(c) || ''), 20000);
        await up(B, { welcome: true }); await until(async () => (await notesText(B.p)).includes('From C'), 20000); await addNote(B.p, 'From B'); const b = await devOf(B);
        await until(async () => /From B/.test(await hub.text(b) || ''), 20000);
        await A.close(); await C.close();
        // Chrome with little room left, and a longer note on B. Every copy is from today.
        hub.area.QUOTA_BYTES = hub.area.limits.QUOTA_BYTES = hub.area.bytes() + 100;
        let x = 12345; const long = Array.from({ length: 60 }, () => { x = (x * 1103515245 + 12345) % 2147483648; return x.toString(36); }).join(' ');
        await addNote(B.p, long);
        ok(await until(async () => /Chrome is full\. Changes made here stay on this device\./.test(await toasts(B.p)), 20000) && has(a) && has(c), 'Chrome is full of copies from today: they stay, and the message says so: ' + JSON.stringify([await toasts(B.p), hub.keys()]));
        // Days later, C's copy goes. A's stays, since it has a window B doesn't.
        await older(a); await older(c);
        ok(await until(async () => { await B.p.evaluate(() => window.__board21.chan.look()); return (await hub.text(b) || '').includes(long); }, 30000), 'then this device’s changes are saved');
        ok(has(a) && !has(c), 'in the room of a device not used for days, and never one with work this device lacks: ' + JSON.stringify([has(a), has(c)]));
        ok(/Saved from this device/.test(await chanText(B.p)), 'and Settings says it’s saved');
      } finally { await A.close(); await B.close(); await C.close(); }
    }],

    ['Board in Chrome: every word fits, in all four languages, at 1366 × 768 and at the largest Size', async browser => {
      const hub = chromeSync(), d = await helperDevice(browser, hub, { viewport: { width: 1366, height: 768 } }), p = d.p, bad = [];
      try {
        await up(d);
        ok(await until(async () => (await chanState(p)).shown), 'the Helper is here');
        // Each state as board.js's own code has it, and no look at Chrome changes it. A long name is the longest one a file's name holds.
        await p.evaluate(() => {
          const C = window.__board21.chan, L = window.__board21.link, table = self.BOARD21_WORDS.board, own = JSON.parse(JSON.stringify(table));
          C.look = C.lookNow = async () => {}; L.check = L.round = L.refresh = async () => {}; L.sync = { folder: 'board1abc', peers: {}, wroteAt: Date.now() };
          const head = n => ({ aaaaaaaaaaaa: { n: `21Board (${n}) [aaaa].21board`, b: 'board1abc', t: Date.now(), s: 1 } });
          window.__lang = l => { for (const k of Object.keys(table)) table[k].en = own[k][l]; };
          window.__state = (kind, name = 'laptop') => {
            const me = { [L.dev()]: { n: L.fileName(), b: 'board1abc', t: Date.now(), s: 1 } };
            C.trouble = ''; C.hi = { chrome: 'on' }; L.dir = null; L.trouble = L.broken = null; L.alt = window.__board21.channelDir;
            C.got = { b: { id: 'board1abc' }, off: null, heads: Object.assign(me, kind === 'alone' ? {} : head(name)) };
            C.st = { state: 'live', board: 'board1abc', from: '', fresh: false, startAt: 1, readyAt: 1, seen: true, told: {} };
            if (kind === 'new') C.got.heads = {};
            if (kind === 'quiet') C.trouble = 'ask';
            if (kind === 'big' || kind === 'full') L.trouble = { kind: 'send', code: kind, at: Date.now(), since: Date.now(), said: true };
            if (kind === 'broken') { L.broken = { n: 1, at: Date.now() }; L.trouble = { kind: 'send', code: 'other', at: Date.now(), since: Date.now(), said: true }; }
            if (kind === 'off') C.st.state = 'off';
            if (kind === 'paused') C.hi = { chrome: 'paused' };
            if (kind === 'sync') L.dir = { kind: 'directory', name: '21Board' };
            if (kind === 'offer') Object.assign(C.st, { state: 'offer', from: name === 'laptop' ? 'the laptop' : name });
          };
        });
        // Words past their box or past the panel, a button on top of a word, and a word that isn't in the language.
        const look = (sel, lang) => p.evaluate(([sel, lang]) => {
          const box = document.querySelector(sel), out = [], B = box.getBoundingClientRect();
          if (!B.width) return ['nothing shows'];
          const all = Array.from(box.querySelectorAll('h3, .lbl, .hint, .btn, p')).filter(e => e.getClientRects().length);
          for (const e of all) { const q = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 || q.left < B.left - 1 || q.right > B.right + 1) out.push('cut: ' + e.textContent.trim()); }
          for (const b of all.filter(e => e.matches('.btn'))) for (const e of all.filter(e => !e.matches('.btn') && !e.contains(b))) { const x = b.getBoundingClientRect(), y = e.getBoundingClientRect(); if (x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1) out.push(`${b.textContent.trim()} is over ${e.textContent.trim()}`); }
          if (B.top < -1 || B.bottom > innerHeight + 1 && sel.includes('modal')) out.push('it’s off the screen');
          if ((lang === 'ru' || lang === 'uk') && !/[а-яіїєґ]/i.test(box.textContent)) out.push('not in ' + lang);
          return out;
        }, [sel, lang]);
        const LONG = 'Room 112 Chromebook on the second floor';
        for (const size of [1, 2]) {
          await p.evaluate(n => { window.__board21.setBoardScale(n); }, size); await sleep(500);   // (the menus’ size follows)
          for (const lang of ['en', 'es', 'ru', 'uk']) {
            await p.evaluate(l => window.__lang(l), lang);
            await openSettings(p); await settingsStill(p);
            for (const [kind, name] of [['saved'], ['saved', LONG], ['alone'], ['new'], ['quiet'], ['big'], ['full'], ['broken'], ['off'], ['paused'], ['sync'], ['offer'], ['offer', LONG], ['offer', '']]) {
              await p.evaluate(([k, n]) => window.__state(k, n), [kind, name]);
              await p.evaluate(() => { const S = document.querySelector('#settings .sheet-body'); S.scrollTop = 0; window.__board21.chan.redraw(); });
              for (const b of await look('#settings [data-sec="chan"]', lang)) bad.push(`${lang}, Size ${size}, ${kind}${name === undefined ? '' : ` “${name}”`}: ${b}`);
            }
            await closeSettings(p);
            const ask = async (what, open) => { await p.evaluate(open); await p.waitForSelector('#modal.open'); await sleep(300); for (const b of await look('#modal .modal-card', lang)) bad.push(`${lang}, Size ${size}, ${what}: ${b}`); await p.keyboard.press('Escape'); await p.waitForSelector('#modal:not(.open)', { state: 'attached' }); await sleep(300); };
            await addWinOnce();
            for (const name of ['laptop', LONG, '']) { await p.evaluate(n => window.__state('offer', n), name); await ask(`the offer from “${name}”`, () => { window.__board21.chan.showOffer(); }); }
            await p.evaluate(() => window.__state('saved')); await ask('Turn off', () => { window.__board21.chan.turnOff(); });
          }
        }
        ok(!bad.length, 'every state in Settings, the offer, and Turn off fit: ' + JSON.stringify(bad.slice(0, 8)) + (bad.length > 8 ? ` and ${bad.length - 8} more` : ''));
      } finally { await d.close(); }
      // (A board with a window on it: the offer's dialog asks only on a device with pages of its own.)
      async function addWinOnce() { if (!await p.evaluate(() => window.__board21.state.wins.size)) await addNote(p, 'Mine'); }
    }],

    // ---- Board in Chrome joined with Live sync on labs: Link has one door at a time (Drive's folder, else Chrome's copy,
    // ---- else LiveDir), and the live peer's file joins the rounds whatever the door.
    ['Board in Chrome, Live sync, and Board Sync together: one door at a time, and the live peer on every door', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ'] }), hub = chromeSync();
      // A Chromebook with the Helper whose socket to 21Cast's matching service is answered by the stand-in.
      const chromebook = async (h, label, opts = {}) => {
        const d = await helperDevice(browser, h, Object.assign({ ua: CROS }, opts));
        await d.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label));
        d.p.on('pageerror', e => errors.push(label + ': ' + e.message));
        d.label = label;
        return d;
      };
      const noErrors = () => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      const A = await chromebook(hub, 'the Chromebook');
      let S = null, B = null;
      try {
        await up(A);
        await liveWaits(A.p);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await until(async () => (await chanState(A.p)).state === 'live' && hub.heads().length > 0, 20000);
        const X = (await chanState(A.p)).board;
        await until(async () => (await A.p.evaluate(() => (window.__board21.link.sync || {}).folder)) === X, 20000);
        // The one door: Drive's folder, else Chrome's copy, else LiveDir. Drive and Chrome need perm granted, LiveDir doesn't.
        const doors = await A.p.evaluate(() => {
          const W = window.__board21, L = W.link, V = W.live, was = { dir: L.dir, alt: L.alt, perm: L.perm }, pair = V.pair, out = {};
          const folder = { kind: 'directory', name: 'Class board' };
          try {
            L.dir = folder; L.alt = W.channelDir; V.pair = { dev: 'zzzzzzzzzzzz' }; L.perm = 'granted';
            out.drive = L.door() === folder && !L.altDoor() && L.ready();
            L.perm = 'prompt'; out.driveAsks = !L.ready();
            L.dir = null; L.perm = 'granted'; out.chrome = L.door() === W.channelDir && L.altDoor() && L.ready();
            L.alt = null; L.perm = 'none'; out.live = !!V.door() && L.door() === V.door() && !L.altDoor() && L.ready();
            V.pair = null; out.none = !L.door() && !L.ready();
          } finally { Object.assign(L, was); V.pair = pair; }
          return out;
        });
        ok(doors.drive && doors.chrome && doors.live && doors.none, 'Drive’s folder comes first, then Chrome’s copy, then LiveDir: ' + JSON.stringify(doors));
        ok(doors.driveAsks, 'Drive’s folder waits while Chrome asks to allow it, and LiveDir never asks: ' + JSON.stringify(doors));
        ok(await A.p.evaluate(() => window.__board21.link.door() === window.__board21.channelDir), 'the Chromebook’s door is Chrome’s copy');
        // Chrome + Live: a board in Chrome stays. The smartboard, with pages and no board, adds its pages to it.
        S = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(S.p, 'Morning work');
        await liveSwitch(A.p, false);   // (Live sync's switch off on the Chromebook, so it pairs with a code)
        await pairLive(S, A);
        ok(!await S.p.locator('#modal.open').count() && !await A.p.locator('#modal.open').count(), 'no Two boards: the board in Chrome stays');
        await until(async () => (await notesText(S.p)).includes('Spelling words') && (await notesText(A.p)).includes('Morning work'), 20000);
        const sT = await notesText(S.p), aT = await notesText(A.p);
        ok(sT.includes('Spelling words') && sT.includes('Morning work') && aT.includes('Spelling words') && aT.includes('Morning work'), 'both boards show both notes: ' + JSON.stringify([sT, aT]));
        ok(await S.p.evaluate(() => { const W = window.__board21; return !!W.live.door() && W.link.door() === W.live.door() && W.link.sync.folder; }) === X, 'the smartboard’s door is LiveDir, on the board in Chrome');
        ok((await chanState(A.p)).state === 'live' && hub.item('b21.b').id === X, 'Chrome keeps the same board');
        // The smartboard's note reaches Chrome through the Chromebook, and a second Chromebook takes it from there.
        const devA = await A.p.evaluate(() => window.__board21.link.dev());
        await until(async () => /Morning work/.test((await hub.text(devA)) || ''), 20000);
        ok(/Morning work/.test((await hub.text(devA)) || ''), 'the smartboard’s note reaches Chrome through the Chromebook');
        B = await chromebook(hub, 'Room 20 Chromebook');
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Morning work') && (await chanState(B.p)).state === 'live', 20000);
        ok((await notesText(B.p)).includes('Morning work'), 'a second Chromebook takes the board from Chrome, with the smartboard’s note');
        await addNote(B.p, 'From Room 20');
        await until(async () => (await notesText(S.p)).includes('From Room 20'), 30000);
        ok((await notesText(S.p)).includes('From Room 20'), 'a note from the second Chromebook reaches the smartboard through Chrome and live sync');
        noErrors();
      } finally { await A.close(); if (B) await B.close(); if (S) await S.c.close(); }
      // Drive + Chrome + Live: a Chromebook linked to a Drive folder keeps Board Sync, leaves Chrome alone, and syncs live.
      const hub2 = chromeSync(), D = await chromebook(hub2, 'the laptop', { drive: true });
      let P = null;
      try {
        await up(D);
        await liveWaits(D.p);
        await D.p.evaluate(() => { window.__board21.chan.waits.fresh = 60000; });
        await addNote(D.p, 'Field trip');
        await linkFolder(D.p);
        await D.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await sleep(2000);
        ok(await D.p.evaluate(() => { const L = window.__board21.link; return !!L.dir && L.door() === L.dir && L.ready(); }), 'with a Drive folder, the door is the folder');
        ok(!hub2.keys().length, 'and nothing goes to Chrome: ' + JSON.stringify(hub2.keys()));
        P = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(P.p, 'Book club');
        await liveSwitch(D.p, false);   // (Live sync's switch off on the laptop on a folder, so it pairs with a code)
        await pairLive(P, D);
        await until(async () => (await notesText(P.p)).includes('Field trip') && (await notesText(D.p)).includes('Book club'), 20000);
        ok((await notesText(P.p)).includes('Field trip') && (await notesText(D.p)).includes('Book club'), 'the laptop and the smartboard share one board: ' + JSON.stringify([await notesText(D.p), await notesText(P.p)]));
        const folder = await D.p.evaluate(() => window.__board21.link.sync.folder);
        ok(await P.p.evaluate(() => { const W = window.__board21; return W.link.door() === W.live.door() && W.link.sync.folder; }) === folder, 'the smartboard’s door is LiveDir, on the folder’s board');
        await addNote(P.p, 'Lunch count');
        await until(async () => (await notesText(D.p)).includes('Lunch count'), 20000);
        ok((await notesText(D.p)).includes('Lunch count'), 'an edit on the smartboard reaches the laptop');
        ok(!hub2.keys().length, 'Chrome still has nothing: ' + JSON.stringify(hub2.keys()));
        noErrors();
      } finally { await D.close(); if (P) await P.c.close(); }
    }],

    // ---- Board in Chrome with Live sync: the cross-feature review's checks (labs), each named by its finding.
    ['Board in Chrome with Live sync: Add these pages from a tab that doesn’t hold Live sync, and Use while Live sync’s first meeting waits (DR-1, DR-8)', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] }), noErrors = () => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      // DR-1. The offer's Add these pages, tapped in a second tab. The first tab holds Live sync and runs the rounds.
      const hub = chromeSync(), A = await cbook(browser, hub, server, errors, 'the Chromebook');
      let S = null, B = null;
      try {
        await up(A); await liveWaits(A.p);
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 600000; });   // (it never seeds Chrome itself)
        await addNote(A.p, 'Spelling words');
        S = await liveDev(browser, 'the smartboard', errors, server);   // (blank: it takes the Chromebook's board)
        await pairLive(S, A);
        ok(await until(async () => (await notesText(S.p)).includes('Spelling words'), 20000), 'DR-1: live with the smartboard');
        B = await cbook(browser, hub, server, errors, 'Room 20 Chromebook');
        await up(B); await addNote(B.p, 'Room 20 board');
        const Z = await toChrome(B.p, hub);
        await A.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => { const s = await chanState(A.p); return s.state === 'offer' && s.board === Z; }, 20000), 'DR-1: the Chromebook offers the board in Chrome');
        const tab2 = await A.c.newPage();
        tab2.on('pageerror', e => errors.push('tab 2: ' + e.message));
        await tab2.goto(BASE); await boardUp(tab2, { fonts: false }); await syncWaits(tab2); await chanWaits(tab2);
        ok(await until(async () => await A.p.evaluate(() => window.__board21.live.held) && await tab2.evaluate(() => window.__board21.live.elsewhere()), 10000), 'DR-1: the first tab holds Live sync, and the second doesn’t');
        const mine = await uids(A.p);
        await tab2.evaluate(() => window.__board21.chan.use('join'));
        ok(await until(async () => { const s = await info(A.p); return s.folder === Z && !s.mode; }, 20000), 'DR-1: the Chromebook joins the board in Chrome: ' + JSON.stringify(await info(A.p)));
        await sleep(1500);
        const now = await uids(A.p), aT = await notesText(A.p);
        ok(mine.every(u => now.includes(u)) && aT.includes('Spelling words') && aT.includes('Room 20 board'), 'DR-1: its own pages stay, beside the board in Chrome’s: ' + JSON.stringify(aT));
        noErrors();
      } finally { await A.close(); if (B) await B.close(); if (S) await S.c.close(); }
      // DR-8. The offer's Use, tapped while Live sync's first meeting waits for the smartboard's board (on Board Sync).
      const hub2 = chromeSync(), A2 = await cbook(browser, hub2, server, errors, 'the Chromebook');
      let S2 = null, B2 = null;
      try {
        await up(A2); await liveWaits(A2.p);
        await A2.p.evaluate(() => { window.__board21.chan.waits.fresh = 600000; });
        await addNote(A2.p, 'Spelling words');
        B2 = await cbook(browser, hub2, server, errors, 'Room 20 Chromebook');
        await up(B2); await addNote(B2.p, 'Room 20 board');
        const Z = await toChrome(B2.p, hub2);
        await A2.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => { const s = await chanState(A2.p); return s.state === 'offer' && s.board === Z; }, 20000), 'DR-8: the Chromebook offers the board in Chrome');
        S2 = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(S2.p, 'Morning work'); await linkFolder(S2.p);
        const L = await S2.p.evaluate(() => window.__board21.link.sync.folder);
        // (the smartboard's board is held back, so the Chromebook's first meeting waits for it)
        await S2.p.evaluate(() => { const V = window.__board21.live, orig = V.offer; window.__hold = true; V.offer = async function (...a) { while (window.__hold) await new Promise(r => setTimeout(r, 100)); return orig.apply(this, a); }; });
        await liveSwitch(S2.p, false);   // (Live sync's switch off on the smartboard on a folder, so it pairs with a code)
        await pairLive(S2, A2, { wait: false });
        ok(await until(async () => { const s = await info(A2.p); return s.mode === 'wait' && s.want === 'live-first'; }, 20000), 'DR-8: the first meeting waits for the smartboard’s board');
        const used = A2.p.evaluate(() => window.__board21.chan.use('take'));
        await sleep(2500);
        await S2.p.evaluate(() => { window.__hold = false; });
        await used;
        ok(await until(async () => { const s = await info(A2.p); return s.folder === Z && !s.mode; }, 20000), 'DR-8: after Use, the Chromebook is on the board in Chrome: ' + JSON.stringify(await info(A2.p)));
        await B2.p.evaluate(() => window.__board21.chan.look());
        await sleep(4000);
        const aT = await notesText(A2.p), bT = await notesText(B2.p), sT = await notesText(S2.p), b2 = await info(B2.p);
        ok(aT.includes('Room 20 board') && !aT.includes('Morning work'), 'DR-8: the Chromebook shows the board in Chrome: ' + JSON.stringify(aT));
        ok(b2.folder === Z && !bT.includes('Morning work'), 'DR-8: the board in Chrome gets nothing of the smartboard’s board: ' + JSON.stringify([b2.folder, bT]));
        ok(!sT.includes('Room 20 board') && await S2.p.evaluate(() => window.__board21.link.sync.folder) === L, 'DR-8: and the smartboard’s board gets nothing of Chrome’s: ' + JSON.stringify(sT));
        const ids = await chromeIds(hub2);
        ok(ids.b === Z && ids.files.every(f => f === Z), 'DR-8: every file in Chrome is the board in Chrome’s: ' + JSON.stringify(ids));
        noErrors();
      } finally { await A2.close(); if (B2) await B2.close(); if (S2) await S2.c.close(); }
    }],

    ['Board in Chrome with Live sync: another Chromebook’s Turn on, this one’s Turn on, and seeding while live keep the live board (DR-2, DR-5, T3)', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] }), noErrors = () => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      const hub = chromeSync(), A = await cbook(browser, hub, server, errors, 'the Chromebook');
      let S = null, B = null;
      try {
        await up(A); await liveWaits(A.p);
        await addNote(A.p, 'Spelling words');
        const X = await toChrome(A.p, hub);
        B = await cbook(browser, hub, server, errors, 'Room 20 Chromebook');
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await chanState(B.p)).state === 'live' && (await notesText(B.p)).includes('Spelling words'), 20000), 'DR-2: a second Chromebook has the board in Chrome');
        await turnOff(A.p);
        await B.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await chanState(B.p)).state === 'off', 15000), 'DR-2: Turn off, on every Chromebook');
        S = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(S.p, 'Morning work'); await linkFolder(S.p);
        await liveSwitch(S.p, false);   // (Live sync's switch off on the smartboard on a folder, so it pairs with a code)
        await pairLive(S, A);
        ok(await until(async () => (await notesText(A.p)).includes('Morning work'), 20000), 'DR-2: the Chromebook shares the smartboard’s board live');
        const L = await S.p.evaluate(() => window.__board21.link.sync.folder);
        // DR-2. The second Chromebook turns Board in Chrome on again, with the board it had there.
        await B.p.evaluate(() => window.__board21.chan.turnOn());
        ok(await until(async () => (hub.item('b21.b') || {}).id === X, 10000), 'DR-2: the board in Chrome is the one the Chromebook had');
        await A.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await chanState(A.p)).state === 'offer', 15000), 'DR-2: the Chromebook offers it, as any Chromebook with a board of its own does: ' + JSON.stringify(await chanState(A.p)));
        await sleep(3000);
        const a = await info(A.p);
        ok(a.folder === L && a.live === 'live' && (await notesText(A.p)).includes('Morning work'), 'DR-2: and keeps the board it shares live, with no tap: ' + JSON.stringify(a));
        // DR-5. Turn off, then Turn on, on the Chromebook that shares the smartboard's board live.
        await turnOff(A.p);
        await B.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await chanState(A.p)).state === 'off' && (await chanState(B.p)).state === 'off', 15000), 'DR-5: off again');
        await A.p.evaluate(() => window.__board21.chan.turnOn());
        ok(await until(async () => (hub.item('b21.b') || {}).id === L && (await chanState(A.p)).state === 'live', 15000), 'DR-5: Turn on puts the board it shares live in Chrome: ' + JSON.stringify([(hub.item('b21.b') || {}).id, L]));
        await sleep(2000);
        const a2 = await info(A.p);
        ok(a2.folder === L && a2.live === 'live', 'DR-5: and Live sync goes on: ' + JSON.stringify(a2));
        await addNote(S.p, 'After turn on');
        ok(await until(async () => (await notesText(A.p)).includes('After turn on'), 15000), 'DR-5: a change on the smartboard still reaches the Chromebook');
        await B.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await chanState(B.p)).state === 'offer', 15000), 'DR-5: the second Chromebook, with a board of its own, gets an offer');
        ok(!(await notesText(B.p)).includes('Morning work'), 'DR-5: and nothing of the smartboard’s board without a tap');
        noErrors();
      } finally { await A.close(); if (B) await B.close(); if (S) await S.c.close(); }
      // T3. Live first, with Chrome empty, then the Chromebook seeds Chrome: with the live board's id, and live sync goes on.
      const hub3 = chromeSync(), A3 = await cbook(browser, hub3, server, errors, 'the Chromebook');
      let S3 = null;
      try {
        await up(A3); await liveWaits(A3.p);
        await A3.p.evaluate(() => { window.__board21.chan.waits.fresh = 600000; });
        await addNote(A3.p, 'Spelling words');
        S3 = await liveDev(browser, 'the smartboard', errors, server);
        await pairLive(S3, A3);
        ok(!hub3.keys().length, 'T3: Chrome is empty while they pair');
        const L = await A3.p.evaluate(() => window.__board21.link.sync.folder);
        await A3.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        ok(await until(async () => (await chanState(A3.p)).state === 'live' && (hub3.item('b21.b') || {}).id === L, 15000), 'T3: Chrome gets the live board’s id: ' + JSON.stringify([(hub3.item('b21.b') || {}).id, L]));
        await sleep(2000);
        const a = await info(A3.p), s = await info(S3.p);
        ok(a.folder === L && s.folder === L && a.live === 'live' && s.live === 'live', 'T3: both keep the live board, and stay live: ' + JSON.stringify([a, s]));
        await addNote(S3.p, 'From the smartboard');
        ok(await until(async () => (await notesText(A3.p)).includes('From the smartboard'), 15000), 'T3: a note from the smartboard still reaches the Chromebook');
        await addNote(A3.p, 'From the Chromebook');
        ok(await until(async () => (await notesText(S3.p)).includes('From the Chromebook'), 15000), 'T3: and back');
        noErrors();
      } finally { await A3.close(); if (S3) await S3.c.close(); }
    }],

    ['Board in Chrome with Live sync: Chrome stops answering while live, and a Drive folder over Chrome, then Unlink (DR-3, DR-4, T4)', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] }), noErrors = () => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      // DR-3. Chrome's copy is the door, and the Helper stops answering. Live sync keeps going both ways.
      const hub = chromeSync(), A = await cbook(browser, hub, server, errors, 'the Chromebook');
      let S = null;
      try {
        await up(A); await liveWaits(A.p);
        await addNote(A.p, 'Spelling words');
        await toChrome(A.p, hub);
        S = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(S.p, 'Morning work');
        await liveSwitch(A.p, false);   // (Live sync's switch off on the Chromebook, so it pairs with a code)
        await pairLive(S, A);
        ok(await until(async () => (await notesText(S.p)).includes('Spelling words') && (await notesText(A.p)).includes('Morning work'), 20000), 'DR-3: live sync on Chrome’s door');
        const run = A.store.run, devA = await A.p.evaluate(() => window.__board21.link.dev());
        A.store.run = () => new Promise(() => {});
        await addNote(S.p, 'Lunch count');
        ok(await until(async () => (await notesText(A.p)).includes('Lunch count'), 12000), 'DR-3: while Chrome isn’t answering, the smartboard’s change still reaches the Chromebook: ' + JSON.stringify(await info(A.p)));
        await addNote(S.p, 'Recess');
        ok(await until(async () => (await notesText(A.p)).includes('Recess'), 6000), 'DR-3: and the next one, at once');
        await addNote(A.p, 'From the Chromebook');
        ok(await until(async () => (await notesText(S.p)).includes('From the Chromebook'), 12000), 'DR-3: and the Chromebook’s reaches the smartboard');
        A.store.run = run;
        ok(await until(async () => /Recess/.test((await hub.text(devA)) || ''), 30000), 'DR-3: once Chrome answers again, it catches up');
        noErrors();
      } finally { await A.close(); if (S) await S.c.close(); }
      // T4 and DR-4. A Chromebook in Chrome links a Drive folder, syncs live, then unlinks.
      const hub2 = chromeSync(), D = await cbook(browser, hub2, server, errors, 'the laptop', { drive: true });
      let P = null;
      try {
        await up(D); await liveWaits(D.p);
        await addNote(D.p, 'Field trip');
        const X = await toChrome(D.p, hub2);
        await linkFolder(D.p);
        await sleep(2000);
        ok(await D.p.evaluate(() => { const L = window.__board21.link; return !!L.dir && L.door() === L.dir && L.ready(); }), 'T4: with a Drive folder over Chrome, the door is the folder');
        const before = JSON.stringify(hub2.keys().map(k => [k, hub2.item(k)]));
        await addNote(D.p, 'Typed on Board Sync');
        await sleep(4000);
        ok(JSON.stringify(hub2.keys().map(k => [k, hub2.item(k)])) === before, 'T4: and Chrome’s items stay as they were while Board Sync runs');
        P = await liveDev(browser, 'the smartboard', errors, server);
        await addNote(P.p, 'Book club');
        await liveSwitch(D.p, false);   // (Live sync's switch off on the laptop on a folder, so it pairs with a code)
        await pairLive(P, D);
        ok(await until(async () => (await notesText(P.p)).includes('Field trip') && (await notesText(D.p)).includes('Book club'), 20000), 'T4: Live sync works on the folder');
        await D.p.evaluate(() => window.__board21.link.unlink());
        await addNote(P.p, 'After unlink');
        ok(await until(async () => (await notesText(D.p)).includes('After unlink'), 15000), 'DR-4: after Unlink, the smartboard’s change still reaches the laptop: ' + JSON.stringify(await info(D.p)));
        await addNote(D.p, 'Laptop after unlink');
        ok(await until(async () => (await notesText(P.p)).includes('Laptop after unlink'), 15000), 'DR-4: and the laptop’s reaches the smartboard');
        await sleep(2000);
        // (R7: the folder gave it another board. That's its board after Unlink, and no other device has one in Chrome, so it goes there.)
        const Y = (await info(D.p)).folder;
        await until(async () => { const i = await chromeIds(hub2); return i.b === Y && i.files.length === 1 && i.files[0] === Y; }, 20000);
        const ids = await chromeIds(hub2);
        ok(Y !== X && ids.b === Y && ids.files.length === 1 && ids.files[0] === Y, 'DR-4: Chrome has the board it kept, and nothing of the one before: ' + JSON.stringify([X, Y, ids]));
        ok((await info(P.p)).folder === Y && (await info(P.p)).live === 'live', 'DR-4: and Live sync goes on: ' + JSON.stringify(await info(P.p)));
        noErrors();
      } finally { await D.close(); if (P) await P.c.close(); }
    }],

    // Photos and pictures are each device's own in Chrome, and Live sync brings them to the other device all the same.
    ['Board in Chrome with Live sync: photos and pictures reach the live device, and never Chrome', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE'] }), hub = chromeSync(), A = await cbook(browser, hub, server, errors, 'the Chromebook');
      const photo = p => p.evaluate(() => (window.__board21.state.media.get('background') || {}).name || ''), pic = p => p.evaluate(() => Array.from(window.__board21.state.data.values()).some(d => d && d.picture && /^data:image/.test(JSON.stringify(d.picture).match(/data:image[^"]{0,40}/) || '')));
      const addPhoto = async (d, name) => { await d.p.setInputFiles('#photo-input', { name, mimeType: 'image/jpeg', buffer: await drawPic(d.p, 900, 600, 'image/jpeg') }); await until(async () => await photo(d.p) === name); };
      const inChrome = async () => { const out = []; for (const k of hub.heads()) out.push(await hub.text(k.slice(6)) || ''); return out; };
      let S = null, B = null;
      try {
        await up(A); await liveWaits(A.p);
        await addNote(A.p, 'Spelling words');
        await addWin(A.p, 'youtube-player', { fonts: false });
        await picOpen(A.p, picFile('Class.jpg', await drawPic(A.p, 160, 120, 'image/jpeg'), 'image/jpeg'));
        await addPhoto(A, 'Beach.jpg');
        await toChrome(A.p, hub);
        S = await liveDev(browser, 'the smartboard', errors, server);   // (blank: it takes the Chromebook's board)
        await liveSwitch(A.p, false);   // (Live sync's switch off on the Chromebook, so it pairs with a code)
        await pairLive(S, A);
        ok(await until(async () => await photo(S.p) === 'Beach.jpg' && await pic(S.p), 20000), 'the smartboard gets the page’s photo and the Player’s picture, live: ' + JSON.stringify([await photo(S.p), await pic(S.p)]));
        // A second Chromebook takes the board from Chrome, with neither. Both live devices keep theirs.
        B = await cbook(browser, hub, server, errors, 'Room 20 Chromebook');
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        ok(await until(async () => (await notesText(B.p)).includes('Spelling words'), 20000), 'a second Chromebook takes the board from Chrome');
        await addNote(B.p, 'From Room 20');
        ok(await until(async () => (await notesText(S.p)).includes('From Room 20'), 30000), 'its note reaches the smartboard');
        await sleep(2000);
        ok(await photo(B.p) === '' && await photo(A.p) === 'Beach.jpg' && await photo(S.p) === 'Beach.jpg' && await pic(A.p) && await pic(S.p), 'it has no photo, and takes none away: ' + JSON.stringify([await photo(A.p), await photo(S.p), await photo(B.p)]));
        // Another photo on the smartboard shows on the Chromebook it's live with. Chrome hears of none.
        await addPhoto(S, 'Forest.jpg');
        ok(await until(async () => await photo(A.p) === 'Forest.jpg', 20000), 'a photo added on the smartboard shows on the Chromebook: ' + JSON.stringify(await photo(A.p)));
        await addNote(A.p, 'After the photo');
        await until(async () => (await inChrome()).some(t => /After the photo/.test(t)), 20000);
        const all = await inChrome();
        ok(all.some(t => /After the photo/.test(t)) && !all.some(t => /data:(image|application)|Beach|Forest/.test(t)), 'no file in Chrome holds or names a photo, nor holds a picture');
        ok(await photo(B.p) === '', 'and the second Chromebook still has none');
        ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      } finally { await A.close(); if (B) await B.close(); if (S) await S.c.close(); }
    }],

    // The teacher's own images, in all five widgets that take them, and Mine. In Chrome a window's version is the same with
    // them or without, so the live device's file brings them as no change of anyone's.
    ['Board in Chrome with Live sync: the teacher’s own images come over live, once, and stay after. Chrome’s text never has one', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE'] }), hub = chromeSync(), IDS = ['todo', 'this-or-that', 'first-then-board', 'task-timer', 'mini-browser'];
      const A = await cbook(browser, hub, server, errors, 'the laptop'), B = await cbook(browser, hub, server, errors, 'Room 20 Chromebook');
      const photo = p => p.evaluate(() => (window.__board21.state.media.get('background') || {}).name || '');
      const looks = async (n = 4) => { for (let i = 0; i < n; i++) { for (const d of [A, B]) await d.p.evaluate(() => window.__board21.chan.look()); await sleep(700); } };   // (a round after each look)
      const texts = async () => { const out = []; for (const k of hub.heads()) out.push(await hub.text(k.slice(6)) || ''); return out; };
      try {
        await up(A); await liveWaits(A.p);
        await addNote(A.p, 'Spelling words');
        // Two images of the teacher's own: a small one, and one big enough to be asked for by its name.
        const url = async (w, h, o) => 'data:image/png;base64,' + (await drawPic(A.p, w, h, 'image/png', o)).toString('base64'), src = [await url(120, 80), await url(200, 160, { noise: 255 })];
        const id = []; for (const [i, s] of src.entries()) id.push(await A.p.evaluate(([s, n]) => window.__board21.images.add(s, n), [s, ['Goat', 'Bus'][i]]));
        ok(src[0].length < 32768 && src[1].length > 32768, `one image is small, and one goes by its name (${src.map(s => s.length)})`);
        const pics = (...n) => ({ b21pics: Object.fromEntries(n.map(i => [id[i].slice(4), src[i]]).sort()) }), setup = { idea: 'pets', question: null, a: { word: 'Goats', emoji: id[0], picked: true }, b: { word: 'Buses', emoji: id[1], picked: true } };
        const card = (key, label, icon) => ({ id: key, label, icon, category: 'Mine' });
        const made = {
          todo: [Object.assign({ title: '', items: [{ id: 'a', name: 'Feed Mr. Goat', emoji: id[0], done: false }, { id: 'b', name: 'Bus lists', emoji: id[1], done: false }] }, pics(0, 1))],
          'this-or-that': [Object.assign({ a: 0, b: 0, setup, undo: [] }, pics(0, 1)), Object.assign({}, setup, pics(0, 1))],
          'first-then-board': [Object.assign({ first: card('mine-aaaa1111', 'Goat pen', id[0]), then: { id: 'free-play', label: 'Free choice', icon: '🧩', category: 'Reward' }, firstDone: false, thenDone: false, undo: [], day: null, recent: [], pairs: [], mine: [{ key: 'mine-aaaa1111', name: 'Goat pen', emoji: id[0] }] }, pics(0))],
          'task-timer': [Object.assign({ totalMode: 'sum', totalMinutes: 60, tasks: [{ emoji: id[1], name: 'Bus talk', minutes: 20, color: '#4f8ef7' }], activeIndex: 0, secondsLeft: 1200, running: false, endsAt: null, alarm: false }, pics(1))],
          'mini-browser': [Object.assign({ bookmarks: [{ id: 'a0', url: 'https://example.org/0', name: 'Goat farm', emoji: id[0] }], url: '', view: null }, pics(0))]
        };
        const ik = {}; for (const w of IDS) { ik[w] = await addWin(A.p, w, { fonts: false }); await setWin(A.p, ik[w], ...made[w]); }
        await addWin(A.p, 'youtube-player', { fonts: false }); await picOpen(A.p, picFile('Class.jpg', await drawPic(A.p, 160, 120, 'image/jpeg'), 'image/jpeg'));
        await A.p.setInputFiles('#photo-input', { name: 'Beach.jpg', mimeType: 'image/jpeg', buffer: await drawPic(A.p, 900, 600, 'image/jpeg') }); await until(async () => await photo(A.p) === 'Beach.jpg');
        await toChrome(A.p, hub);
        await liveSwitch(A.p, false);   // (Live sync's switch off, so they pair with a code, once the board has gone through Chrome alone)
        const a = await A.p.evaluate(() => window.__board21.link.dev());
        await until(async () => /Goat farm/.test(await hub.text(a) || ''), 20000);
        await up(B, { welcome: true }); await liveWaits(B.p);
        await until(async () => (await B.p.evaluate(() => window.__board21.state.wins.size)) >= IDS.length + 1 && JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)), 20000); await looks();
        // What a device keeps of them: each content and settings that names an image, with how many it has of those it names. And the Player's picture, and Mine.
        const kept = p => p.evaluate(async id => {
          const all = (await window.__board21.store.getAll()).filter(r => r.value), out = {};
          for (const r of all) { const m = /^(data|conf):\d+:([^:]+):/.exec(r.key); if (!m) continue; const { b21pics, ...rest } = r.value, names = id.filter(x => JSON.stringify(rest).includes(x)); if (names.length) out[m[1] + ' ' + m[2]] = names.filter(x => (b21pics || {})[x.slice(4)]).length + ' of ' + names.length; }
          return { out, player: all.some(r => /^data:\d+:youtube-player/.test(r.key) && /data:image/.test(JSON.stringify(r.value))), mine: all.filter(r => /^pin:my-image/.test(r.key)).map(r => r.value.name).sort().join() };
        }, id);
        const full = { 'data first-then-board': '1 of 1', 'data mini-browser': '1 of 1', 'data task-timer': '1 of 1', 'data this-or-that': '2 of 2', 'data todo': '2 of 2', 'conf this-or-that': '2 of 2' }, isFull = k => Object.entries(full).every(([n, v]) => k.out[n] === v) && k.player && k.mine === 'Bus,Goat';
        const before = await kept(B.p), vers = p => p.evaluate(async () => { const L = (await window.__board21.store.getAll()).filter(r => /^link:mine-/.test(r.key)), out = {}; for (const r of L) for (const [w, mw] of Object.entries(r.value.w || {})) out[w] = JSON.stringify([mw.p.data, mw.p.conf].map(E => E && [E.h, E.v])); return out; });
        const v0 = await vers(B.p), named = Object.keys(v0).filter(w => IDS.some(x => w.startsWith(x + '@')));
        ok(Object.keys(full).every(n => /^0 of/.test(before.out[n])) && !before.player && !before.mine && !await photo(B.p), 'through Chrome alone, the second Chromebook has the words and none of the images: ' + JSON.stringify(before));
        // ---- Live.
        await liveSwitch(B.p, false);
        await pairLive(A, B);
        ok(await until(async () => isFull(await kept(B.p)) && await photo(B.p) === 'Beach.jpg', 20000), 'live, it has every image, in content and settings, the Player’s picture, the page’s photo, and Mine: ' + JSON.stringify([await kept(B.p), await photo(B.p)]));
        const list = await B.p.evaluate(() => Array.from(window.__board21.state.wins.keys()).find(k => k.startsWith('todo:')));
        const shown = () => frameNamed(B.p, list).evaluate(src => src.map(s => [...document.querySelectorAll('img, svg image')].some(i => (i.getAttribute('src') || i.getAttribute('href')) === s && i.getClientRects().length && i.naturalWidth !== 0)).join(), src);
        ok(await until(async () => await shown() === 'true,true', 8000), 'and its To Do shows them at once: ' + await shown());
        const v1 = await vers(B.p);
        ok(named.length === IDS.length && named.every(w => v1[w] === v0[w]) && await B.p.evaluate(() => window.__board21.link.sync.bare === true), 'each window is the same version, with the same fingerprint: ' + JSON.stringify(named.filter(w => v1[w] !== v0[w])));
        // They settle: nobody writes, sends, or runs a merge that changes a record.
        await sleep(6000);   // (each answers what came once changes rest, and writes its file for Chrome)
        const count = async () => JSON.stringify([await Promise.all([A, B].map(d => d.p.evaluate(async () => [window.__board21.live.stats.sent, (await window.__board21.store.getAll()).filter(r => /^(board|inst|data|conf|pin|pdata|pconf|media):/.test(r.key)).map(r => r.rev)]))), hub.keys().map(k => (hub.item(k) || {}).t || 0)]);
        const c0 = await count(); await looks(6);
        ok(await count() === c0, 'then nobody writes again, sends again, or writes to Chrome');
        const t1 = await texts();
        ok(t1.length === 2 && t1.every(t => /Goat farm/.test(t) && !/data:(image|application)|b21pics|Beach|my-image/.test(t) && JSON.parse(t).sync.v === 6), 'no file in Chrome holds an image, names one from Mine, or names the photo: ' + JSON.stringify(t1.map(t => (t.match(/.{30}(data:|b21pics|Beach|my-image).{20}/) || [''])[0])));
        // An item with an image changed on the second one, and one with a new image added there.
        const kb = list, added = 'data:image/png;base64,' + (await drawPic(B.p, 90, 90, 'image/png')).toString('base64'), h3 = await B.p.evaluate(s => window.__board21.images.idOf(s), added);
        await B.p.evaluate(async ([k, s, h]) => { const W = window.__board21, v = JSON.parse(JSON.stringify(W.state.data.get(k))); v.items[0].done = true; v.items.push({ id: 'c', name: 'Pack up', emoji: h, done: false }); v.b21pics[h.slice(4)] = s; W.state.data.set(k, v); await W.writer.put(`data:${W.state.boardId}:${k}`, 'data', v); }, [kb, added, h3]);
        const todo = (p, k) => p.evaluate(k => { const v = window.__board21.state.data.get(k) || { items: [] }; return v.items.map(x => x.name + (x.done ? ' done' : '') + ((v.b21pics || {})[String(x.emoji).slice(4)] ? '' : ' without')).join(); }, k), want = 'Feed Mr. Goat done,Bus lists,Pack up';
        ok(await until(async () => await todo(A.p, ik.todo) === want, 15000), 'a change and a new image on one show on the other, each with its image: ' + JSON.stringify(await todo(A.p, ik.todo)));
        // ---- It ends. Everything stays, and an edit after goes through Chrome alone.
        await sleep(1500);   // (each answers what came once changes rest)
        const stop = A.p.evaluate(() => window.__board21.live.stop()); await A.p.locator('#modal.open .modal-actions .btn', { hasText: 'Stop' }).click(); await stop;
        ok(await until(async () => await A.p.evaluate(() => window.__board21.live.state === 'off') && await B.p.evaluate(() => window.__board21.live.state === 'off'), 8000), 'Stop ends it on both');
        await A.p.evaluate(async k => { const W = window.__board21, v = JSON.parse(JSON.stringify(W.state.data.get(k))); v.items[1].done = true; W.state.data.set(k, v); await W.writer.put(`data:${W.state.boardId}:${k}`, 'data', v); }, ik.todo);
        ok(await until(async () => { await looks(1); return /^Feed Mr\. Goat done,Bus lists done,Pack up$/.test(await todo(B.p, kb)); }, 40000), 'an edit after goes through Chrome alone, and every image stays: ' + JSON.stringify(await todo(B.p, kb)));
        await looks();
        const end = await kept(B.p), t2 = await texts();
        ok(end.out['data todo'] === '2 of 2' && end.out['conf this-or-that'] === '2 of 2' && end.player && await photo(B.p) === 'Beach.jpg' && isFull(await kept(A.p)) && t2.every(t => !/data:(image|application)|b21pics|Beach|my-image/.test(t)), 'both keep every image and the photo, and Chrome still has none: ' + JSON.stringify([end, await photo(B.p)]));
        ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome with Live sync: it refuses a board in Chrome and another on Board Sync, and both devices say why (T1, T2)', async browser => {
      const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] }), hub = chromeSync();
      const cardText = async p => (await p.locator('#live-card.open').count()) ? (await p.locator('#live-card .lv-card').innerText()).replace(/\s+/g, ' ').trim() : '';
      const want = 'These sync different boards. Pick the same Board Sync folder on both.';
      for (const order of ['the smartboard shows the code', 'the Chromebook shows the code']) {
        const A = await cbook(browser, hub, server, errors, 'the Chromebook');
        let S = null;
        try {
          await up(A); await liveWaits(A.p);
          await addNote(A.p, 'Spelling words');
          const X = await toChrome(A.p, hub);
          S = await liveDev(browser, 'the smartboard', errors, server);
          await addNote(S.p, 'Book club'); await linkFolder(S.p);
          const Y = await S.p.evaluate(() => window.__board21.link.sync.folder);
          const [host, guest] = order.startsWith('the smartboard') ? [S, A] : [A, S];
          for (const d of [S, A]) await liveSwitch(d.p, false);   // (Live sync's switch off on both, so they pair with a code)
          await pairLive(host, guest, { wait: false });
          ok(await until(async () => (await cardText(guest.p)).includes(want), 10000), `T2, ${order}: the device that typed the code says why: ${await cardText(guest.p)}`);
          ok(await until(async () => (await cardText(host.p)).includes(want), 10000), `T1, ${order}: the device that showed the code says why too: ${await cardText(host.p)}`);
          const st = [await A.p.evaluate(() => window.__board21.live.state), await S.p.evaluate(() => window.__board21.live.state)];
          const got = [await A.p.evaluate(() => window.__board21.live.stats.got), await S.p.evaluate(() => window.__board21.live.stats.got)];
          ok(!st.includes('live') && got[0] === 0 && got[1] === 0, `T2, ${order}: neither is live, and nothing crossed: ${JSON.stringify([st, got])}`);
          ok((await chanState(A.p)).board === X && (hub.item('b21.b') || {}).id === X && await S.p.evaluate(() => window.__board21.link.sync.folder) === Y, `T2, ${order}: each keeps its board`);
        } finally { await A.close(); if (S) await S.c.close(); }
      }
      ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    }]
  ];
};
