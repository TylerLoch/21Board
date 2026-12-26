// Live sync (board.js section 13f), the review round: a Board Sync folder with another board, a remembered pair whose
// device switched boards, pictures named, a board too big, Board Sync waiting for its permission, a silent stranger, a
// second tab, big transfers, the waits, and the teacher's findings (Two boards, the card, the words).
// Every device's socket to 21cast.ccsd21.org is answered by the stand-in in Node (matchServer), never the real one.
'use strict';
module.exports = T => {
  const {
    ok, openSettings, linkFolder, syncNow, notesText, addNote, hear, heard, eventually, deliver, matchServer, liveWaits,
    liveDev, liveState, pairLive, shownBoard, liveSwitch, BASE
  } = T;
  const folderOf = p => p.evaluate(() => (window.__board21.link.sync || {}).folder || null);
  const rowOf = p => p.evaluate(() => { const L = window.__board21.live, d = document.createElement('div'); d.innerHTML = L.settings(); return d.textContent.replace(/\s+/g, ' ').trim(); });
  const cardText = async p => (await p.locator('#live-card.open').count()) ? (await p.locator('#live-card .lv-card').innerText()).replace(/\s+/g, ' ').trim() : '';
  const pageCount = async p => Object.keys(await shownBoard(p)).length;
  const note = (p, ik, text) => p.evaluate(([ik, text]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', { text }); }, [ik, text]);
  const smartboard = { viewport: { width: 1920, height: 1080 }, screen: { width: 3840, height: 2160 } };
  // Show code on the host and type it on the guest, from Settings, with no wait for live.
  const startPair = async (host, guest) => {
    await openSettings(host.p);
    await host.p.click('#settings [data-act="live-show"]');
    await host.p.waitForFunction(() => /\S{4} \S{4}/.test((document.querySelector('#live-card .lv-code') || {}).textContent || ''), null, { timeout: 8000 });
    const code = (await host.p.locator('#live-card .lv-code').innerText()).trim();
    await openSettings(guest.p);
    await guest.p.click('#settings [data-act="live-enter"]');
    await guest.p.fill('#live-card input', code);
    await guest.p.click('#live-card [data-lv="connect"]');
    return code;
  };
  // Every page's Board history versions (the page given up isn't the one shown any more), by label.
  const versions = p => p.evaluate(async () => { const H = window.__board21.history; return ((await H.tx(['meta'], 'readonly', (o, set) => { const q = o.meta.getAll(); q.onsuccess = () => set(q.result); })) || []).map(m => m.label || m.reason || ''); });

  return [
  ['Live sync review: a folder with another board while live, and a remembered pair whose device switched boards (sync 1 and 2)', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] });
    // ---- 1: the laptop is live with the smartboard, then links Board Sync to a folder with Room 30's board
    const C = await liveDev(browser, 'Room 30 desktop', errors, server);
    await addNote(C.p, 'Charlie');
    await linkFolder(C.p);
    const A = await liveDev(browser, 'Room 12 laptop', errors, server);
    await addNote(A.p, 'Alpha');
    await A.p.waitForTimeout(500);
    const B = await liveDev(browser, 'Room 12 smartboard', errors, server, { welcome: true });
    await pairLive(A, B);
    ok(await eventually(async () => (await notesText(B.p)).includes('Alpha'), 6000), 'the smartboard took the laptop’s board');
    await hear(A.p); await hear(B.p);
    await deliver(C.p, A.p);
    await linkFolder(A.p);
    for (let i = 0; i < 3; i++) { await syncNow(A.p); await A.p.waitForTimeout(400); }
    const tA = await notesText(A.p);
    ok(tA.includes('Charlie') && !tA.includes('Alpha'), `linking a folder with another board takes it, as Board Sync does: never the two combined (${JSON.stringify(tA)})`);
    ok(await folderOf(A.p) === await folderOf(C.p), 'the laptop is on the folder’s board');
    await deliver(A.p, C.p);
    for (let i = 0; i < 2; i++) { await syncNow(C.p); await C.p.waitForTimeout(400); }
    ok(!(await notesText(C.p)).includes('Alpha'), 'the folder’s other device never gets the live board');
    ok(await eventually(async () => await liveState(A.p) !== 'live' && await liveState(B.p) !== 'live', 8000), `live sync stops on both (${await liveState(A.p)}, ${await liveState(B.p)})`);
    ok(await eventually(async () => (await heard(A.p)).includes('Live sync stopped. This device has another board now.'), 4000), `the laptop says why: ${JSON.stringify(await heard(A.p))}`);
    ok(await eventually(async () => (await heard(B.p)).includes('Room 12 laptop has another board now. Live sync stopped.'), 4000), `the smartboard says why: ${JSON.stringify(await heard(B.p))}`);
    ok(!(await notesText(B.p)).includes('Charlie'), 'and the smartboard never gets Room 30’s board');
    for (const d of [A, B, C]) await d.c.close();

    // ---- 2: a remembered pair, apart; the smartboard links Board Sync to Room 30's folder; then they meet again
    const C2 = await liveDev(browser, 'Room 30 desktop', errors, server);
    await addNote(C2.p, 'Charlie');
    await linkFolder(C2.p);
    const A2 = await liveDev(browser, 'Room 12 laptop', errors, server);
    const ik = await addNote(A2.p, 'Alpha');
    await A2.p.waitForTimeout(500);
    const B2 = await liveDev(browser, 'Room 12 smartboard', errors, server, { welcome: true });
    await pairLive(A2, B2);
    ok(await eventually(async () => (await notesText(B2.p)).includes('Alpha'), 6000), 'paired: the smartboard took the board');
    await A2.p.waitForTimeout(1500);
    await B2.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => ws.close({ code: 4000 }).catch(() => {}));
    await B2.p.reload(); await T.boardUp(B2.p); await liveWaits(B2.p, { hold: 10 * 60e3 });
    ok(await eventually(async () => await liveState(A2.p) === 'lost', 8000), 'the laptop sees the smartboard go');
    await note(A2.p, ik, 'Alpha: edited while apart');
    await A2.p.waitForTimeout(1500);
    await deliver(C2.p, B2.p);
    await B2.p.evaluate(() => window.__board21.live.setAuto(false));   // (Live sync's switch off before Board Sync links, so the remembered pair stays)
    await linkFolder(B2.p);
    for (let i = 0; i < 2; i++) { await syncNow(B2.p); await B2.p.waitForTimeout(400); }
    ok((await notesText(B2.p)).includes('Charlie'), 'the smartboard took Room 30’s board through Board Sync');
    await hear(A2.p); await hear(B2.p);
    await B2.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, 'Room 12 smartboard'));
    await B2.p.waitForTimeout(10000);
    const ta = await notesText(A2.p);
    ok(ta.includes('Alpha: edited while apart') && !ta.includes('Charlie'), `the laptop keeps the edit it made while apart, and only its board (${JSON.stringify(ta)})`);
    ok(await liveState(A2.p) !== 'live' && await liveState(B2.p) !== 'live', `meeting again with another board: not live (${await liveState(A2.p)}, ${await liveState(B2.p)})`);
    ok((await heard(A2.p)).includes('Room 12 smartboard has another board now. Live sync stopped.'), `the laptop says why: ${JSON.stringify(await heard(A2.p))}`);
    await syncNow(B2.p); await B2.p.waitForTimeout(1000); await deliver(B2.p, C2.p); await syncNow(C2.p);
    ok(!(await notesText(C2.p)).includes('Alpha'), 'Room 30’s desktop never gets the laptop’s board');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A2, B2, C2]) await d.c.close();
  }],

  ['Live sync review: pictures named, a board too big, and Board Sync waiting for its permission (sync 3 and 4)', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server, { welcome: true });
    const ik = await addNote(A.p, 'Spelling');
    await A.p.waitForTimeout(500);
    await pairLive(A, B);
    ok(await eventually(async () => (await notesText(B.p)).includes('Spelling'), 6000), 'the smartboard took the board');
    const big = await T.drawPic(A.p, 1400, 1050, 'image/png', { noise: 255 }), url = `data:image/png;base64,${big.toString('base64')}`;
    const wids = [];
    for (let i = 0; i < 2; i++) {
      const pk = await T.addWin(A.p, 'youtube-player');
      wids.push(await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, pk));
      await A.p.evaluate(([pk, url, i]) => { const W = window.__board21; return W.writer.put(`data:${W.state.boardId}:${pk}`, 'data', { picture: { src: url, w: 1400, h: 1050, name: `Big ${i}.png`, bytes: Math.round(url.length * 0.75) } }); }, [pk, url, i]);
      await A.p.waitForTimeout(2000);
    }
    const len = await A.p.evaluate(() => window.__board21.live.lastText.length);
    ok(url.length > 6e6 && len < 1e6, `pictures are named in the live text, not inside it (${url.length} characters each, the text ${len})`);
    const winOn = async (p, w) => { for (const pg of Object.values(await shownBoard(p))) if (pg.wins[w]) return pg.wins[w]; return null; };
    ok(await eventually(async () => { for (const w of wids) if (!JSON.stringify((await winOn(B.p, w)) || {}).includes(url.slice(0, 200))) return false; return true; }, 15000), 'both pictures show on the smartboard, asked for by name');
    await A.p.waitForTimeout(1000);
    await note(A.p, ik, 'Spelling: after the pictures');
    ok(await eventually(async () => (await notesText(B.p)).includes('Spelling: after the pictures'), 6000), 'a note change after the pictures still reaches the smartboard');
    // too big: Board Sync's words, never "Up to date"
    await A.p.evaluate(() => { window.__board21.link.waits.maxFile = 3000; });
    await A.p.waitForTimeout(1000);
    await note(A.p, ik, 'Spelling: too big now');
    ok(await eventually(async () => (await rowOf(A.p)).includes('The board is too big to sync. Remove some long notes, then try again.'), 6000), `too big: the row says so (${await rowOf(A.p)})`);
    ok(!(await rowOf(A.p)).includes('Up to date'), 'and doesn’t say Up to date');
    await A.p.evaluate(() => { window.__board21.link.waits.maxFile = 20e6; });
    await note(A.p, ik, 'Spelling: small again');
    ok(await eventually(async () => (await notesText(B.p)).includes('Spelling: small again'), 6000) && await eventually(async () => (await rowOf(A.p)).includes('Up to date'), 4000), `small again: it syncs, and the row is back (${await rowOf(A.p)})`);
    for (const d of [A, B]) await d.c.close();

    // Board Sync linked on both, and the smartboard's folder waiting for its permission (as after a restart)
    const C = await liveDev(browser, 'Room 20 laptop', errors, server), D = await liveDev(browser, 'Room 20 smartboard', errors, server);
    await addNote(C.p, 'Field trip');
    await linkFolder(C.p);
    await deliver(C.p, D.p);
    await linkFolder(D.p);
    await liveSwitch(C.p, false); await liveSwitch(D.p, false);   // (Live sync's switch off on both, so they pair with a code)
    await pairLive(C, D);
    await D.p.evaluate(() => { window.__drive = Object.assign({}, window.__drive, { perm: 'prompt' }); window.__board21.link.perm = 'prompt'; });
    await D.p.waitForTimeout(500);
    const row = await rowOf(D.p);
    ok(!row.includes('Up to date') && row.includes('Paused until Board Sync can use its folder. Tap “Reconnect folder” on the board.'), `the row says live sync waits for Board Sync’s folder (${row})`);
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [C, D]) await d.c.close();
  }],

  ['Live sync review: a silent stranger, a second tab, big transfers, and the waits (sync 5 to 9)', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] });
    // ---- 5: a stranger takes the shown code, says hello, and goes quiet
    const H = await liveDev(browser, 'Room 12 laptop', errors, server);
    await addNote(H.p, 'Morning work');
    await liveWaits(H.p, { trial: 3000 });
    await openSettings(H.p);
    await H.p.click('#settings [data-act="live-show"]');
    await H.p.waitForFunction(() => /\S{4} \S{4}/.test((document.querySelector('#live-card .lv-code') || {}).textContent || ''));
    const code = (await H.p.locator('#live-card .lv-code').innerText()).trim();
    const xc = await browser.newContext();
    await xc.routeWebSocket(/21cast\.ccsd21\.org/, ws => server.accept(ws, 'stranger'));
    const X = await xc.newPage();
    await X.goto(BASE + 'manifest.webmanifest');
    await X.evaluate(async code => {
      const R = window.__raw = { got: [] };
      const pc = new RTCPeerConnection({ iceServers: [] }), dc = pc.createDataChannel('21board-live', { ordered: true });
      const ws = new WebSocket('wss://21cast.ccsd21.org:8443/');
      const say = m => ws.send(JSON.stringify(Object.assign(m, { app: '21board', lv: 1 })));
      pc.onicecandidate = e => { if (e.candidate) say({ type: 'senderIceCandidate', candidate: e.candidate.toJSON() }); };
      ws.onmessage = async e => { const m = JSON.parse(e.data); R.got.push(m.type);
        if (m.type === 'config') ws.send(JSON.stringify({ type: 'registerSender', code }));
        if (m.type === 'codeAccepted') { await pc.setLocalDescription(await pc.createOffer()); say({ type: 'senderOffer', offer: { type: 'offer', sdp: pc.localDescription.sdp } }); }
        if (m.type === 'receiverAnswer') await pc.setRemoteDescription(m.answer);
        if (m.type === 'receiverIceCandidate') await pc.addIceCandidate(m.candidate).catch(() => {}); };
      dc.onopen = () => { R.open = true; dc.send(JSON.stringify({ op: 'hello', app: '21board', v: 1, min: 1, build: 'x', nonce: 'AAAAAAAAAAAAAAAAAAAAAA' })); };
    }, code.split(' ')[0]);
    ok(await eventually(() => X.evaluate(() => !!window.__raw.open), 8000), 'the stranger’s channel opened');
    await H.p.waitForTimeout(6000);
    const G = await liveDev(browser, 'Room 12 smartboard', errors, server);
    await openSettings(G.p);
    await G.p.click('#settings [data-act="live-enter"]');
    await G.p.fill('#live-card input', code);
    await G.p.click('#live-card [data-lv="connect"]');
    ok(await eventually(async () => await liveState(G.p) === 'live', 10000), `a silent stranger lets go of the code: the real device connects (${await cardText(G.p)})`);
    await xc.close();
    // ---- 7: a peer announces a file over 20e6 bytes, or more transfers than it ever sends at once
    const hdr = await G.p.evaluate(() => { const L = window.__board21.live; L.fileStart(L.conn, { op: 'file', id: 4242, size: 60e6, count: 3000 }); return L.conn.inbs.has(4242); });
    ok(!hdr, 'a file over 20e6 bytes is refused at its header');
    const open = await G.p.evaluate(() => { const L = window.__board21.live; for (let i = 0; i < 4; i++) L.fileStart(L.conn, { op: 'file', id: 5000 + i, size: 19e6, count: 600 }); return Array.from(L.conn.inbs.keys()).filter(k => k >= 5000).length; });
    ok(open <= 2, `at most two files in memory at once (${open})`);
    for (const d of [H, G]) await d.c.close();

    // ---- 6: a change in a second tab, and Syncing… after it
    const A = await liveDev(browser, 'Room 14 laptop', errors, server), B = await liveDev(browser, 'Room 14 smartboard', errors, server);
    const ikB = await addNote(B.p, 'Reading groups');
    const A2 = await A.c.newPage();
    await A2.goto(BASE); await T.boardUp(A2); await T.syncWaits(A2, { idle: 2500 }); await liveWaits(A2);
    await pairLive(B, A);
    ok(await eventually(async () => (await notesText(A2)).includes('Reading groups'), 6000), 'the second tab shows the board');
    const wid = await B.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ikB);
    ok(await eventually(async () => !!(await T.ikOf(A2, wid)), 6000), 'the second tab has the window');
    const ik2 = await T.ikOf(A2, wid);
    await A2.waitForTimeout(1500);
    await A2.evaluate(async ik => { const W = window.__board21, r = W.raced.recent.get(`data:${W.state.boardId}:${ik}`); if (r && r.until > performance.now()) await new Promise(res => setTimeout(res, r.until - performance.now() + 50)); }, ik2);
    await note(A2, ik2, 'Reading groups: red');
    ok(await eventually(async () => (await notesText(B.p)).includes('Reading groups: red'), 5000), 'a change in the second tab reaches the smartboard');
    await A2.waitForTimeout(4000);
    ok(!await A2.evaluate(() => window.__board21.link.syncing()), 'and the second tab doesn’t say Syncing… for good');
    // L1: the second tab's row
    const r2 = await rowOf(A2);
    ok(r2.includes('Live with Room 14 smartboard') && r2.includes('Change it in your other 21Board tab.'), `the second tab shows the live state, and says tab (${r2})`);
    for (const d of [A, B]) await d.c.close();

    // ---- 8 and 9: the guest keeps trying as long as the host waits; no live tick in a tab with nothing live
    const P = await browser.newContext();
    const pp = await P.newPage();
    await pp.goto(BASE); await T.boardUp(pp);
    const w = await pp.evaluate(() => ({ hold: window.__board21.live.waits.hold, apart: window.__board21.live.waits.apart, beat: !!window.__board21.live.beatT }));
    ok(w.hold === w.apart && w.hold === 15 * 60e3, `a guest keeps trying for 15 minutes, as long as the host keeps its code (${w.hold}, ${w.apart})`);
    ok(!w.beat, 'no live tick runs while nothing is live');
    await P.close();
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  }],

  ['Live sync review: Two boards (asked, Cancel, the other board), the card while the laptop picks, the merge toast, no code, and the words (H1, H2, M1, M3, M4, M5, L2, L4)', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ', 'RTUV'] });
    const S = await liveDev(browser, 'the smartboard', errors, server, smartboard), L = await liveDev(browser, 'the laptop', errors, server, { viewport: { width: 1366, height: 768 } });
    await addNote(S.p, 'Smartboard: morning work');
    await addNote(L.p, 'Laptop: reading groups');
    await S.p.waitForTimeout(500);
    // H2: both have pages and no board yet: the laptop, which typed the code, asks
    await startPair(S, L);
    ok(await eventually(async () => (await cardText(S.p)).includes('Connect the laptop?'), 8000), `the smartboard asks first (${await cardText(S.p)})`);
    await S.p.click('#live-card [data-lv="allow"]');
    ok(await eventually(async () => (await L.p.locator('#modal.open').count()) > 0 && (await L.p.locator('#modal.open #modal-title').innerText()) === 'Two boards', 8000), 'both have pages: the laptop asks which board to keep');
    // M1: while the laptop picks, the smartboard's card has no Allow or Don't allow, and says what to do
    const sc = await cardText(S.p);
    ok(sc.includes('Pick a board on the laptop.') && !await S.p.locator('#live-card [data-lv="allow"]').count(), `the smartboard waits for the pick, with no Allow (${sc})`);
    // H1: Cancel on the laptop: both cards close, nothing is stuck
    await L.p.locator('#modal.open .btn', { hasText: 'Cancel' }).click();
    ok(await eventually(async () => !await S.p.locator('#live-card.open').count(), 4000), `Cancel on the laptop: the smartboard’s card closes (${await cardText(S.p)})`);
    ok(await liveState(S.p) === 'off' && await liveState(L.p) === 'off', `and neither is live (${await liveState(S.p)}, ${await liveState(L.p)})`);
    ok(!await L.p.locator('#live-card.open').count(), `the laptop’s card closes too, with no “That code didn’t work” (${await cardText(L.p)})`);
    // Cancel on the smartboard's card while the laptop picks: the laptop's question closes, and its card says why
    await startPair(S, L);
    ok(await eventually(async () => (await cardText(S.p)).includes('Connect the laptop?'), 8000), 'asked again');
    await S.p.click('#live-card [data-lv="allow"]');
    ok(await eventually(async () => (await L.p.locator('#modal.open').count()) > 0, 8000), 'Two boards on the laptop');
    await S.p.click('#live-card [data-lv="cancel"]');
    ok(await eventually(async () => !await L.p.locator('#modal.open').count() && (await cardText(L.p)).includes('The smartboard canceled.'), 5000), `Cancel on the smartboard: the laptop’s question closes, and says so (${await cardText(L.p)})`);
    ok(await liveState(S.p) === 'off' && !await S.p.locator('#live-card.open').count(), 'and the smartboard’s card is closed');
    await L.p.click('#live-card [data-lv="cancel"]');
    // H2 and M4: again, and Use the other board: the laptop takes the smartboard's board, its own kept in Board history
    await hear(L.p);
    await startPair(S, L);
    ok(await eventually(async () => (await cardText(S.p)).includes('Connect the laptop?'), 8000), 'asked again');
    await S.p.click('#live-card [data-lv="allow"]');
    ok(await eventually(async () => (await L.p.locator('#modal.open').count()) > 0, 8000), 'Two boards again');
    await L.p.locator('#modal.open .btn', { hasText: 'Use the other board' }).click();
    ok(await eventually(async () => { const t = await notesText(L.p); return t.includes('Smartboard: morning work') && !t.includes('Laptop: reading groups'); }, 10000), `Use the other board: the laptop shows the smartboard’s board (${JSON.stringify(await notesText(L.p))})`);
    ok(await eventually(async () => await pageCount(L.p) === await pageCount(S.p) && !(await notesText(S.p)).includes('Laptop'), 6000), 'one board on both, and the smartboard never gets the laptop’s page');
    const v = await versions(L.p);
    ok(v.some(x => /^Before switching to the board from the smartboard/.test(x)), `the laptop’s board is in Board history (${JSON.stringify(v.slice(-4))})`);
    ok(!(await heard(L.p)).some(t => /was added on/.test(t)), `no “was added” for a board taken (${JSON.stringify(await heard(L.p))})`);
    // M3: a live change shows the plain message, with no Undo
    const ikS = await S.p.evaluate(() => Array.from(window.__board21.state.insts.keys())[0]);
    await S.p.waitForTimeout(1500);
    await note(S.p, ikS, 'Smartboard: morning work, page 4');
    ok(await eventually(async () => (await notesText(L.p)).includes('page 4'), 6000), 'a live change arrives');
    await L.p.waitForTimeout(300);
    const t = await L.p.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).filter(x => /Updated from/.test(x.textContent)).map(x => ({ text: x.textContent, button: !!x.querySelector('button') })));
    ok(!t.some(x => x.button), `a live update has no Undo (${JSON.stringify(t)})`);
    for (const d of [S, L]) await d.c.close();

    // M5: off the school network, the code card shows no empty code and no “Enter it…”
    const O = await liveDev(browser, 'the laptop', errors, server, { viewport: { width: 1366, height: 768 } });
    await O.c.routeWebSocket(/21cast\.ccsd21\.org/, ws => ws.close({ code: 4000 }).catch(() => {}));
    await openSettings(O.p);
    await O.p.click('#settings [data-act="live-show"]');
    ok(await eventually(async () => (await cardText(O.p)).includes('Can’t connect. Live sync works on the school network.'), 8000), 'off the network: the card says so');
    const off = await O.p.evaluate(() => { const c = document.querySelector('#live-card'), vis = s => { const e = c.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().height > 0; }; return { code: vis('.lv-code'), text: vis('.lv-text') }; });
    ok(!off.code && !off.text, `and has no empty code or “Enter it…” line (${JSON.stringify(off)})`);
    await O.p.click('#live-card [data-lv="cancel"]');
    // L2 and L4: the words keep together, and "a code"
    const hint = await O.p.evaluate(() => document.querySelector('#settings .live-group .hint').textContent);
    ok(hint.includes('right\u00a0away'), `“right away” keeps together (${JSON.stringify(hint)})`);
    const away = await O.p.evaluate(() => { const L = window.__board21.live; L.pair = { dev: 'zzzzzzzzzzzz', name: 'the smartboard', key: 'x', role: 'host', seenAt: Date.now() }; const h = L.settings(); L.pair = null; return h; });
    ok(away.includes('Show or enter a code to connect again.'), 'Not connected: “a code”, not “the code”');
    await O.p.evaluate(() => window.__board21.live.enter());
    const enter = await O.p.evaluate(() => document.querySelector('#live-card .lv-text').textContent);
    ok(enter.includes('Settings › Live sync'), `“Settings › Live sync” keeps together (${JSON.stringify(enter)})`);
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    await O.c.close();
  }]
  ];
};
