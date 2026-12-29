// Board in Chrome (the labs-chrome experiment): the board kept in Chrome Sync through the 21Board Helper, so it opens
// on any school Chromebook the teacher signs in to. These run the Helper's real bridge.js and store.js against a fake
// Chrome Sync (tests/lib.js chromeSync and helperDevice). Checks of r-chrome/design.md 5.3 and 5.4, step 1a.
'use strict';
module.exports = T => {
  const { ok, BASE, boardUp, openSettings, addWin, addNote, typeNote, notesText, chromeSync, helperDevice, chanWaits, chanState, eventually, syncWaits, linkFolder, matchServer, liveDev, liveWaits, pairLive, liveSwitch } = T;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const CROS = 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36';
  const about = async p => { await openSettings(p, ['about']); const t = await p.locator('#settings .about').innerText(); await p.keyboard.press('Escape'); await sleep(300); return t; };
  const chanText = async p => { await openSettings(p); return p.locator('#settings [data-sec="chan"]').innerText({ timeout: 2000 }).catch(() => ''); };
  const closeSettings = async p => { await p.keyboard.press('Escape'); await sleep(300); };
  const toasts = p => p.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map(t => t.innerText).join(' | '));
  const uids = p => p.evaluate(() => window.__board21.pages.ids().map(b => (window.__board21.pages.info.get(b) || {}).uid).filter(Boolean).sort());
  // A board on a device with the Helper, up and ready, with Board Sync's and Board in Chrome's waits shortened.
  async function up(d, { welcome = false } = {}) {
    await d.p.goto(BASE);
    await boardUp(d.p, { fonts: false, welcome });
    await syncWaits(d.p);
    await chanWaits(d.p);
  }
  const until = (fn, ms = 15000) => eventually(fn, ms);
  // ---- for the review entries at the end (Board in Chrome with Live sync on labs)
  // A Chromebook with the Helper, its socket to 21Cast's matching service answered by the stand-in.
  const cbook = async (browser, hub, server, errors, label, opts = {}) => {
    const d = await helperDevice(browser, hub, Object.assign({ ua: CROS }, opts));
    await d.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, label));
    d.p.on('pageerror', e => errors.push(label + ': ' + e.message));
    return d;
  };
  // The board on p goes to Chrome (it seeds) and is applied there. Returns its id.
  const toChrome = async (p, hub) => {
    await p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
    await until(async () => (await chanState(p)).state === 'live' && hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
    const X = (await chanState(p)).board;
    await until(async () => (await p.evaluate(() => (window.__board21.link.sync || {}).folder)) === X, 20000);
    return X;
  };
  // Where a device's rounds go, its board, Live sync, and Board in Chrome.
  const info = p => p.evaluate(() => {
    const W = window.__board21, L = W.link, V = W.live, d = L.door(), s = L.sync || {};
    return { door: d && d === L.dir ? 'drive' : d === W.channelDir ? 'chrome' : d && d === V.door() ? 'live' : d ? '?' : null, live: V.state,
      mode: s.mode || null, want: s.want || null, folder: s.folder || null, chan: W.chan.rec().state };
  });
  // Settings › Board in Chrome › Turn off, answered.
  const turnOff = async p => {
    const done = p.evaluate(() => window.__board21.chan.turnOff());
    await p.locator('#modal.open .modal-actions .btn', { hasText: 'Turn off' }).click();
    await done;
  };
  // The board id in each device file in Chrome, and b21.b's.
  const chromeIds = async hub => {
    const out = [];
    for (const k of hub.keys().filter(x => /^b21\.h\./.test(x))) { const t = await hub.text(k.slice(6)); if (t) out.push(JSON.parse(t).sync.folder); }
    return { b: (hub.item('b21.b') || {}).id || null, files: out };
  };

  return [
    ['Board in Chrome: no Helper, kiosk, About, and the Chromebook words (stage 0, checks 1 and 31)', async browser => {
      const hub = chromeSync();
      // 1. No Helper: no section, no line, the same About line.
      const none = await helperDevice(browser, hub, { helper: false });
      try {
        await up(none);
        const a = await about(none.p);
        ok(/Your work is stored only on this device\./.test(a) && !/Helper/.test(a), '1: without the Helper, About is as today: ' + JSON.stringify(a));
        await openSettings(none.p);
        ok(!await none.p.locator('#settings [data-sec="chan"]').count(), '1: without the Helper, no Board in Chrome section');
        await closeSettings(none.p);
      } finally { await none.close(); }
      // 1. Kiosk mode: no hello.
      const kiosk = await helperDevice(browser, hub);
      try {
        await kiosk.p.goto(BASE + '?kiosk=yes');
        await boardUp(kiosk.p, { fonts: false });
        await sleep(1500);
        ok(kiosk.asks.length === 0, '1: no hello in kiosk mode: ' + JSON.stringify(kiosk.asks));
      } finally { await kiosk.close(); }
      // Stage 0: About names the Helper; a plain board says hello and lists, and writes nothing yet.
      const d = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(d);
        await until(async () => d.asks.includes('hello'));
        ok(d.asks.includes('hello'), 'H2: the board says hello');
        const a = await about(d.p);
        ok(/21Board Helper 1\.2\.0/.test(a), 'H2: About shows "21Board Helper 1.2.0": ' + JSON.stringify(a));
        ok(hub.keys().length === 0, 'R3: a blank board writes nothing to Chrome: ' + JSON.stringify(hub.keys()));
        // 31. A Chromebook says Chromebook.
        const t = await chanText(d.p);
        ok(/Board in Chrome/i.test(t) && /Chromebook/.test(t), '31: on a Chromebook, its words say Chromebook: ' + JSON.stringify(t));
        await closeSettings(d.p);
      } finally { await d.close(); }
      const pc = await helperDevice(browser, hub);
      try {
        await up(pc);
        await until(async () => pc.asks.includes('hello'));
        const t = await chanText(pc.p);
        ok(/computer/.test(t) && !/this Chromebook/.test(t), '31: elsewhere, its words say computer: ' + JSON.stringify(t));
        await closeSettings(pc.p);
      } finally { await pc.close(); }
    }],

    ['Board in Chrome: the first device seeds, a new device takes at 0 taps, and edits go both ways (checks 2, 3, 6, 8, 25, 28)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(A);
        // 6. The guard: nothing for a blank board; a board with a note seeds once the guard passes.
        await sleep(2000);
        ok(hub.keys().length === 0, '6: a blank board never seeds');
        await A.p.evaluate(() => window.__board21.chan.waits.fresh = 60000);
        const ikA = await addNote(A.p, 'Spelling words');
        await sleep(2500);
        ok(!hub.keys().includes('b21.b'), '6: within the guard, nothing is written: ' + JSON.stringify(hub.keys()));
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 1000; window.__board21.chan.look(); });
        await until(async () => hub.keys().includes('b21.b') && hub.keys().some(k => /^b21\.h\./.test(k)));
        ok(hub.keys().includes('b21.b'), 'R4: past the guard, the first device seeds b21.b');
        const sA = await chanState(A.p);
        ok(sA.state === 'live' && sA.board && hub.item('b21.b').id === sA.board, 'R4: it is live, on its own board id: ' + JSON.stringify(sA));
        await until(async () => /Your board now opens on any school Chromebook\./.test(await toasts(A.p)));
        ok(/Your board now opens on any school Chromebook\./.test(await toasts(A.p)), 'the first-time message');
        // 25. Device things never travel.
        const head = hub.keys().find(k => /^b21\.h\./.test(k));
        const text = await hub.text(head.slice(6));
        ok(text && /"format":"21board"/.test(text.replace(/\s/g, '')), '25: the Chrome text is a device file');
        ok(text && !/"(locked|welcome|lastBackupAt|activeBoard|devMode)"/.test(text), '25: no device things in the Chrome text');
        ok(text && !/data:image/.test(text), '17: no data:image in the Chrome text');
        // 2. A brand-new device takes at 0 taps, with the welcome showing "Looking for your board…" first.
        hub.held = true;
        await up(B, { welcome: true });
        await until(async () => B.p.evaluate(() => /Looking for your board…/.test((document.getElementById('welcome') || {}).innerText || '')), 6000);
        ok(await B.p.evaluate(() => /Looking for your board…/.test((document.getElementById('welcome') || {}).innerText || '')), '3: the welcome says "Looking for your board…"');
        hub.release();
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words'), 20000);
        ok((await notesText(B.p)).includes('Spelling words'), '2: the new device has the board, 0 taps');
        // (the page B showed before goes at the round after the take, as with Board Sync)
        await until(async () => JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)));
        ok(JSON.stringify(await uids(B.p)) === JSON.stringify(await uids(A.p)), '2: the same page uids: ' + JSON.stringify([await uids(B.p), await uids(A.p)]));
        ok(await B.p.evaluate(() => window.__board21.state.settings.welcome) === 'seeded', '3: welcome is seeded');
        ok(await B.p.evaluate(() => !document.body.classList.contains('welcoming')), '3: the welcome has gone');
        await until(async () => /Your board is here\./.test(await toasts(B.p)));
        ok(/Your board is here\./.test(await toasts(B.p)), '2: "Your board is here."');
        ok((await chanState(B.p)).state === 'live', '2: the new device is live');
        // 8. Live: an edit on A shows on B, and back.
        await typeNote(A.p, ikA, 'Spelling words and math');
        await until(async () => (await notesText(B.p)).includes('Spelling words and math'), 20000);
        ok((await notesText(B.p)).includes('Spelling words and math'), '8: an edit on A shows on B');
        await addNote(B.p, 'From the panel');
        await until(async () => (await notesText(A.p)).includes('From the panel'), 20000);
        ok((await notesText(A.p)).includes('From the panel'), '8: a note added on B shows on A');
        // 28. scan's contract: a head whose name isn't a device file's is skipped.
        await hub.area.set({ 'b21.h.zzzzzzzzzzzz': Object.assign({}, hub.item(head), { n: 'notes.txt' }) });
        await sleep(1500);
        ok(await A.p.evaluate(() => !Array.from(window.__board21.link.files.keys()).includes('notes.txt')), '28: a head named outside LINK_FILE_RE is skipped');
        // 27. Not a backup.
        ok(await A.p.evaluate(() => !window.__board21.state.settings.lastBackupAt), '27: a Chrome write is not a backup');
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome: the offer, Turn off and on, IT paused, Erase everything, and the promise line (checks 10, 18, 20, 22, 26)', async browser => {
      const hub = chromeSync();
      // (A Chromebook names itself after the location IT set for it: review T2)
      const A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), C = await helperDevice(browser, hub, { ua: CROS, late: true });
      try {
        await up(A);
        await addNote(A.p, 'From the laptop');
        await A.p.evaluate(() => window.__board21.chan.look());
        await until(async () => hub.keys().includes('b21.b') && hub.keys().some(k => /^b21\.h\./.test(k)));
        // About and Erase on a live device.
        const a = await about(A.p);
        ok(/Your work is stored only on your devices and in your school Google account\./.test(a), '26: About on a live device has the promise line: ' + JSON.stringify(a));
        // 10. A device with pages of its own: the offer.
        await C.p.goto(BASE);
        await boardUp(C.p, { fonts: false });
        await addNote(C.p, 'Mine here');
        await syncWaits(C.p); await chanWaits(C.p);
        await C.arrive();   // (the Helper arrives on a device that has pages of its own)
        await until(async () => C.asks.includes('list'));
        await until(async () => (await chanState(C.p)).state === 'offer');
        ok((await chanState(C.p)).state === 'offer', '10: a device with its own pages gets the offer');
        ok((await notesText(C.p)).includes('Mine here') && !(await notesText(C.p)).includes('From the laptop'), '10: nothing taken without a tap');
        await until(async () => /Your board from Room 112 is ready\./.test(await toasts(C.p)));
        ok(/Your board from Room 112 is ready\./.test(await toasts(C.p)), '10: the message once');
        const t = await chanText(C.p);
        ok(/Your board from Room 112 is ready/.test(t), '10: Settings keeps the offer: ' + JSON.stringify(t));
        await C.p.click('#settings [data-act="chan-show"]');
        await C.p.waitForSelector('#modal', { state: 'visible' });
        const dlg = await C.p.locator('#modal').innerText();
        ok(/Your board from Room 112 is ready/.test(dlg) && /This Chromebook has pages of its own\./.test(dlg), '10: its dialog: ' + JSON.stringify(dlg));
        // (the label the round gives Board history, read as the round passes it, as board-sync-merge.js does)
        await C.p.evaluate(() => { const H = window.__board21.history, bm = H.beforeMerge.bind(H); window.__labels = []; H.beforeMerge = function (pages, label, hist) { window.__labels.push(label); return bm(pages, label, hist); }; });
        await C.p.click('#modal button:has-text("Use Room 112’s board")');
        await until(async () => (await notesText(C.p)).includes('From the laptop'), 20000);
        ok((await notesText(C.p)).includes('From the laptop'), '10: Use: Room 112’s board is here');
        ok((await chanState(C.p)).state === 'live', '10: and the device is live');
        await until(async () => (await C.p.evaluate(() => window.__labels)).length > 0, 10000);   // (the page shown then goes at the round after)
        const hist = (await C.p.evaluate(() => window.__labels)).join(' | ');
        ok(/Before your board from Room 112/.test(hist), '10: a Board history version first: ' + JSON.stringify(hist));
        // 22. Erase everything's dialog line.
        await openSettings(A.p, ['advanced']);
        await A.p.click('#settings [data-act="erase"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        ok(/The copy in Chrome stays\./.test(await A.p.locator('#modal').innerText()), '22: Erase everything says "The copy in Chrome stays."');
        await A.p.keyboard.press('Escape'); await sleep(300); await closeSettings(A.p);
        // 18. Turn off: b21.off and nothing else; the others stop and keep their boards.
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-off"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        ok(/Turn off Board in Chrome\?/.test(await A.p.locator('#modal').innerText()), '18: the Turn off dialog');
        await A.p.click('#modal button:has-text("Turn off")');
        await until(async () => JSON.stringify(hub.keys()) === '["b21.off"]');
        ok(JSON.stringify(hub.keys()) === '["b21.off"]', '18: Turn off leaves only b21.off: ' + JSON.stringify(hub.keys()));
        await until(async () => (await chanState(C.p)).state === 'off');
        ok((await chanState(C.p)).state === 'off' && (await notesText(C.p)).includes('From the laptop'), '18: the other device stops and keeps its board');
        ok(/Board in Chrome is off on all your Chromebooks\./.test(await toasts(A.p)), '18: "Board in Chrome is off on all your Chromebooks."');
        await closeSettings(A.p);
        const off = await chanText(A.p);
        ok(/Off on all your Chromebooks/.test(off), '18: Settings says off: ' + JSON.stringify(off));
        ok(/Your work is stored only on this device\./.test(await about(A.p)), '26: off, About is as today');
        // Turn on: carry, no doubled pages.
        const pagesBefore = (await uids(A.p)).length;
        await chanText(A.p);
        await A.p.click('#settings [data-act="chan-on"]');
        await until(async () => hub.keys().includes('b21.b') && !hub.keys().includes('b21.off') && hub.keys().some(k => /^b21\.h\./.test(k)));
        ok(!hub.keys().includes('b21.off') && hub.keys().includes('b21.b'), '18: Turn on seeds again');
        ok((await chanState(A.p)).state === 'live' && (await uids(A.p)).length === pagesBefore, '18: carry, no doubled pages');
        await closeSettings(A.p);
        // 20. IT paused: nothing read or written, and Settings says so.
        await hub.setPolicy({ boardInChrome: false });
        await sleep(800);
        const before = hub.keys().join();
        await addNote(A.p, 'While paused');
        await sleep(2500);
        ok(hub.keys().join() === before, '20: paused, nothing is written');
        const ps = await chanText(A.p);
        ok(/Your school turned this off/.test(ps) && /Boards stay on every device\./.test(ps), '20: Settings says paused: ' + JSON.stringify(ps));
        await closeSettings(A.p);
        ok((await notesText(A.p)).includes('While paused'), '20: the board stays');
      } finally { await A.close(); await C.close(); }
    }],

    ['Board in Chrome: a file still arriving, two devices seed at once, everything gone with no off, and its own file kept (checks 4, 9, 19, 29)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      const heads = () => hub.keys().filter(k => /^b21\.h\./.test(k));
      let D = null;
      try {
        // 9. Two devices with boards of their own seed at once: one b21.b wins, the other stops, removes its items, and offers.
        await up(A); await up(B);
        await addNote(A.p, 'Seed from A');
        await addNote(B.p, 'Seed from B');
        await Promise.all([A, B].map(d => d.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); })));
        await until(async () => { const s = [await chanState(A.p), await chanState(B.p)]; return s.some(x => x.state === 'live') && s.some(x => x.state === 'offer'); }, 20000);
        const sA = await chanState(A.p), sB = await chanState(B.p);
        const win = sA.state === 'live' ? A : B, lose = win === A ? B : A, sw = win === A ? sA : sB, sl = win === A ? sB : sA;
        ok(sw.state === 'live' && sl.state === 'offer', '9: one seed wins, the other offers: ' + JSON.stringify([sA, sB, hub.item('b21.b')]));
        ok(hub.item('b21.b').id === sw.board && sl.board === sw.board, '9: one b21.b, and the other offers that board: ' + JSON.stringify([hub.item('b21.b'), sl.board]));
        const loseDev = await lose.p.evaluate(() => window.__board21.link.dev());
        await until(async () => !hub.keys().includes('b21.h.' + loseDev));
        ok(!hub.keys().includes('b21.h.' + loseDev), '9: the other removed its items: ' + JSON.stringify(hub.keys()));
        ok((await notesText(lose.p)).includes(lose === A ? 'Seed from A' : 'Seed from B'), '9: and kept its board');
        // (the offer waits for a tap, look after look)
        for (let i = 0; i < 3; i++) { await lose.p.evaluate(() => window.__board21.chan.look()); await sleep(1000); }
        const held = await chanState(lose.p), mine = await notesText(lose.p);
        ok(held.state === 'offer' && !mine.includes(lose === A ? 'Seed from B' : 'Seed from A'), '9: the offer still waits for a tap: ' + JSON.stringify([held.state, mine]));
        await A.close(); await B.close();
        D = await helperDevice(browser, hub, { ua: CROS });
        // 4. A file still arriving (a chunk not here yet) is never merged, and is read again once it comes.
        const head = heads()[0], dev = head.slice(6), ck = 'b21.c.' + dev + '.0', chunk = hub.item(ck);
        ok(!!chunk, '4: the winner\'s file is in Chrome: ' + JSON.stringify(hub.keys()));
        hub.held = true;
        await hub.area.remove([ck]);
        await up(D);
        await D.p.evaluate(() => window.__board21.chan.look());
        await sleep(3000);
        const early = await notesText(D.p);
        ok(!/Seed from/.test(early), '4: a file with a chunk still to come isn\'t merged: ' + JSON.stringify(early));
        hub.release();
        await hub.area.set({ [ck]: chunk });
        await until(async () => /Seed from/.test(await notesText(D.p)), 20000);
        ok(/Seed from/.test(await notesText(D.p)), '4: it is read again once the chunk comes');
        ok((await chanState(D.p)).state === 'live', '4: and the device is live');
        // 19. Everything vanished, with no b21.off: the device on the board writes it again, no take, nothing doubled.
        const board = hub.item('b21.b').id, pages = (await uids(D.p)).length, notes = await notesText(D.p);
        await hub.area.remove(hub.keys());
        await D.p.evaluate(() => window.__board21.chan.look());
        const dDev = await D.p.evaluate(() => window.__board21.link.dev());
        await until(async () => hub.keys().includes('b21.b') && hub.keys().includes('b21.h.' + dDev), 20000);
        ok(hub.keys().includes('b21.b') && hub.item('b21.b').id === board, '19: b21.b again, the same board: ' + JSON.stringify(hub.keys()));
        ok(hub.keys().includes('b21.h.' + dDev), '19: its file again');
        ok((await chanState(D.p)).state === 'live' && (await uids(D.p)).length === pages && (await notesText(D.p)) === notes, '19: no take, nothing doubled');
        // 29. Link never removes this device's own file from Chrome.
        const own = hub.item('b21.h.' + dDev).n;
        await D.p.evaluate(n => window.__board21.channelDir.removeEntry(n), own);
        ok(hub.keys().includes('b21.h.' + dDev), '29: removeEntry leaves this device\'s file in Chrome');
      } finally { await A.close(); await B.close(); if (D) await D.close(); }
    }],

    // ---- The review of labs-chrome (r-chrome/review/safety.md and teacher.md): each check states the safe behavior.
    ['Board in Chrome review: IT’s clear stays cleared, and Turn on puts every file back (safety 1, teacher T1 and I6)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      const devOf = d => d.p.evaluate(() => window.__board21.link.dev());
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 500; window.__board21.chan.look(); });
        await until(async () => hub.keys().includes('b21.b') && hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words') && (await chanState(B.p)).state === 'live', 20000);
        const a = await devOf(A), b = await devOf(B);
        await addNote(B.p, 'From B');
        await until(async () => hub.keys().includes('b21.h.' + b), 20000);
        // IT's clearBoardInChrome: everything goes, and no open board writes it back.
        await hub.setPolicy({ clearBoardInChrome: true });
        for (let i = 0; i < 6; i++) { await Promise.all([A, B].map(d => d.p.evaluate(() => window.__board21.chan.look()))); await sleep(1000); }
        await addNote(A.p, 'After the clear');
        await sleep(3000);
        ok(hub.keys().length === 0, 'I6: while clearBoardInChrome is true, Chrome stays empty: ' + JSON.stringify(hub.keys()));
        const cs = await chanText(A.p);
        ok(/Your school turned this off/.test(cs), 'I6: Settings says the school turned it off: ' + JSON.stringify(cs));
        await closeSettings(A.p);
        ok((await notesText(A.p)).includes('After the clear') && (await notesText(B.p)).includes('Spelling words'), 'I6: each board stays');
        ok(/Your work is stored only on this device\./.test(await about(A.p)), 'I6: cleared, About claims no copy in Chrome');
        // The switch off again: the board comes back.
        await hub.setPolicy({ clearBoardInChrome: false });
        await until(async () => { await Promise.all([A, B].map(d => d.p.evaluate(() => window.__board21.chan.look()))); return hub.keys().includes('b21.h.' + a) && hub.keys().includes('b21.h.' + b); }, 30000);
        ok(hub.keys().includes('b21.b'), 'the switch off: the board is back in Chrome: ' + JSON.stringify(hub.keys()));
        // T1. Turn off on A, then Turn on from B: both files are back with no edit.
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
        ok(hub.keys().includes('b21.h.' + b), 'T1: Turn on writes this device’s file at once: ' + JSON.stringify(hub.keys()));
        await closeSettings(B.p);
        await until(async () => { await A.p.evaluate(() => window.__board21.chan.look()); return hub.keys().includes('b21.h.' + a); }, 15000);
        ok(hub.keys().includes('b21.h.' + a), 'T1: the other Chromebook’s file is back too, with no edit: ' + JSON.stringify(hub.keys()));
        const st = await chanText(A.p);
        ok(!/Not saved to Chrome yet/.test(st) && /Saved from this Chromebook/.test(st), 'T1: the other Chromebook says it is saved: ' + JSON.stringify(st));
        await closeSettings(A.p);
        // Safety 9 and T7. IT pauses it: the copy stays in Chrome, and About and Erase say so.
        await hub.setPolicy({ boardInChrome: false });
        await until(async () => A.p.evaluate(() => window.__board21.chan.paused()));
        ok(/Your work is stored only on your devices and in your school Google account\./.test(await about(A.p)), 'T7: paused, About still names the copy in Chrome');
        await openSettings(A.p, ['advanced']);
        await A.p.click('#settings [data-act="erase"]');
        await A.p.waitForSelector('#modal', { state: 'visible' });
        ok(/The copy in Chrome stays\./.test(await A.p.locator('#modal').innerText()), 'safety 9: paused, Erase everything says the copy in Chrome stays');
        await A.p.keyboard.press('Escape'); await sleep(300); await closeSettings(A.p);
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome review: Add these pages keeps this device’s pages after its board was replaced (safety 2)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS }), B = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(A);
        await addNote(A.p, 'Mine on A');
        await A.p.evaluate(() => { const C = window.__board21.chan; C.waits.fresh = 0; C.look(); });
        await until(async () => (await chanState(A.p)).state === 'live' && hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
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
        ok(!/Your board from .* is ready/.test(await toasts(A.p)), 'T11: the offer’s message goes when its dialog opens: ' + JSON.stringify(await toasts(A.p)));
        await A.p.click('#modal button:has-text("Add these pages")');
        await until(async () => (await notesText(A.p)).includes('From B'), 20000);
        await sleep(4000);
        const text = await notesText(A.p);
        ok(text.includes('From B') && text.includes('Mine on A'), '2: Add these pages: the board from B, and A’s own pages: ' + JSON.stringify(text));
        await until(async () => (await notesText(B.p)).includes('Mine on A'), 20000);
        ok((await notesText(B.p)).includes('Mine on A'), '2: and A’s pages reach B');
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome review: a Chromebook’s own name, and the words for a board shared through Chrome (teacher T2 and T3)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS, loc: 'Room 112' }), B = await helperDevice(browser, hub, { ua: CROS });
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 500; window.__board21.chan.look(); });
        await until(async () => hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
        const a = await A.p.evaluate(() => window.__board21.link.dev());
        ok(/^21Board \(Room 112\) /.test((hub.item('b21.h.' + a) || {}).n || ''), 'T2: a Chromebook with a location IT set names itself after it: ' + JSON.stringify(hub.item('b21.h.' + a)));
        await up(B, { welcome: true });
        await B.p.evaluate(() => window.__board21.chan.look());
        await until(async () => (await notesText(B.p)).includes('Spelling words') && (await chanState(B.p)).state === 'live', 20000);
        const b = await B.p.evaluate(() => window.__board21.link.dev());
        await addNote(B.p, 'From B');
        await until(async () => hub.keys().includes('b21.h.' + b), 20000);
        const nb = (hub.item('b21.h.' + b) || {}).n || '';
        ok(/^21Board \(Chromebook\) /.test(nb) && !/laptop/.test(nb), 'T2: one with no location is a Chromebook, never the laptop: ' + JSON.stringify(nb));
        ok(await B.p.evaluate(n => window.__board21.chan.nameOf(n), nb.replace(/\[[0-9a-z]+\]/, '[zzzz]')) === 'another Chromebook', 'T2: another device with this device’s own name is another Chromebook');
        ok(await A.p.evaluate(n => window.__board21.chan.nameOf(n), nb) === 'the Chromebook', 'T2: elsewhere it is the Chromebook');
        // T3. Delete page on a device that shares its board through Chrome only.
        await B.p.evaluate(() => window.__board21.pages.create({ end: true, name: 'Math' })); await sleep(700);
        await B.p.evaluate(() => { window.__board21.pages.remove(); });
        await B.p.locator('#modal.open').waitFor();
        const del = (await B.p.locator('#modal.open p').innerText()).replace(/\s+/g, ' ');
        ok(/deleted here and on your other devices\./.test(del), 'T3: Delete page says it goes on the other devices too: ' + JSON.stringify(del));
        await B.p.locator('#modal.open .btn', { hasText: 'Cancel' }).click();
      } finally { await A.close(); await B.close(); }
    }],

    ['Board in Chrome review: too big for Chrome, and a Helper that stops answering, in Chrome’s words (safety 6 and 7, teacher T4 and T5)', async browser => {
      const hub = chromeSync();
      const A = await helperDevice(browser, hub, { ua: CROS });
      const errs = [];
      A.p.on('pageerror', e => errs.push(String(e && e.message || e)));
      const corner = () => A.p.evaluate(() => Array.from(document.querySelectorAll('.folder-note')).filter(b => !b.hidden && b.offsetParent).map(b => b.innerText).join(' | '));
      try {
        await up(A);
        await addNote(A.p, 'Spelling words');
        await A.p.evaluate(() => { window.__board21.chan.waits.fresh = 0; window.__board21.chan.look(); });
        await until(async () => (await chanState(A.p)).state === 'live' && hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
        await sleep(1500);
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
        // T5. A note whose words barely compress: the board passes Chrome's 20 KB.
        const words = []; let x = 12345;
        for (let i = 0; i < 9000; i++) { x = (x * 1103515245 + 12345) % 2147483648; words.push(x.toString(36)); }
        await addNote(A.p, words.join(' '));
        await until(async () => /too big for Chrome/.test(await toasts(A.p)), 15000);
        const t = await toasts(A.p);
        ok(/too big for Chrome/.test(t) && !/folder/i.test(t), 'T5: the message is Chrome’s, not the folder’s: ' + JSON.stringify(t));
        const st = await chanText(A.p);
        ok(/too big for Chrome/.test(st) && !/Saved from/.test(st), 'T5: Settings says too big, not saved: ' + JSON.stringify(st));
        await closeSettings(A.p);
        ok(/Not synced/.test(await corner()), 'T5: the board shows Not synced: ' + JSON.stringify(await corner()));
        // T4. The Helper stops answering: no page error, and Chrome's words once a minute has passed.
        A.store.run = () => new Promise(() => {});
        await A.p.evaluate(() => { window.__board21.chan.waits.ask = 800; });
        await until(async () => A.p.evaluate(() => !!(window.__board21.link.trouble && window.__board21.link.trouble.kind === 'missing')), 30000);
        await A.p.evaluate(() => { const t = window.__board21.link.trouble; t.since -= 61000; t.said = false; window.__board21.link.check(true); });
        await until(async () => /Chrome isn’t answering/.test(await toasts(A.p)), 20000);
        const q = await toasts(A.p);
        ok(/Chrome isn’t answering/.test(q) && !/folder/i.test(q), 'T4: a quiet Helper is said in Chrome’s words: ' + JSON.stringify(q));
        ok(!errs.some(e => /Cannot read properties of null/.test(e)), 'safety 6: no page error from a quiet Helper: ' + JSON.stringify(errs.slice(0, 3)));
        ok(/Not synced/.test(await corner()), 'T4: the board shows Not synced: ' + JSON.stringify(await corner()));
      } finally { await A.close(); }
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
        await until(async () => (await chanState(A.p)).state === 'live' && hub.keys().some(k => /^b21\.h\./.test(k)), 20000);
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
        const ids = await chromeIds(hub2);
        ok(ids.b === X && ids.files.every(f => f === X), 'DR-4: every file in Chrome is still the board in Chrome’s: ' + JSON.stringify(ids));
        noErrors();
      } finally { await D.close(); if (P) await P.c.close(); }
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
          await liveSwitch(S.p, false);   // (Live sync's switch off on the smartboard on a folder, so it pairs with a code)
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
