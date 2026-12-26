// Live sync (board.js section 13f): two boards matched through 21Cast's matching service, then peer to peer over WebRTC.
// Every device's socket to 21cast.ccsd21.org is answered by a stand-in in Node (matchServer), never the real one.
'use strict';
module.exports = T => {
  const {
    path, OUT, ok, openSettings, lockBoard, unlockBoard, syncWaits, nameDevice, linkFolder, syncNow, shownBoard, sameBoards,
    notesText, addNote, ikOf, saveData, hear, heard, eventually, deliver, TESTS_DIR, castHits, matchServer, liveWaits, liveDev,
    liveState, pairLive, fitsIn, rawOf, liveSwitch, BASE
  } = T;
  const live = (p, fn, arg) => p.evaluate(fn, arg);
  // the group's heading (the h3 just before its row, as every Settings group) and its row
  const rowText = async p => { await openSettings(p); return (await p.evaluate(() => { const g = document.querySelector('#settings .live-group'), h = g && g.previousElementSibling; return g ? (h && h.tagName === 'H3' ? h.textContent + ' ' : '') + g.innerText : ''; })).replace(/\s+/g, ' ').trim(); };
  const cardText = async p => (await p.locator('#live-card.open').count()) ? (await p.locator('#live-card .lv-card').innerText()).replace(/\s+/g, ' ').trim() : '';
  const closeSettings = p => p.keyboard.press('Escape').then(() => p.waitForTimeout(250));
  const pairOf = p => p.evaluate(async () => { const r = (await window.__board21.store.getAll()).find(x => x.key === 'link:live'); return r && r.value && r.value.pair ? r.value.pair : null; });
  const pageCount = async p => Object.keys(await shownBoard(p)).length;
  // A note's text written on a device as its widget saves it: when the other device shows it, in ms (-1: not within ms).
  // (not within Link.waits.race of a merged write of it, as typeNote: a save that soon counts as one made without the merge)
  const typeAndTime = async (from, to, ik, text, ms = 6000) => {
    await from.p.evaluate(async ik => { const W = window.__board21, r = W.raced.recent.get(`data:${W.state.boardId}:${ik}`); if (r && r.until > performance.now()) await new Promise(res => setTimeout(res, r.until - performance.now() + 50)); }, ik);
    await from.p.evaluate(([ik, text]) => { const B = window.__board21; return B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', { text }); }, [ik, text]);
    const t0 = Date.now();
    return await eventually(async () => (await notesText(to.p)).includes(text), ms) ? Date.now() - t0 : -1;
  };
  const enterCode = async (d, typed) => {
    await openSettings(d.p);
    if (await d.p.locator('#live-card.open').count()) await d.p.click('#live-card [data-lv="cancel"]');
    await d.p.click('#settings [data-act="live-enter"]');
    await d.p.fill('#live-card input', typed);
    await d.p.click('#live-card [data-lv="connect"]');
  };
  const showCode = async d => {
    await openSettings(d.p);
    await d.p.click('#settings [data-act="live-show"]');
    await d.p.waitForFunction(() => /\S{4} \S{4}/.test((document.querySelector('#live-card .lv-code') || {}).textContent || ''), null, { timeout: 8000 });
    return (await d.p.locator('#live-card .lv-code').innerText()).trim();
  };
  // A window's content, set as its widget has it (as sdk.js does).
  const seedWin = async (p, ik, d) => {
    await p.evaluate(async ([ik, d]) => { const B = window.__board21; B.state.data.set(ik, d); await B.writer.put(`data:${B.state.boardId}:${ik}`, 'data', d); B.state.wins.get(ik).post('data', { data: d, reason: 'remote' }); }, [ik, d]);
    await p.waitForTimeout(400);
  };
  const cardSays = (d, words, ms = 8000) => eventually(async () => (await cardText(d.p)).includes(words), ms);

  return [
  ['Live sync: the Node test of the pairing math (tests/live-math.js)', async () => {
    const r = require('child_process').spawnSync(process.execPath, [path.join(TESTS_DIR, 'live-math.js')], { encoding: 'utf8', timeout: 120e3 });
    const m = /(\d+) passed, (\d+) failed/.exec(r.stdout || '');
    for (const line of String(r.stdout || '').split('\n').filter(l => /✗ FAIL/.test(l))) console.log('   ' + line.trim());
    ok(r.status === 0 && m && +m[2] === 0, `tests/live-math.js: ${m ? `${m[1]} passed, ${m[2]} failed` : 'no result: ' + String(r.stderr || '').slice(0, 400)}`);
  }],

  ['Live sync: pairing (Show code, Enter code, what the matching service sees, wrong codes, 21Cast, kiosk)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ', 'RTUV', 'WXYZ'] }), hits0 = castHits.length;
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    // Settings before pairing: one row, Show code is the main button on a laptop-shaped screen
    let row = await rowText(A.p);
    ok(/^Live sync/i.test(row) && row.includes('Connect another device') && row.includes('Changes show on both in about a second.'), `Settings › Live sync before pairing: ${row}`);
    ok(await A.p.locator('#settings [data-act="live-show"].primary').count() === 1 && await A.p.locator('#settings [data-act="live-enter"]:not(.primary)').count() === 1, 'on a laptop, Show code is the main button');
    ok(server.open('Room 12 laptop').length === 0, 'no socket to the matching service before Show code or Enter code');
    await hear(A.p); await hear(B.p);
    const t0 = Date.now();
    const code = await pairLive(A, B);
    const took = Date.now() - t0;
    ok(/^K7QX [ACEHKMPRWY234679]{4}$/.test(code), `the code is the server's four characters and four made on the device from 21Cast's 16: ${code}`);
    ok(took < 8000, `both live within seconds of Connect (${took} ms, with Settings opened on both)`);
    ok(!await A.p.locator('#live-card.open').count() && !await B.p.locator('#live-card.open').count(), 'the card closes on both');
    const ra = await rowText(A.p), rb = await rowText(B.p);
    ok(ra.includes('Live with Room 12 smartboard') && ra.includes('Up to date.') && ra.includes('Stop'), `the laptop's row: ${ra}`);
    ok(rb.includes('Live with Room 12 laptop') && rb.includes('Stop'), `the smartboard's row: ${rb}`);
    ok((await heard(A.p)).includes('Live with Room 12 smartboard.') && (await heard(B.p)).includes('Live with Room 12 laptop.'), 'a toast on both: Live with …');
    // what the matching service saw
    const second = code.split(' ')[1], fr = server.frames, regs = fr.filter(f => f.from && JSON.parse(f.text).type === 'registerSender');
    ok(regs.length === 1 && JSON.parse(regs[0].text).code === 'K7QX', 'the server saw registerSender with the first group only');
    ok(!fr.some(f => f.text.includes(second)), 'no frame holds the second group');
    ok(!fr.some(f => /Room 12|"format"|Page 1/.test(f.text)), 'no frame holds a device name, a page name, or board data');
    ok(fr.every(f => f.bytes < 8192), `every frame is under 8 KB (largest ${Math.max(...fr.map(f => f.bytes))})`);
    ok(fr.filter(f => f.from && /^sender|^receiver/.test(JSON.parse(f.text).type)).every(f => JSON.parse(f.text).app === '21board'), 'every offer, answer, and candidate says app: 21board');
    // a third device types a code already in use
    const C = await liveDev(browser, 'Room 14 laptop', errors, server);
    await hear(A.p);
    await enterCode(C, code);
    ok(await cardSays(C, 'That device is already connected.'), `a third device: ${await cardText(C.p)}`);
    ok(await liveState(A.p) === 'live' && await liveState(B.p) === 'live' && !(await heard(A.p)).length, 'the live pair stays live and says nothing');
    // a wrong code: a typo in the first group, then in the second (the proof fails); three wrong second groups, a new code
    const D = await liveDev(browser, 'Room 14 smartboard', errors, server);
    const dc = await showCode(D), [g1, g2] = dc.split(' '), wrong = g2.replace(/^./, c => (c === 'A' ? 'C' : 'A'));
    ok(g1 === 'ACDE', `the next device's code: ${dc}`);
    await enterCode(C, 'ZZZZ ' + g2);
    ok(await cardSays(C, 'That code didn’t work. Check it and try again.'), `a typo in the first group: ${await cardText(C.p)}`);
    await enterCode(C, g1 + ' ' + wrong);
    ok(await cardSays(C, 'That code didn’t work. Check it and try again.'), `a typo in the second group: ${await cardText(C.p)}`);
    ok(await liveState(D.p) === 'showing' && (await cardText(D.p)).includes(dc), 'the device showing the code keeps it for the right one');
    ok(await live(C.p, () => window.__board21.live.stats.got) === 0 && await live(D.p, () => window.__board21.live.stats.got) === 0, 'neither took a file');
    for (let i = 0; i < 2; i++) { await enterCode(C, g1 + ' ' + wrong); await cardSays(C, 'That code didn’t work.'); }
    ok(await cardSays(D, 'Too many tries. Here’s a new code.'), `after three wrong tries: ${await cardText(D.p)}`);
    const dc2 = (await D.p.locator('#live-card .lv-code').innerText()).trim();
    ok(dc2 !== dc && dc2.startsWith('FGHJ '), `a new code, both groups: ${dc2}`);
    // 21Cast: a display's code typed here, and a 21Cast sender typing this board's code
    const disp = server.display('TTTT');
    await enterCode(C, 'TTTT ' + g2);
    ok(await cardSays(C, 'That’s a 21Cast code. Use the code from 21Board.'), `a 21Cast display's code: ${await cardText(C.p)}`);
    ok(disp.got.some(m => m.type === 'peerDisconnected'), 'the display was let go (it goes back to its code)');
    const cs = server.castSender(dc2.split(' ')[0]);
    ok(await eventually(async () => cs.got.some(m => m.type === 'peerDisconnected'), 4000), 'a 21Cast sender with this board’s code is turned away');
    ok(await liveState(D.p) === 'showing', 'and the board keeps its code');
    await D.p.click('#live-card [data-lv="cancel"]');
    ok(await eventually(async () => server.open('Room 14 smartboard').length === 0, 3000), 'Cancel closes the socket: no code held');
    // a smartboard-shaped screen: Enter code is the main button. One that shows its code asks first.
    const E = await liveDev(browser, 'Room 16 smartboard', errors, server, { screen: { width: 3840, height: 2160 } });
    await openSettings(E.p);
    ok(await E.p.locator('#settings [data-act="live-enter"].primary').count() === 1, 'on a smartboard, Enter code is the main button');
    const F = await liveDev(browser, 'Room 16 laptop', errors, server);
    const ec = await showCode(E);
    await enterCode(F, ec);
    ok(await cardSays(E, 'Connect Room 16 laptop?') && (await cardText(E.p)).includes('It gets this board and can change it.'), `the smartboard asks: ${await cardText(E.p)}`);
    ok(await cardSays(F, 'Tap Allow on Room 16 smartboard.'), `the laptop waits: ${await cardText(F.p)}`);
    await E.p.click('#live-card [data-lv="deny"]');
    ok(await cardSays(F, 'Room 16 smartboard didn’t allow it.'), `Don't allow: ${await cardText(F.p)}`);
    ok(await live(F.p, () => window.__board21.live.stats.got) === 0, 'nothing crossed');
    const ec2 = await showCode(E);
    await enterCode(F, ec2);
    await cardSays(E, 'Connect Room 16 laptop?');
    await E.p.click('#live-card [data-lv="allow"]');
    ok(await eventually(async () => await liveState(E.p) === 'live' && await liveState(F.p) === 'live', 10000), 'Allow: live');
    // the newer matching service: a typed code when this address's guesses are spent gets rateLimited, and the card says
    // to wait (the device tried nothing, so it's not "didn't work")
    const s2 = matchServer({ mode: 'new' }), G = await liveDev(browser, 'Room 17 laptop', errors, s2);
    s2.bucket('school').tokens = 0;
    await enterCode(G, 'ACEH KMPR');
    ok(await cardSays(G, 'Can’t connect. Try again in a minute.'), `a typed code answered rateLimited: ${await cardText(G.p)}`);
    await G.c.close();
    // kiosk: no row, no socket
    const K = await liveDev(browser, 'kiosk', errors, server, { kiosk: true });
    await openSettings(K.p);
    ok(!await K.p.locator('#settings .live-group').count() && !await K.p.locator('#settings [data-act^="live-"]').count(), 'kiosk: no Live sync row');
    ok(server.open('kiosk').length === 0 && castHits.length === hits0, 'kiosk: no socket, and nothing reached 21Cast');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B, C, D, E, F, K]) await d.c.close();
  }],

  ['Live sync: a poll’s code (the card says it’s another app’s, then acts as for a wrong code, and a reconnect goes away)', async (browser) => {
    // On the newer server, 21Cast's hub mode gives a 21Board poll's board a code. Live sync's sockets aren't its students,
    // so a poll's code typed here, or reconnected to, is answered otherApp, "That code is for another app."
    const errors = [], server = matchServer({ mode: 'new', codes: ['KMPR', 'WY23'] });
    const A = await liveDev(browser, 'Room 18 laptop', errors, server), B = await liveDev(browser, 'Room 18 smartboard', errors, server);
    const EN = 'That code is for another app.';
    const row = await A.p.evaluate(() => { const w = ((self.BOARD21_WORDS || {}).board || {})['live.card.otherApp']; return w ? { en: w.en, es: w.es, ru: w.ru, uk: w.uk, note: w.note } : null; });
    ok(row && row.en === EN && ['es', 'ru', 'uk'].every(l => typeof row[l] === 'string' && row[l] && row[l] !== EN) && !!row.note, `its words are a row of board-words.js, in all four languages, with a note: ${JSON.stringify(row)}`);
    // typed: the card says so, then does what it does for a wrong code
    const poll = server.poll('ACEH');
    await enterCode(A, 'ACEH KMPR');
    ok(await cardSays(A, EN), `a poll’s code typed: ${await cardText(A.p)}`);
    const after = await A.p.evaluate(() => {
      const L = window.__board21.live, q = s => document.querySelector('#live-card ' + s), btn = q('[data-lv="connect"]'), again = q('[data-lv="retry"]');
      return { state: L.state, typed: L.typed, connect: !!btn && !btn.hidden && !btn.disabled, retry: !!again && !again.hidden, input: (q('input') || {}).value };
    });
    ok(after.state === 'entering' && after.typed === null && after.connect && !after.retry && after.input === 'ACEH KMPR',
      `then as for a wrong code: Enter code again, with the code still typed and Connect ready (${JSON.stringify(after)})`);
    ok(await eventually(async () => server.open('Room 18 laptop').length === 0, 3000), 'and its socket closes, as after a wrong code');
    ok(server.wrong() === 0 && !poll.got.some(m => m.type === 'senderConnecting'), `the server counts no wrong code, and the poll hears from no one (wrong ${server.wrong()})`);
    await A.p.evaluate(() => window.__board21.setBoardScale(1));
    for (const [w, h] of [[1366, 768], [1920, 1080], [1024, 768]]) {   // (the words and layout suite's sizes, at Size 100%)
      await A.p.setViewportSize({ width: w, height: h });
      const bad = await fitsIn(A.p, '#live-card .lv-card');
      ok(!bad.length, `${w} × ${h}: the card with its message fits${bad.length ? ': ' + bad.join('; ') : ''}`);
    }
    // a right code next connects
    const code = await showCode(B);
    await enterCode(A, code);
    ok(await eventually(async () => await liveState(A.p) === 'live' && await liveState(B.p) === 'live', 12000), `then the right code connects (${code})`);
    for (const d of [A, B]) await d.c.close();
    // a remembered pair, reconnecting with its host's code, which a poll's board holds now: Not connected at once, as
    // when that code is gone
    const C = await liveDev(browser, 'Room 19 laptop', errors, server);
    server.poll('WY23');
    await C.p.evaluate(() => window.__board21.writer.put('link:live', 'link', { v: 1, auto: true, met: {}, wrong: { day: '', n: 0 },
      pair: { dev: 'room19board', name: 'Room 19 smartboard', key: 'k'.repeat(43), role: 'guest', code: 'WY23', at: Date.now() } }));
    await C.p.reload(); await T.boardUp(C.p); await liveWaits(C.p);
    ok(await eventually(async () => await liveState(C.p) === 'away', 5000), `a reconnect to a poll’s code: Not connected (${await liveState(C.p)})`);
    ok(server.frames.some(f => f.to === 'Room 19 laptop' && f.type === 'error' && f.text.includes('"errorType":"otherApp"')), 'it was answered otherApp');
    ok(!!await pairOf(C.p) && server.open('Room 19 laptop').length === 0, 'it still remembers the pair, and holds no socket');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    await C.c.close();
  }],

  ['Live sync: changes (a blank board takes, a note in about a second, pages, echo, refusals, with Board Sync)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server);
    const ik = await addNote(A.p, 'Spelling words');
    await A.p.waitForTimeout(500);
    const B = await liveDev(browser, 'Room 12 smartboard', errors, server, { welcome: true });
    ok(await B.p.evaluate(() => window.__board21.welcome.on), 'the smartboard is brand new: its welcome is open');
    await pairLive(A, B);
    ok(await eventually(async () => (await notesText(B.p)).includes('Spelling words'), 6000), 'a blank board takes the board: the note is there');
    ok(await eventually(() => sameBoards(A.p, B.p), 6000), 'both show the same board');
    ok(await pageCount(B.p) === await pageCount(A.p), 'no stray Page 1 on the board that took');
    ok(await B.p.evaluate(() => window.__board21.state.settings.welcome) === 'synced' && !await B.p.evaluate(() => window.__board21.welcome.on), 'its welcome ends as synced');
    // a change arriving fast, both ways
    await A.p.waitForTimeout(1500);
    const ms1 = await typeAndTime(A, B, ik, 'Spelling words: cat, dog, sun');
    console.log(`   (a note typed on the laptop showed on the smartboard in ${ms1} ms)`);
    ok(ms1 >= 0 && ms1 < 1500, `a note typed on one shows on the other within 1.5 s (${ms1} ms)`);
    const ikB = await ikOf(B.p, (await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik)));
    await B.p.waitForTimeout(1500);
    const ms2 = await typeAndTime(B, A, ikB, 'Spelling words: cat, dog, sun, map');
    ok(ms2 >= 0 && ms2 < 1500, `and back (${ms2} ms)`);
    await A.p.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 200, w: 380, h: 260 }), ik);
    ok(await eventually(() => sameBoards(A.p, B.p), 4000), 'a window moved: the same on both');
    const page1 = await A.p.evaluate(() => window.__board21.state.boardId);   // (the note's page: adding a page shows the new one)
    await A.p.evaluate(() => window.__board21.pages.add());
    ok(await eventually(async () => await pageCount(B.p) === 2 && await sameBoards(A.p, B.p), 5000), 'a page added: on both');
    // echo: one change, one file each way at most, then quiet
    await A.p.waitForTimeout(3000);
    await Promise.all([A, B].map(d => live(d.p, () => { window.__board21.live.stats.sent = 0; })));
    await A.p.evaluate(([ik, b]) => window.__board21.writer.put(`data:${b}:${ik}`, 'data', { text: 'Echo check' }), [ik, page1]);
    await A.p.waitForTimeout(5000);
    const sa = await live(A.p, () => window.__board21.live.stats.sent), sb = await live(B.p, () => window.__board21.live.stats.sent);
    ok(sa === 1 && sb <= 1, `echo: one change sent ${sa} file from the laptop and ${sb} back`);
    await A.p.waitForTimeout(3000);
    ok(await live(A.p, () => window.__board21.live.stats.sent) === sa && await live(B.p, () => window.__board21.live.stats.sent) === sb, 'then both are quiet');
    // incoming files are checked like a folder's
    const text = await live(A.p, () => window.__board21.live.lastText);
    const check = kind => B.p.evaluate(async ([t, kind]) => {
      const W = window.__board21, o = JSON.parse(t);
      if (kind === 'sum') o.name = 'changed';
      if (kind === 'dev') o.sync.dev = 'zzzzzzzzzzzz';
      if (kind === 'self') o.sync.dev = W.link.dev();
      if (kind === 'board') o.sync.folder = 'otherboard12';
      if (kind === 'old') o.sync.seq = 1;
      if (kind !== 'old') o.sync.seq = Date.now() + 1e6;
      if (kind !== 'sum') { o.sync.sum = ''; o.sync.sum = await W.link.digest(new TextEncoder().encode(W.merge.sumText(o))); }
      return W.live.check(JSON.stringify(o), { dry: true });
    }, [text, kind]);
    ok(typeof text === 'string' && text.includes('"format":"21board"'), 'the laptop’s last text is a device file');
    ok(await check('fine') === 'ok', 'its own text, newer, passes');
    for (const [kind, why] of [['sum', 'a wrong checksum'], ['dev', 'another device’s key'], ['self', 'this device’s own key'], ['board', 'another board'], ['old', 'an older seq']]) {
      const r = await check(kind);
      ok(r !== 'ok' && typeof r === 'string', `refused: ${why} (${r})`);
    }
    // a gzip bomb never fills memory
    const bomb = await B.p.evaluate(async () => { const L = window.__board21.live; try { await L.unpack(await L.math.gzip('0'.repeat(30e6))); return 'taken'; } catch (e) { return e.code; } });
    ok(bomb === 'big', `a gzip bomb past the limit is refused (${bomb})`);
    // three texts of another board in a row: it stops, with a toast
    await hear(B.p);
    for (let i = 0; i < 3; i++) await B.p.evaluate(async t => { const W = window.__board21, o = JSON.parse(t); o.sync.folder = 'otherboard12'; o.sync.seq = Date.now() + 1e6; o.sync.sum = ''; o.sync.sum = await W.link.digest(new TextEncoder().encode(W.merge.sumText(o))); await W.live.take(JSON.stringify(o)); }, text);
    ok(await eventually(async () => (await heard(B.p)).includes('Room 12 laptop has another board now. Live sync stopped.'), 4000), 'three of another board: Live sync stops, and says so');
    ok(await eventually(async () => await liveState(B.p) !== 'live', 4000), 'and it isn’t live');
    for (const d of [A, B]) await d.c.close();

    // ---- with Board Sync on both, on one folder: a change goes live, and the folder's copy later merges nothing again
    const C = await liveDev(browser, 'Room 20 laptop', errors, server), D = await liveDev(browser, 'Room 20 smartboard', errors, server);
    const ikC = await addNote(C.p, 'Field trip');
    await linkFolder(C.p);
    await deliver(C.p, D.p);
    await linkFolder(D.p);
    ok(await eventually(() => sameBoards(C.p, D.p), 6000), 'Board Sync: one board on both through the folder');
    // (the Live sync switch off on both, so this still covers pairing with a code while Board Sync is on)
    ok(await liveSwitch(C.p, false) && await liveSwitch(D.p, false), 'with Board Sync on, Settings › Live sync has its switch');
    await pairLive(C, D);
    const folders = await Promise.all([C, D].map(d => live(d.p, () => window.__board21.link.sync.folder)));
    ok(folders[0] && folders[0] === folders[1], 'paired on one board: both carry it');
    await C.p.waitForTimeout(1500);
    const ms3 = await typeAndTime(C, D, ikC, 'Field trip: bring lunch');
    ok(ms3 >= 0 && ms3 < 1500, `with Board Sync on, a change still goes live (${ms3} ms)`);
    await C.p.waitForTimeout(800);
    await syncNow(C.p);
    await deliver(C.p, D.p);
    await syncNow(D.p);
    ok(await sameBoards(C.p, D.p) && !(await T.copiesOf(D.p)).length, 'the folder’s copy, delivered later, merges nothing again');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [C, D]) await d.c.close();
  }],

  ['Live sync: reconnect (a drop, the guest reloads, the host reloads, Stop, Forget, Erase everything)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ', 'RTUV'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const ik = await addNote(A.p, 'Morning work');
    // The Web Lock is held only while there's live work, so no tab holds it for nothing (Board Sync checks no lock is left).
    const liveLock = p => p.evaluate(() => navigator.locks.query()).then(q => q.held.some(l => l.name === '21board-live'));
    ok(!await liveLock(A.p) && !await liveLock(B.p), 'before pairing: no tab holds the live lock');
    await pairLive(A, B);
    ok(await eventually(() => sameBoards(A.p, B.p), 6000), 'paired: one board');
    const pa = await pairOf(A.p), pb = await pairOf(B.p);
    ok(pa && pb && pa.role === 'host' && pb.role === 'guest' && pa.key === pb.key && pa.key.length === 43 && pa.name === 'Room 12 smartboard', 'both remember the pair, with one key');
    ok(await liveLock(A.p) && await liveLock(B.p), 'while live: each holds the live lock');
    // What the words promise, with Live sync alone: the board is on both devices (review WL-1 and WL-2)
    await openSettings(A.p, ['about']);
    const aboutA = await A.p.locator('#settings .about').innerText();
    ok(/Your work is stored only on your devices\./.test(aboutA), `About names both devices: ${JSON.stringify(aboutA)}`);
    ok(/On all your devices\./.test(await A.p.locator('#settings').innerText()), 'Settings says a style choice goes to the other device too');
    await closeSettings(A.p);
    // a drop: the host's peer connection closes
    await A.p.evaluate(() => window.__board21.live.pc.close());
    ok(await eventually(async () => await liveState(A.p) === 'live' && await liveState(B.p) === 'live' && await live(A.p, () => window.__board21.live.dc && window.__board21.live.dc.readyState === 'open'), 12000), 'a drop: live again, no typing');
    await A.p.waitForTimeout(1500);
    ok(await typeAndTime(A, B, ik, 'Morning work: page 12') >= 0, 'and changes still go');
    // the guest reloads
    await B.p.reload(); await T.boardUp(B.p); await liveWaits(B.p);
    ok(await eventually(async () => await liveState(B.p) === 'live' && await liveState(A.p) === 'live', 12000), 'the guest reloads: live again, no typing');
    ok(await eventually(() => sameBoards(A.p, B.p), 5000) && await pageCount(B.p) === 1, 'the same board, no doubled pages');
    await A.p.waitForTimeout(1500);
    ok(await typeAndTime(A, B, ik, 'Morning work: page 13') >= 0, 'changes go after the reload');
    // a socket drop while live: still live; the host sends its new code; the guest reloads and comes back with it
    server.drop('Room 12 laptop');
    await A.p.waitForTimeout(2500);
    ok(await liveState(A.p) === 'live' && await liveState(B.p) === 'live', 'the host’s socket drops: still live, peer to peer');
    ok(await eventually(async () => { const g = await pairOf(B.p), h = await live(A.p, () => window.__board21.live.first); return !!(g && h && g.code === h); }, 8000), 'the host registers again and the guest learns its new code');
    await B.p.reload(); await T.boardUp(B.p); await liveWaits(B.p);
    ok(await eventually(async () => await liveState(B.p) === 'live', 12000), 'then the guest reloads and comes back with it');
    // the host reloads: its code is gone. Both say Not connected.
    await A.p.reload(); await T.boardUp(A.p); await liveWaits(A.p);
    ok(await eventually(async () => await liveState(A.p) === 'away' && await liveState(B.p) === 'away', 15000), 'the host reloads: both not connected');
    const ra = await rowText(A.p);
    ok(ra.includes('Not connected') && /Last connected to Room 12 smartboard at .+\. Show or enter a code to connect again\./.test(ra) && ra.includes('Forget'), `the row: ${ra}`);
    await closeSettings(A.p);
    await pairLive(A, B);
    ok(await eventually(() => sameBoards(A.p, B.p), 5000) && await pageCount(A.p) === 1 && await pageCount(B.p) === 1, 'the whole code again: both carry the same board, no doubled pages');
    // Stop: both stop and forget; the boards stay
    await hear(B.p);
    await openSettings(A.p);
    await A.p.click('#settings [data-act="live-stop"]');
    ok((await A.p.locator('#modal .modal-card').innerText()).includes('Both devices keep the board as it is now.'), 'Stop asks first');
    await A.p.locator('#modal .modal-actions .btn', { hasText: 'Stop' }).click();
    ok(await eventually(async () => await liveState(A.p) === 'off' && await liveState(B.p) === 'off', 6000), 'Stop: both off');
    ok(!await pairOf(A.p) && !await pairOf(B.p), 'both forget the pair');
    ok(await eventually(async () => !await liveLock(A.p) && !await liveLock(B.p), 3000), 'after Stop: the live lock is let go on both');
    ok(await eventually(async () => (await heard(B.p)).includes('Room 12 laptop stopped live sync.'), 3000), 'the other says so');
    ok(await sameBoards(A.p, B.p) && (await notesText(B.p)).includes('Morning work'), 'the boards stay as they are');
    // Forget, while not live: this device forgets
    await closeSettings(A.p);
    await pairLive(A, B);
    await A.p.reload(); await T.boardUp(A.p); await liveWaits(A.p);
    await eventually(async () => await liveState(B.p) === 'away', 15000);
    await openSettings(B.p);
    await B.p.click('#settings [data-act="live-forget"]');
    ok(await eventually(async () => !await pairOf(B.p) && await liveState(B.p) === 'off', 3000), 'Forget: this device forgets');
    ok(!!await pairOf(A.p), 'the other still remembers until it hears');
    // Erase everything forgets
    await openSettings(A.p, 'advanced');
    await A.p.click('#settings [data-act="erase"]');
    await A.p.waitForSelector('#modal', { state: 'visible' });
    ok((await A.p.locator('#modal .modal-card').innerText()).includes('Live sync stops. The other device keeps the board.'), 'Erase everything says Live sync stops (review WL-10)');
    await A.p.locator('#modal .modal-actions .btn', { hasText: /^Erase everything$/ }).click();
    ok(await eventually(async () => !await pairOf(A.p) && await liveState(A.p) === 'off', 6000), 'Erase everything: the pair is gone');
    const exp = await A.p.evaluate(async () => JSON.stringify(await window.__board21.buildExport('all')));
    ok(!exp.includes('link:live') && !exp.includes('"pair"'), 'Export never holds link:live');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],

  ['Live sync: words and layout (the rows and cards at 1366, 1920, and 1024 wide, Size 100% and 200%)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server, { dpr: 2 }), B = await liveDev(browser, 'Room 12 smartboard', errors, server, { dpr: 2 });
    const fits = fitsIn;
    const sizes = [[1366, 768], [1920, 1080], [1024, 768]];
    for (const [w, h] of sizes) {
      for (const d of [A, B]) await d.p.setViewportSize({ width: w, height: h });
      for (const scale of [1, 2]) {
        await A.p.evaluate(s => window.__board21.setBoardScale(s), scale);
        await A.p.waitForTimeout(300);
        await openSettings(A.p);
        await A.p.locator('#settings .live-group').scrollIntoViewIfNeeded();
        const r1 = await fits(A.p, '#settings .live-group');
        ok(!r1.length, `${w} × ${h} at ${scale * 100}%: the row before pairing fits${r1.length ? ': ' + r1.join('; ') : ''}`);
        if (scale === 1) await A.p.screenshot({ path: path.join(OUT, `live-row-off-${w}.png`) });
        await A.p.click('#settings [data-act="live-show"]');
        await A.p.waitForFunction(() => /\S{4} \S{4}/.test((document.querySelector('#live-card .lv-code') || {}).textContent || ''));
        const r2 = await fits(A.p, '#live-card .lv-card');
        ok(!r2.length, `${w} × ${h} at ${scale * 100}%: Your code fits, in one line${r2.length ? ': ' + r2.join('; ') : ''}`);
        if (scale === 1) { await A.p.waitForTimeout(250); await A.p.screenshot({ path: path.join(OUT, `live-show-code-${w}.png`) }); }
        await A.p.click('#live-card [data-lv="cancel"]');
        await openSettings(A.p);
        await A.p.click('#settings [data-act="live-enter"]');
        await A.p.fill('#live-card input', 'ZZZZ AAAA');
        await A.p.click('#live-card [data-lv="connect"]');
        await cardSays(A, 'That code didn’t work.');
        const r3 = await fits(A.p, '#live-card .lv-card');
        ok(!r3.length, `${w} × ${h} at ${scale * 100}%: Enter code with its message fits${r3.length ? ': ' + r3.join('; ') : ''}`);
        if (scale === 1) { await A.p.waitForTimeout(250); await A.p.screenshot({ path: path.join(OUT, `live-enter-code-${w}.png`) }); }
        await A.p.click('#live-card [data-lv="cancel"]');
      }
      await A.p.evaluate(() => window.__board21.setBoardScale(1));
    }
    await A.p.setViewportSize({ width: 1366, height: 768 }); await B.p.setViewportSize({ width: 1366, height: 768 });
    await closeSettings(A.p);
    await pairLive(A, B);
    await openSettings(A.p);
    const r4 = await fits(A.p, '#settings .live-group');
    ok(!r4.length, `1366 × 768: the live row fits${r4.length ? ': ' + r4.join('; ') : ''}`);
    await A.p.locator('#settings .live-group').scrollIntoViewIfNeeded();
    await A.p.screenshot({ path: path.join(OUT, 'live-row-live-1366.png') });
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],

  ['Live sync: a board with pages joins one on Board Sync, an iPad without Board Sync, pictures, Board history at its own pace, and two folders', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 iPad', errors, server, { ipad: true });
    ok(await B.p.evaluate(() => !window.__board21.link.supported), 'the iPad has no Board Sync');
    const row = await rowText(B.p);
    ok(row.includes('Connect another device') && row.includes('Show code'), `and it has Live sync: ${row}`);
    await closeSettings(B.p);
    const ikA = await addNote(A.p, 'Spelling words');
    await addNote(B.p, 'Lunch count');
    await linkFolder(A.p);   // (a board on Board Sync stays, and a device that never synced joins it. Two boards with pages and no folder ask: see live-sync-review.js)
    await liveSwitch(A.p, false);   // (an iPad pairs with a code: the laptop's switch off first)
    await A.p.waitForTimeout(500);
    await pairLive(A, B);
    ok(await eventually(async () => { const a = await notesText(A.p), b = await notesText(B.p); return [a, b].every(t => t.includes('Spelling words') && t.includes('Lunch count')); }, 8000), 'the laptop’s board is on Board Sync and the iPad never synced: the iPad’s page joins, and both have both notes');
    ok(await eventually(() => sameBoards(A.p, B.p), 6000) && await pageCount(A.p) === 2, 'one board of two pages on both');
    // (the iPad shows the laptop's page, where the note is)
    const uidA = await A.p.evaluate(() => window.__board21.state.board.uid);
    await B.p.evaluate(async uid => { const W = window.__board21; for (const [b, i] of W.pages.info) if (i.uid === uid && b !== W.state.boardId) await W.pages.go(b); }, uidA);
    await B.p.waitForTimeout(800);
    const wid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ikA), ikB = await ikOf(B.p, wid);
    await A.p.waitForTimeout(1500);
    ok(await typeAndTime(A, B, ikA, 'Spelling words: cat') >= 0, 'changes reach the iPad');
    await B.p.waitForTimeout(1500);
    ok(await typeAndTime(B, A, ikB, 'Spelling words: cat, dog') >= 0, 'and come back from it');
    // Board history: taking turns on one note doesn't save a version before every merge. The automatic pace holds.
    await Promise.all([A, B].map(d => d.p.evaluate(() => { const H = window.__board21.history, cap = H.capture.bind(H); window.__mergeSaves = 0; H.capture = function (kind, o) { if (o && o.reason === 'merge') window.__mergeSaves++; return cap(kind, o); }; })));
    for (let i = 0; i < 6; i++) {
      await A.p.waitForTimeout(400); await typeAndTime(A, B, ikA, `Turn ${i} on the laptop`);
      await B.p.waitForTimeout(400); await typeAndTime(B, A, ikB, `Turn ${i} on the iPad`);
    }
    const saves = await Promise.all([A, B].map(d => d.p.evaluate(() => window.__mergeSaves)));
    ok(saves[0] <= 1 && saves[1] <= 1, `taking turns on one note 12 times: at most one version each before a merge (${saves.join(', ')})`);
    // pictures: one in a window travels inside the file; a background photo is brought from the other device
    const big = await T.drawPic(A.p, 360, 270, 'image/png', { noise: 255 }), url = `data:image/png;base64,${big.toString('base64')}`;
    const ikP = await T.addWin(A.p, 'youtube-player');
    await T.picOpen(A.p, T.picFile('Big.png', big, 'image/png'), ikP);
    const pwid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ikP);
    const winOn = async (p, w) => { for (const pg of Object.values(await shownBoard(p))) if (pg.wins[w]) return pg.wins[w]; return null; };
    ok(big.length > 32768 && await eventually(async () => JSON.stringify((await winOn(B.p, pwid)) || {}).includes(url), 8000), `a picture in a window, over 32 KB, shows on the iPad (${Math.round(big.length / 1024)} KB)`);
    const png = await A.p.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#16a34a'; g.fillRect(0, 0, 400, 300); return c.toDataURL('image/png'); });
    await A.p.setInputFiles('#photo-input', { name: 'grass.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64') });
    ok(await eventually(async () => { const a = (await shownBoard(A.p))[uidA], b = (await shownBoard(B.p))[uidA]; return !!(a && a.photo && b && b.photo === a.photo); }, 10000), 'a background photo set on the laptop shows on the iPad, which has no folder');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
    // two devices that sync through two different Board Sync folders can't connect
    const C = await liveDev(browser, 'Room 20 laptop', errors, server), D = await liveDev(browser, 'Room 20 smartboard', errors, server);
    await addNote(C.p, 'Field trip'); await linkFolder(C.p); await liveSwitch(C.p, false);
    await addNote(D.p, 'Book club'); await linkFolder(D.p); await liveSwitch(D.p, false);
    await pairLive(C, D, { wait: false });
    ok(await cardSays(D, 'These sync through different folders. Pick the same Board Sync folder on both.'), `two folders: ${await cardText(D.p)}`);
    ok(await cardSays(C, 'These sync through different folders. Pick the same Board Sync folder on both.'), `two folders: the device that showed the code says why too: ${await cardText(C.p)}`);
    ok(await liveState(C.p) !== 'live' && await liveState(D.p) !== 'live' && await live(C.p, () => window.__board21.live.stats.got) === 0 && await live(D.p, () => window.__board21.live.stats.got) === 0, 'neither is live, and nothing crossed');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [C, D]) await d.c.close();
  }],

  // The teacher's own images (board.js, MyImages): pins no one sees, whose files the other device asks for by name.
  ['Live sync: the teacher’s own images, with no folder (added, renamed, and deleted on either device, a small one too, and one in To Do)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 iPad', errors, server, { ipad: true });
    const png = async (w, h, o) => 'data:image/png;base64,' + (await T.drawPic(A.p, w, h, 'image/png', o)).toString('base64');
    const add = (d, src, name) => d.p.evaluate(([s, n]) => window.__board21.images.add(s, n), [src, name]);
    const mine = d => d.p.evaluate(() => window.__board21.images.list().map(x => `${x.id.slice(4, 10)} ${x.name}`).sort().join(', '));
    const both = async (names, ms = 8000) => { const is = async () => { const a = await mine(A); return a === await mine(B) && a.replace(/[0-9a-f]{6} /g, '').split(', ').filter(Boolean).sort().join() === names; }; return await eventually(is, ms) || (console.log(`    (${await mine(A)} | ${await mine(B)})`), false); };
    const bus = await png(300, 200, { noise: 255 }), src = (d, id) => d.p.evaluate(id => (window.__board21.images.byId(id) || {}).src || '', id);
    const busId = await add(A, bus, 'Bus'), ik = await T.addWin(A.p, 'todo');
    // (picked in To Do, as a teacher does)
    await seedWin(A.p, ik, { title: '', items: [{ id: 'a', name: 'Bus', emoji: '', done: false }] });
    await A.p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#list .emoji').first().click();
    await A.p.locator('#emoji-sheet .b21ep-tab[data-tab="mine"]').click(); await A.p.locator(`#emoji-sheet .b21ep-cell[data-ch="${busId}"]`).click();
    const wid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik);
    await pairLive(A, B);
    ok(await both('Bus'), 'an image added before they meet is on both');
    ok(bus.length > 32768 && await src(B, busId) === bus, `and it’s the same image, byte for byte (${Math.round(bus.length / 1024)} KB)`);
    const shows = async d => { const k = await ikOf(d.p, wid); return !!k && await d.p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('img[data-b21-img]').first().evaluate(i => i.naturalWidth > 0).catch(() => false); };
    ok(await eventually(() => shows(B), 8000), 'To Do shows it on the iPad');
    const plantId = await add(A, await png(24, 24), 'Plant');
    ok(await both('Bus,Plant'), 'a small one added while live is too');
    await add(B, await png(200, 300, { noise: 255 }), 'Goat');
    ok(await both('Bus,Goat,Plant'), 'and one added on the iPad');
    await B.p.evaluate(id => window.__board21.images.rename(id, 'School bus'), busId);
    ok(await both('Goat,Plant,School bus'), 'a new name goes across');
    await A.p.evaluate(id => window.__board21.images.remove(id), plantId);
    ok(await both('Goat,School bus'), 'one deleted goes from both');
    await A.p.waitForTimeout(2500);   // (rounds go on for a while: it must not come back)
    ok(await both('Goat,School bus', 500), 'and stays gone');
    ok(await B.p.evaluate(() => window.__board21.pins.shown().length === 0 && window.__board21.state.insts.size === 1), 'no pin or window comes of them');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],

  ['Live sync: safety and the rest (a message before the proof, an older build, a middle box, two tabs, Lock, and the matching service restarting)', async (browser) => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE', 'FGHJ', 'MNPQ', 'RTUV', 'WXYZ'] });
    const rawPeer = label => T.rawPeer(browser, server, label);
    const raw = rawOf;
    const H = await liveDev(browser, 'Room 12 laptop', errors, server);
    await addNote(H.p, 'Morning work');
    // a stranger's file before any proof: the connection is closed, and nothing is taken
    let code = await showCode(H);
    const X = await rawPeer('stranger');
    await X.p.evaluate(c => window.rawGuest(c, 'file'), code.split(' ')[0]);
    ok(await eventually(async () => (await raw(X.p)).closed, 6000), 'a file sent before the proof: the connection is closed');
    ok(await live(H.p, () => window.__board21.live.stats.got) === 0 && await liveState(H.p) === 'showing', 'nothing is taken, and the code stays for the real device');
    // an older build: a peer that needs a newer 21Board is told
    await X.c.close();
    const Y = await rawPeer('newer');
    await Y.p.evaluate(c => window.rawGuest(c, 'old'), code.split(' ')[0]);
    ok(await cardSays(H, 'Update 21Board on this device to connect.'), `a peer from a newer 21Board: ${await cardText(H.p)}`);
    ok(await eventually(async () => (await raw(Y.p)).got.some(m => m.op === 'bye' && m.why === 'old'), 4000), 'and the other is told why');
    await Y.c.close();
    await H.p.click('#live-card [data-lv="cancel"]');
    // a middle box: the matching service sends the device that types the code to a relay, which connects to the code's
    // device itself and copies every message across. Each side's proof names its own connection, so both fail.
    const G = await liveDev(browser, 'Room 12 smartboard', errors, server);
    code = await showCode(H);
    server.mitm(code.split(' ')[0], 'relay');
    const M = await rawPeer('relay');
    await M.p.evaluate(c => window.rawRelay(c), code.split(' ')[0]);
    await H.p.waitForTimeout(800);
    await enterCode(G, code);
    ok(await cardSays(G, 'That code didn’t work. Check it and try again.', 12000), `a middle box with the right code: ${await cardText(G.p)}`);
    ok((await raw(M.p)).relayed >= 3, `the relay passed the messages on (${(await raw(M.p)).relayed})`);
    ok(await liveState(H.p) === 'showing' && await liveState(G.p) !== 'live' && await live(H.p, () => window.__board21.live.stats.got) === 0 && await live(G.p, () => window.__board21.live.stats.got) === 0, 'neither is live, and neither took a file');
    server.relay = null;
    await M.c.close();
    await H.p.click('#live-card [data-lv="cancel"]');
    await G.c.close();
    // two tabs: one holds the link; a change in the other goes; closing the first, the second takes over
    const B = await liveDev(browser, 'Room 14 smartboard', errors, server), A = await liveDev(browser, 'Room 14 laptop', errors, server);
    const ik = await addNote(B.p, 'Reading groups');
    const A2 = await A.c.newPage();
    A2.on('pageerror', e => errors.push('the second tab: ' + e.message));
    await A2.goto(BASE); await T.boardUp(A2); await syncWaits(A2, { idle: 2500 }); await liveWaits(A2);
    await pairLive(B, A);
    ok(await eventually(async () => (await notesText(A2)).includes('Reading groups'), 6000), 'the second tab shows the board too');
    const r2 = await rowText(A2);
    ok(r2.includes('Live with Room 14 smartboard'), `the second tab’s row: ${r2}`);
    await closeSettings(A2);
    ok(server.open('Room 14 laptop').length <= 1, 'one socket for the device, not one a tab');
    await A2.waitForTimeout(1500);
    const ms = await typeAndTime({ p: A2 }, B, ik, 'Reading groups: red, blue, and green');
    ok(ms >= 0 && ms < 3000, `a change in the second tab reaches the other device (${ms} ms)`);
    await A.p.close();
    ok(await eventually(async () => await liveState(A2) === 'live' && await liveState(B.p) === 'live', 15000), 'the first tab closes: the second takes over and is live again, no typing');
    const ikA2 = await ikOf(A2, await B.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
    await A2.waitForTimeout(1500);
    ok(await typeAndTime({ p: A2 }, B, ikA2, 'Reading groups: after the tab closed') >= 0, 'and changes still go');
    // Lock: the other device's changes still show
    await lockBoard(A2);
    await B.p.waitForTimeout(1500);
    ok(await typeAndTime(B, { p: A2 }, ik, 'Reading groups: while locked') >= 0, 'locked: the other device’s changes still show');
    await unlockBoard(A2);
    // the matching service restarts: still live; the code's device registers again, and the other learns its new code
    server.restart();
    await B.p.waitForTimeout(2500);
    ok(await liveState(A2) === 'live' && await liveState(B.p) === 'live', 'the matching service restarts: still live, peer to peer');
    ok(await eventually(async () => { const g = await pairOf(A2), h = await live(B.p, () => window.__board21.live.first); return server.open('Room 14 smartboard').length === 1 && !!(g && h && g.code === h); }, 8000), 'the code’s device registers again, and the other learns its new code');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [H, A, B]) await d.c.close();
  }]
  ];
};
