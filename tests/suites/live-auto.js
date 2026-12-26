// Live sync that pairs itself through Board Sync (labs): each open device writes a small live file of its own in the
// folder, and the device that knocks holds a 21Cast code the other dials. No typing. Every socket to 21cast.ccsd21.org
// is answered by the stand-in (matchServer), never the real one. Drive is the fake one: deliver() brings files across.
'use strict';
module.exports = T => {
  const {
    ok, openSettings, addNote, sameBoards, hear, heard, eventually, deliver, putText, fileText, ownFile, syncWaits, linkFolder,
    exchange, boardUp, castHits, matchServer, CAST16, liveDev, autoWaits, liveName, liveRecord, liveWrites, settleRounds, roundsRun,
    liveSwitch, typeAndTime, fitsIn, rawPeer, rawOf, pairLive, BASE
  } = T;
  const CAST27 = 'ACDEFGHJKMNPQRTUVWXYZ234679', RATE = 'Too many tries. Wait a minute, then try again.';

  // ---- the stand-in on its own: a socket that's only a list of what it heard
  const fakeWs = () => {
    const w = { got: [], closed: null };
    w.send = t => w.got.push(JSON.parse(t));
    w.close = o => { w.closed = (o && o.code) || 1000; };
    w.onMessage = f => { w.on = f; };
    w.onClose = f => { w.off = f; };
    w.say = m => w.on(JSON.stringify(m));
    return w;
  };
  const conn = (srv, label, o) => { const w = fakeWs(); return { w, c: srv.accept(w, label, o) }; };
  const receiver = (srv, label, o) => { const x = conn(srv, label, o); x.w.say({ type: 'registerReceiver' }); x.code = (x.w.got.find(m => m.type === 'codeRegistered') || {}).code; return x; };
  // registerSender: what came back since, as a function (a check that waits answers later)
  const tryCode = (x, code) => { const n = x.w.got.length; x.w.say({ type: 'registerSender', code }); return () => x.w.got.slice(n); };
  const kinds = got => got.map(m => m.type === 'error' ? `${m.errorType}:${m.message}` : m.type).join(' | ');
  const upTo = (srv, t) => srv.advance(Math.max(0, t - srv.now()));   // the stand-in's clock moved on to t

  // ---- devices on one folder
  // A device of the Live sync suites with pairing's short waits, watching Live's card, linked to its folder (link: false
  // leaves that to the test). opts as liveDev's, and waits.
  const autoDev = async (browser, label, errors, server, opts = {}) => {
    const d = await liveDev(browser, label, errors, server, opts);
    d.waits = opts.waits || {};
    if (opts.kiosk || opts.ipad) return d;
    await autoWaits(d.p, d.waits); await watchCard(d.p); await hear(d.p); await watchToasts(d.p);
    // (a note, so Board Sync writes its device file: an untouched board writes none, and a live file whose device has no
    // device file is ignored, design 2.2 and A11. Board history's version 15 s after opening is skipped, as an untouched
    // board makes none, so A2 counts only what Live does.)
    await d.p.evaluate(() => { window.__board21.history.cfgv.skipOpen = true; });
    await addNote(d.p, label);
    if (opts.link !== false) await linkUp(d);
    return d;
  };
  // Linked to its folder, and its start written: Live writes its live file once the first round is done and its next
  // second comes, a moment after linkFolder resolves.
  const linkUp = async d => { await linkFolder(d.p); await eventually(async () => !!(await liveRecord(d.p)), 5000); };
  // The page loads again: its waits, its watchers, and its folder linked again (the fake folder isn't kept by a reload).
  const reloadDev = async d => {
    await d.p.reload(); await boardUp(d.p); await syncWaits(d.p, { idle: 2500 }); await autoWaits(d.p, d.waits); await watchCard(d.p); await hear(d.p); await watchToasts(d.p);
    await linkFolder(d.p);
  };
  // Every toast a page shows, repeats too (hear keeps each words once): [{text, no}], no: the browser never translates it.
  // liveToasts(p, from): how many said “Live with …” since the from-th.
  const watchToasts = p => p.evaluate(() => {
    window.__toasts = [];
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('toast')) window.__toasts.push({ text: n.textContent.trim(), no: n.getAttribute('translate') === 'no' }); })
      .observe(document.getElementById('toasts'), { childList: true });
  });
  const toasts = p => p.evaluate(() => (window.__toasts || []).slice());
  const liveToasts = async (p, from = 0) => (await toasts(p)).slice(from).filter(t => /^Live with /.test(t.text)).length;
  // Typing means Live's card (Show code, Enter code, Allow?). cards(p): how many times it opened. Auto needs none.
  const watchCard = p => p.evaluate(() => {
    window.__cards = 0;
    const look = () => { const c = document.getElementById('live-card'), open = !!(c && c.classList.contains('open')); if (open && !window.__cardOpen) window.__cards++; window.__cardOpen = open; };
    new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
  const cards = p => p.evaluate(() => window.__cards || 0);
  const devOf = p => p.evaluate(() => window.__board21.link.dev());
  // Google Drive brings a's live file to b (all: its device file too).
  const bringLive = async (a, b, o = {}) => deliver(a.p, b.p, Object.assign({ files: [await liveName(a.p)] }, o));
  const bringAll = async (a, b) => deliver(a.p, b.p, { files: [await ownFile(a.p), await liveName(a.p)].filter(Boolean) });
  // The first device links alone, Drive brings its files, and the second links: what each sees at its start. Then Drive
  // brings the second's device file back (a live file counts only once its device's file is there, design 2.2).
  const setUp = async (first, second) => { await linkUp(first); await bringAll(first, second); await linkFolder(second.p); await deliver(second.p, first.p); };
  // What the stand-in heard from label (a message type), and told label.
  const said = (srv, label, type) => srv.frames.filter(f => f.from === label && f.text.includes(`"type":"${type}"`)).length;
  const told = (srv, label, type) => srv.frames.filter(f => f.to === label && f.type === type).length;
  const isLive = d => d.p.evaluate(() => { const L = window.__board21.live; return L.open() && !!L.dc && L.dc.readyState === 'open'; }).catch(() => false);
  const bothLive = (a, b, ms = 10000) => eventually(async () => await isLive(a) && await isLive(b), ms);
  const devId = d => devOf(d.p);
  // [the lower, the higher] of two devices, by device id
  const byId = async (a, b) => (await devId(a)) < (await devId(b)) ? [a, b] : [b, a];
  // Google Drive brings each one's live file to the other, again and again, until both are live (or ms goes by).
  const pump = async (a, b, ms = 12000) => {
    for (const end = Date.now() + ms; Date.now() < end; await a.p.waitForTimeout(600)) {
      if (await isLive(a) && await isLive(b)) return true;
      await bringLive(a, b); await bringLive(b, a);
    }
    return await isLive(a) && await isLive(b);
  };
  // first links alone, then second (which knocks first at its start), and Drive brings the live files until they're live
  const goLive = async (first, second, ms) => { await setUp(first, second); return pump(first, second, ms); };
  const knockOf = async (d, of = d) => ((await liveRecord(d.p, of.p)) || {}).knock || null;
  const pubOf = async d => ((await liveRecord(d.p)) || {}).pub || null;
  // a knock from a new start (a key other than pub0): not the one a page before it left in the file
  const knocksAnew = (d, forDev, pub0, ms = 8000) => eventually(async () => { const r = await liveRecord(d.p); return !!r && !!r.pub && r.pub !== pub0 && !!r.knock && r.knock.for === forDev; }, ms);
  // a device's knock shows in its own folder (for: only one for that device; k0: a knock already there doesn't count, as a
  // knock that went live stays in the file until the next write)
  const knocks = (d, forDev, ms = 8000, k0 = null) => eventually(async () => { const k = await knockOf(d); return !!k && (!forDev || k.for === forDev) && (!k0 || k.pid !== k0.pid); }, ms);
  const dials = (srv, d) => said(srv, d.label, 'registerSender');
  // Its own count of wrong codes today (link:live.wrong.n).
  const ownWrong = async d => (((await liveStore(d.p)) || {}).wrong || {}).n || 0;
  // The device sleeps: its page stops (no timers, no messages), and its network goes (the stand-in closes its sockets;
  // silent: they stop carrying anything, with no close). wakeDev: its clock moved on by ms, then it runs again.
  // (Chrome still runs a frozen page's network tasks, so its live channel would go on answering pings: what it sends there
  // is dropped while it sleeps, as a sleeping device's network sends nothing.)
  const sleepDev = async (d, srv, silent) => {
    await d.p.evaluate(() => {
      window.__asleep = true;
      if (window.__sleepWrap) return;
      window.__sleepWrap = true;
      const send = RTCDataChannel.prototype.send;
      RTCDataChannel.prototype.send = function (x) { if (window.__asleep) return; return send.call(this, x); };
    });
    d.cdp = d.cdp || await d.c.newCDPSession(d.p);
    await d.cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
    if (silent) srv.silentDrop(d.label); else srv.drop(d.label);
  };
  const wakeDev = async (d, ms) => { await tick(d.p, ms); await d.p.evaluate(() => { window.__asleep = false; }); await d.cdp.send('Page.setWebLifecycleState', { state: 'active' }); };
  // The page hidden (another tab in front, or the screen off), or shown again.
  const hide = (p, on) => p.evaluate(on => { if (on) Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); else delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }, on);
  // A knocker that opens, knocks T at its start, and is gone before Drive brings its knock: its live file and device
  // file as they were ({name: text}), or null if it never knocked. T's Drive then brings them (putFiles).
  const deadKnock = async (browser, T, label, errors, srv, opts = {}) => {
    const K = await autoDev(browser, label, errors, srv, Object.assign({ link: false }, opts));
    await bringAll(T, K); await linkFolder(K.p);
    const got = await knocks(K, await devId(T)), name = await liveName(K.p), own = await ownFile(K.p);
    const files = got ? { [name]: await fileText(K.p, name), [own]: await fileText(K.p, own) } : null;
    await K.c.close();
    return files;
  };
  const roleOf = d => d.p.evaluate(() => window.__board21.live.role);
  const hostFirst = async (a, b) => (await roleOf(a)) === 'host' ? [a, b] : [b, a];
  const noCards = async (...ds) => { for (const d of ds) if (await cards(d.p)) return false; return true; };
  // What the page sends on its live channel from now on (sentBye: a bye with that why).
  const watchBye = p => p.evaluate(() => {
    window.__dcSent = [];
    if (window.__dcWatch) return;
    window.__dcWatch = true;
    const send = RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = function (d) { if (typeof d === 'string') window.__dcSent.push(d); return send.call(this, d); };
  });
  const sentBye = (p, why) => p.evaluate(why => (window.__dcSent || []).some(t => { try { const m = JSON.parse(t); return m.op === 'bye' && m.why === why; } catch (e) { return false; } }), why);
  // Settings › Live sync says the row key (and hint, '' for none) within ms: {is, st}.
  const statusIs = async (d, key, name, hint, ms = 6000) => {
    let st = null;
    for (const end = Date.now() + ms; ;) {
      st = await status(d.p);
      if (st.lbl === await word(d.p, key, name) && (hint === undefined || st.hint === (hint ? await word(d.p, hint, name) : ''))) return { is: true, st };
      if (Date.now() > end) return { is: false, st };
      await d.p.waitForTimeout(700);
    }
  };
  const putFiles = async (d, files) => { for (const [n, t] of Object.entries(files || {})) await putText(d.p, n, t); };
  // Every word of Settings › Live sync, from board-words.js (ui), with {name} filled in.
  const word = (p, key, name) => p.evaluate(([key, name]) => { const w = ((self.BOARD21_WORDS || {}).board || {})[key], n = name || ''; return w ? w.en.replace('{name}', n).replace('{Name}', n.charAt(0).toUpperCase() + n.slice(1)) : `(no ${key} row)`; }, [key, name]);
  // Settings › Live sync: the status line and its hint, then Settings closed.
  const status = async p => {
    await openSettings(p);
    const t = await p.evaluate(() => { const g = document.querySelector('#settings .live-row'); return { lbl: g ? ((g.querySelector('.lbl') || {}).textContent || '').trim() : '', hint: g ? ((g.querySelector('.hint') || {}).textContent || '').trim() : '' }; });
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    return t;
  };
  const liveStore = p => p.evaluate(async () => { const r = (await window.__board21.store.getAll()).find(x => x.key === 'link:live'); return r ? r.value : null; });
  // A device's clock moved on by ms (Date.now and new Date, CLOCK).
  const tick = (p, ms) => p.evaluate(ms => localStorage.setItem('test-clock', String((+localStorage.getItem('test-clock') || 0) + ms)), ms);
  // Board Sync's state on a device: its seq, its device file as it is in its folder, Board history's versions, and the last backup.
  const kept = async p => ({ seq: await p.evaluate(() => (window.__board21.link.sync || {}).seq || 0), file: await fileText(p, await ownFile(p)),
    hist: await p.evaluate(() => window.__board21.history.metas.length), backup: await p.evaluate(() => window.__board21.state.settings.lastBackupAt || 0) });
  const sameKept = (a, b) => a.seq === b.seq && a.file === b.file && a.hist === b.hist && a.backup === b.backup;
  const sentFiles = p => p.evaluate(() => window.__board21.live.stats.sent);
  const noErrors = errors => { if (errors.length) ok(false, 'no page errors: ' + errors.join(' | ')); };

  return [
  ['Live sync through the folder: the 21Cast stand-in’s own rules (S1–S5, no browser)', async () => {
    const stand = (o = {}) => matchServer(Object.assign({ still: true }, o));   // (its clock moves only with advance: no real ms between a check and its wait)
    // ---- S1: the old server stays the default; the new one sends the 16 and takes codeLength 4 to 8
    const old = stand(), a = receiver(old, 'a'), g = conn(old, 'g');
    const cfg = x => x.w.got[0] || {};
    ok(old.mode === 'old' && cfg(a).type === 'config' && cfg(a).codeChars === CAST27 && cfg(a).codeLength === 4 && new RegExp(`^[${CAST27}]{4}$`).test(a.code || ''), `S1: stand() is the old server: config first, 27 codeChars, codes of 4 (${JSON.stringify(cfg(a))}, ${a.code})`);
    const replies = [];
    for (let i = 0; i < 40; i++) replies.push(...tryCode(g, 'ZZZZ')());
    ok(replies.length === 40 && replies.every(m => m.type === 'error' && m.message === 'Code ZZZZ not found or expired.') && old.wrong() === 0, `S1: the old server answers 40 wrong codes at once, with no limit, and counts none (${replies.length} answers, wrong ${old.wrong()})`);
    const lens = [4, 6, 8].map(n => { const s = stand({ mode: 'new', codeLength: n }), r = receiver(s, 'r'); return cfg(r).codeChars === CAST16 && cfg(r).codeLength === n && new RegExp(`^[${CAST16}]{${n}}$`).test(r.code || ''); });
    const refuse = [3, 9].map(n => { try { stand({ mode: 'new', codeLength: n }); return false; } catch (e) { return true; } });
    ok(lens.every(Boolean) && refuse.every(Boolean), `S1: mode 'new' sends the 16 codeChars and codes of 4, 6, or 8, and refuses a codeLength of 3 or 9 (${lens.join()} / ${refuse.join()})`);

    // ---- S2: the new server's guessing rules, on one address
    const srv = stand({ mode: 'new', codes: ['ACEH', 'CEHK'] }), R = receiver(srv, 'r'), R2 = receiver(srv, 'r2'), G = conn(srv, 'g');
    const first3 = [0, 1, 2].map(() => kinds(tryCode(G, 'KMPR')()));
    ok(first3.every(k => k === 'general:Code KMPR not found or expired.'), `S2: a connection’s first 3 wrong codes are answered at once (${first3.join(' / ')})`);
    // (each wait is measured from just before its check; here the stand-in's clock moves only with advance())
    const steps = [1000, 2000, 4000, 8000].map(ms => { const t0 = srv.now(), got = tryCode(G, 'KMPR'); const early = got().length; upTo(srv, t0 + ms - 1); const before = got().length; upTo(srv, t0 + ms + 1); return early === 0 && before === 0 && got().length === 1; });
    ok(steps.every(Boolean), `S2: then each answer waits 1, 2, 4, and 8 s (${steps.join()})`);
    const over = tryCode(G, 'KMPR')();
    ok(over.length === 1 && over[0].errorType === 'rateLimited' && over[0].message === RATE && srv.wrong() === 7, `S2: a check that would wait past 8 s gets rateLimited at once, and isn’t counted (${kinds(over)}, wrong ${srv.wrong()})`);
    const bad = conn(srv, 'h'), inv = kinds(tryCode(bad, 'ACE')());
    ok(inv === 'general:Invalid code.' && srv.wrong() === 8, `S2: “Invalid code.” counts (${inv}, wrong ${srv.wrong()})`);
    const T1 = conn(srv, 't1'); tryCode(T1, 'ACEH');
    const T2 = conn(srv, 't2'), u1 = kinds(tryCode(T2, 'ACEH')()), u2 = kinds(tryCode(T2, 'ACEH')());
    ok(u1 === 'general:Code ACEH is already in use.' && u2 === u1 && srv.wrong() === 9, `S2: a code in use, tried again on one connection, is charged once (${u1}; wrong ${srv.wrong()})`);
    const K = conn(srv, 'k');
    for (let i = 0; i < 3; i++) tryCode(K, 'MPRW');
    const right = tryCode(K, 'CEHK'), early = right().length; srv.advance(1000);
    const rk = kinds(right()), after = kinds(tryCode(K, 'MPRY')());
    ok(early === 0 && rk === 'codeAccepted' && after === 'general:Code MPRY not found or expired.', `S2: a right code waits its turn, then resets the connection’s waits (${rk}, then ${after} at once)`);
    const H = conn(srv, 'home', { addr: 'home' }); tryCode(H, 'WY23');
    ok(srv.wrong('home') === 1 && srv.wrong() === 13, `S2: every device shares one address unless addr says otherwise, and wrong(addr) counts each (home ${srv.wrong('home')}, school ${srv.wrong()})`);

    // ---- S3: a paired sender that sends nothing, and a pairing that never connects
    const s3 = stand({ mode: 'new', codes: ['ACEH'] }), R3 = receiver(s3, 'r'), Q = conn(s3, 'q');
    const t3 = s3.now(); tryCode(Q, 'ACEH');
    upTo(s3, t3 + 4999); const q0 = Q.w.got.filter(m => m.type === 'peerDisconnected').length; upTo(s3, t3 + 5001);
    ok(q0 === 0 && Q.w.got.some(m => m.type === 'peerDisconnected') && R3.w.got.some(m => m.type === 'peerDisconnected') && s3.held('r') === 1, 'S3: a paired sender that sends nothing is let go after 5 s, and the receiver keeps its code');
    const P = conn(s3, 'p'); tryCode(P, 'ACEH'); P.w.say({ type: 'senderOffer', offer: { type: 'offer', sdp: 'v=0' } });
    s3.advance(30000);
    const again = kinds(tryCode(P, 'ACEH')()), near = kinds(tryCode(conn(s3, 'p2'), 'ACEH')()), far = conn(s3, 'away', { addr: 'home' }), farGot = kinds(tryCode(far, 'ACEH')());
    ok(P.w.got.some(m => m.type === 'peerDisconnected') && again === 'general:Code ACEH is already in use.' && near === again && farGot === 'codeAccepted',
      `S3: a pairing that never reaches an answer in 30 s blocks that sender, and others from its address, with “in use” (${again} / ${near}; another address: ${farGot})`);
    far.w.say({ type: 'disconnectPeer' }); s3.advance(10000);
    const near2 = conn(s3, 'p3'), n2 = kinds(tryCode(near2, 'ACEH')()); near2.w.say({ type: 'disconnectPeer' });
    s3.advance(5 * 60e3);
    ok(n2 === 'codeAccepted' && kinds(tryCode(P, 'ACEH')()) === 'codeAccepted', `S3: the address waits 10 s, that sender 5 min (${n2})`);
    const o3 = stand({ codes: ['ACEH'] }); receiver(o3, 'r'); const OQ = conn(o3, 'q'); tryCode(OQ, 'ACEH'); o3.advance(10000);
    ok(!OQ.w.got.some(m => m.type === 'peerDisconnected'), 'S3: the old server keeps a quiet sender paired');

    // ---- S4: the heartbeat, and expiry from the last unpair
    const s4 = stand({ mode: 'new', heartbeat: true }); receiver(s4, 'r'); receiver(s4, 'k');
    s4.advance(10000); s4.silentDrop('r'); s4.advance(59000);
    const still = s4.held('r'); s4.advance(31000);
    ok(still === 1 && s4.held('r') === 0 && s4.held('k') === 1, `S4: heartbeat: a socket gone silent keeps its code 60 s, and loses it by 90 s; one that answers pings keeps its own (${still}, ${s4.held('r')}, ${s4.held('k')})`);
    const n4 = stand({ mode: 'new' }); receiver(n4, 'r'); n4.silentDrop('r'); n4.advance(10 * 60e3);
    ok(n4.held('r') === 1, 'S4: with no heartbeat, a silent socket keeps its code');
    const e4 = stand({ mode: 'new', codes: ['ACEH'] }), R4 = receiver(e4, 'r');
    e4.advance(10 * 60e3);
    const E = conn(e4, 'e'); tryCode(E, 'ACEH'); E.w.say({ type: 'senderOffer', offer: { type: 'offer', sdp: 'v=0' } }); R4.w.say({ type: 'receiverAnswer', answer: { type: 'answer', sdp: 'v=0' } });
    e4.advance(2 * 60e3); E.w.say({ type: 'disconnectPeer' }); e4.advance(14 * 60e3);
    const left = e4.held('r'); e4.advance(60e3);
    ok(left === 1 && e4.held('r') === 0 && R4.w.got.some(m => m.errorType === 'codeExpired'), `S4: a code expires 15 min after its last unpair, not its register (${left}, then ${e4.held('r')})`);

    // ---- S5: origins, the counts, and an address's budget
    const s5 = stand({ mode: 'new', origins: ['https://static.ccsd21.org'] }), w5 = fakeWs(), c5 = s5.accept(w5, 'x', { origin: 'http://127.0.0.1:1' }), y5 = conn(s5, 'y', { origin: 'https://static.ccsd21.org' });
    ok(c5 === null && !w5.got.length && w5.closed && s5.refused.includes('x') && s5.sockets('x') === 0 && (y5.w.got[0] || {}).type === 'config', 'S5: a socket from an origin not listed closes before config; a listed one gets config');
    const c6 = stand({ mode: 'new' }), a1 = receiver(c6, 'a'); receiver(c6, 'a'); receiver(c6, 'b');
    const peak = [c6.held('a'), c6.held(), c6.maxHeld(), c6.maxHeld('a')];
    a1.w.off();
    ok(peak.join() === '2,3,3,2' && c6.held('a') === 1 && c6.maxHeld('a') === 2 && c6.sockets('a') === 2, `S5: held, maxHeld, and sockets count per label and in all (${peak.join()}, then ${c6.held('a')})`);
    const s7 = stand({ mode: 'new', codes: ['ACEH'] }); receiver(s7, 'r');
    let x7 = null;
    for (let i = 0; i < 29; i++) { if (i % 3 === 0) x7 = conn(s7, 'g' + i); tryCode(x7, 'KMPR'); }
    const ok30 = conn(s7, 'right'), r30 = kinds(tryCode(ok30, 'ACEH')()); ok30.w.say({ type: 'disconnectPeer' });
    const w30 = kinds(tryCode(conn(s7, 'w30'), 'KMPR')()), w31 = kinds(tryCode(conn(s7, 'w31'), 'KMPR')());
    const wrong30 = s7.wrong();
    s7.advance(20000);
    const w32 = kinds(tryCode(conn(s7, 'w32'), 'KMPR')());
    ok(r30 === 'codeAccepted' && w30 === 'general:Code KMPR not found or expired.' && w31 === `rateLimited:${RATE}` && wrong30 === 30 && w32 === w30,
      `S5: an address gets 30 wrong codes, a right code gives its share back, the 31st within a minute gets rateLimited, and 20 s earns one back (${r30} / ${w30} / ${w31} / ${w32}, wrong ${wrong30})`);
  }],

  ['Live sync through the folder: going live with no taps (A1), Board Sync keeps nothing new (A2), and a device alone holds no code (A3)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' }), hits0 = castHits.length;
    // ---- A3: the smartboard alone
    const S = await autoDev(browser, 'the smartboard', errors, server, { link: false, viewport: { width: 1600, height: 900 } });
    const L = await autoDev(browser, 'the laptop', errors, server, { link: false });
    await linkFolder(S.p); await S.p.waitForTimeout(3000);
    const recS = await liveRecord(S.p);
    ok(await liveWrites(S.p) === 1 && recS && recS.open === true && recS.knock === null && server.sockets('the smartboard') === 0 && server.held() === 0,
      `A3: alone: 1 write (the start, open, no knock), no socket, no code (${await liveWrites(S.p)} writes, ${server.sockets('the smartboard')} sockets, record ${JSON.stringify(recS && { open: recS.open, knock: recS.knock })})`);
    await tick(S.p, 59 * 60e3); await S.p.waitForTimeout(3000);
    ok(await liveWrites(S.p) === 1 && server.sockets('the smartboard') === 0, `A3: and nothing more for an hour of clock (${await liveWrites(S.p)} writes)`);
    await tick(L.p, 59 * 60e3);   // (the laptop's clock went by too: a knock's until is read by the smartboard's clock)

    // ---- A1: the laptop opens on the same folder. Its start knocks the smartboard, and the smartboard dials.
    await bringAll(S, L); await linkFolder(L.p);
    await eventually(async () => !!((await liveRecord(L.p)) || {}).knock, 6000);
    const recL = await liveRecord(L.p);
    ok(recL && recL.knock && recL.knock.for === await devOf(S.p) && recL.open === true && said(server, 'the laptop', 'registerReceiver') === 1,
      `A1: the laptop’s start write carries a knock for the smartboard, with the code it registered (${JSON.stringify(recL && recL.knock)})`);
    const t0 = Date.now();
    await bringAll(L, S);
    const dialed = await eventually(async () => said(server, 'the smartboard', 'registerSender') > 0, 4000), took = Date.now() - t0;
    ok(dialed && took <= 2 * 1000 + 1000, `A1: the smartboard dials within 2 of its looks after the knock arrives (${dialed ? took + ' ms' : 'no dial'})`);
    const live = await bothLive(S, L, 8000), sentLive = [await sentFiles(S.p), await sentFiles(L.p)];
    ok(live && told(server, 'the laptop', 'codeRegistered') === 1 && said(server, 'the smartboard', 'registerSender') === 1 && server.wrong() === 0 && await cards(S.p) + await cards(L.p) === 0,
      `A1: live with no taps: 1 code, 1 dial, 0 wrong, no card (${live}, ${told(server, 'the laptop', 'codeRegistered')} codes, wrong ${server.wrong()})`);
    ok(await liveWrites(S.p) === 1 && await liveWrites(L.p) === 1, `A1: 1 live-file write each (${await liveWrites(S.p)}, ${await liveWrites(L.p)})`);
    const ik = await addNote(L.p, 'Morning work');
    await L.p.waitForTimeout(1500);
    const ms = live ? await typeAndTime(L, S, ik, 'Morning work: page 12', 1500) : -1;
    ok(ms >= 0, `A1: a note typed on the laptop shows on the smartboard in under 1.5 s (${ms} ms)`);
    const said1 = (await toasts(S.p)).concat(await toasts(L.p)).filter(t => /^Live with /.test(t.text));
    ok((await heard(S.p)).includes('Live with the laptop.') && (await heard(L.p)).includes('Live with the smartboard.') && said1.length === 2 && said1.every(t => t.no),
      `A1: each says “Live with …” once, and the browser never translates the name in it (${JSON.stringify(said1)})`);

    // ---- A2: going live sends one file a side for the connection, then nothing while idle. A drop and its heal write no
    // device file, and a heal's connection sends at most one more.
    await S.p.waitForTimeout(3000);   // (each answers what came once, when changes have rested 1.5 s)
    const sent0 = [await sentFiles(S.p), await sentFiles(L.p)];
    await S.p.waitForTimeout(4000);
    const sent1 = [await sentFiles(S.p), await sentFiles(L.p)];
    ok(live && sentLive.every(n => n <= 1) && sent1.join() === sent0.join(), `A2: going live sends at most one file a side, as a manual pair does, then nothing (${sentLive.join(', ')}; ${sent0.join(', ')} → ${sent1.join(', ')})`);
    const files0 = [await fileText(S.p, await ownFile(S.p)), await fileText(L.p, await ownFile(L.p))];
    await S.p.evaluate(() => { const pc = window.__board21.live.pc; if (pc) pc.close(); });
    const healed = await bothLive(S, L, 8000);
    await S.p.waitForTimeout(2000);
    const sent2 = [await sentFiles(S.p), await sentFiles(L.p)], files1 = [await fileText(S.p, await ownFile(S.p)), await fileText(L.p, await ownFile(L.p))];
    ok(live && healed && files1.join() === files0.join() && sent2.every((n, i) => n - sent1[i] <= 1), `A2: a drop heals with no device file written, and at most one file a side for the new connection (${sent1.join(', ')} → ${sent2.join(', ')})`);

    // ---- A2: a knock, its release, a refresh, and a close leave seqs, rounds, Board history, and backups alone. The
    // peer can't reach the service (its origin is refused), so nothing goes live.
    const s2 = matchServer({ mode: 'new', origins: [new URL(BASE).origin] });
    // (the laptop's knock holds its code 4 s and its record is refreshed every 10 s, so no clock jump looks like a sleep)
    const P = await autoDev(browser, 'Room 5 smartboard', errors, s2, { link: false, origin: 'https://elsewhere.example' }), K = await autoDev(browser, 'Room 5 laptop', errors, s2, { link: false, waits: { newcomer: 4000, refresh: 10000 } });
    await setUp(P, K); await exchange(P, K);
    await eventually(async () => !!((await liveRecord(K.p)) || {}).knock, 6000);
    const knocked = !!((await liveRecord(K.p)) || {}).knock, before = [await kept(P.p), await kept(K.p)];
    await settleRounds(P.p);
    await bringLive(K, P); await P.p.waitForTimeout(2500);
    await K.p.waitForTimeout(7000);
    const released = s2.held('Room 5 laptop') === 0;
    await K.p.waitForTimeout(5000);
    const writes = await liveWrites(K.p);
    await bringLive(K, P); await P.p.waitForTimeout(3000);
    const after2 = [await kept(P.p), await kept(K.p)];
    ok(knocked && released && writes >= 2, `A2: the laptop knocks, lets its code go when the hold ends, and refreshes its record (knock ${knocked}, released ${released}, ${writes} writes)`);
    ok(knocked && sameKept(before[0], after2[0]) && sameKept(before[1], after2[1]) && await roundsRun(P.p) === 0,
      `A2: through the knock, release, refresh, and their writes: no seq, device file, Board history, or backup changes, and the peer runs no round (${await roundsRun(P.p)} rounds)`);
    // the close: the laptop's page goes, and its close write (if it lands) reaches the smartboard
    const kName = await liveName(K.p);
    await K.p.close(); const away = await K.c.newPage(); await away.goto(BASE + '__dev/elsewhere.html');
    let closeRec = null;
    try { closeRec = JSON.parse(await fileText(away, kName)); } catch (e) { /* none */ }
    await deliver(away, P.p, { files: [kName] }); await P.p.waitForTimeout(3000);
    ok(knocked && sameKept(before[0], await kept(P.p)) && await roundsRun(P.p) === 0, `A2: the close changes nothing Board Sync keeps on the peer (close write ${closeRec ? (closeRec.open === false ? 'landed, open false' : 'open ' + closeRec.open) : 'not there'})`);

    // ---- A3: a peer whose record says closed, or is 13 h old, is never knocked
    const N = await autoDev(browser, 'Room 7 laptop', errors, server, { link: false });
    const real = await liveRecord(S.p);
    if (real) {
      await deliver(S.p, N.p, { files: [await ownFile(S.p)] });
      await putText(N.p, await liveName(S.p), JSON.stringify(Object.assign({}, real, { open: false, knock: null, n: (real.n || 0) + 1 })));
      await linkFolder(N.p); await N.p.waitForTimeout(3000);
      const closedCodes = server.sockets('Room 7 laptop');
      await putText(N.p, await liveName(S.p), JSON.stringify(Object.assign({}, real, { open: true, knock: null, n: (real.n || 0) + 2, at: Date.now() - 13 * 36e5 })));
      await N.p.waitForTimeout(3000);
      ok(closedCodes === 0 && server.sockets('Room 7 laptop') === 0 && server.held('Room 7 laptop') === 0, `A3: a peer with open false, then one 13 h stale: no socket, no code (${closedCodes}, ${server.sockets('Room 7 laptop')})`);
    } else ok(false, 'A3: a peer with open false, or 13 h stale, is never knocked (no live record to start from: the smartboard wrote none)');
    ok(castHits.length === hits0, 'no socket reached 21Cast’s real service');
    noErrors(errors);
    for (const d of [S, L, P, N]) await d.c.close();
    await K.c.close();
  }],
  ['Live sync through the folder: every reconnect case with no typing (A4: a drop, a socket drop, either page reloading, a server restart, apart under and over 15 min)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' });
    const S = await autoDev(browser, 'Room 3 smartboard', errors, server, { link: false, screen: { width: 3840, height: 2160 } });
    const L = await autoDev(browser, 'Room 3 laptop', errors, server, { link: false });
    const up = await goLive(S, L);
    // each row's cost: live-file writes on each, wrong codes, and cards (typing)
    const marks = async () => ({ s: await liveWrites(S.p), l: await liveWrites(L.p), wrong: server.wrong() });
    const since = async m => { const n = await marks(); return { s: n.s - m.s, l: n.l - m.l, wrong: n.wrong - m.wrong }; };
    const fmt = d => `writes ${d.s} on the smartboard and ${d.l} on the laptop, wrong ${d.wrong}`;
    const mine = (d, x) => (x === S ? d.s : d.l);
    const row = async (name, fn) => { if (!up) { ok(false, `A4 ${name} (they never went live to begin with)`); return; } await fn(); };
    const drop = d => d.p.evaluate(() => window.__board21.live.pc.close());
    // every toast so far on each, and how many “Live with …” came since (a page that reloaded counts from its load)
    const toastMarks = async () => [(await toasts(S.p)).length, (await toasts(L.p)).length];
    const newLive = async (t, reloaded) => (await liveToasts(S.p, reloaded === S ? 0 : t[0])) + (await liveToasts(L.p, reloaded === L ? 0 : t[1]));

    await row('a drop with both sockets up', async () => {
      const [host] = await hostFirst(S, L), m = await marks(), sk = [server.sockets(S.label), server.sockets(L.label)], t0 = Date.now(), tm = await toastMarks();
      await drop(host); await S.p.waitForTimeout(300);
      const back = await bothLive(S, L, 12000), took = Date.now() - t0, d = await since(m);
      await S.p.waitForTimeout(800);
      const said = await newLive(tm);
      ok(back && d.s + d.l === 0 && d.wrong === 0 && await noCards(S, L) && server.sockets(S.label) === sk[0] && server.sockets(L.label) === sk[1] && said === 0,
        `A4 a drop, both sockets up: the guest offers again on the same pairing, with no new socket and no “Live with …”: live in ${took} ms (${fmt(d)}, ${said} “Live with …”)`);
      const ik = back ? await addNote(L.p, 'Spelling list') : null;
      if (ik) await L.p.waitForTimeout(1500);
      const ms = ik ? await typeAndTime(L, S, ik, 'Spelling list: week 3', 1500) : -1;
      ok(ms >= 0, `A4 and a note still crosses in under 1.5 s (${ms} ms)`);
    });
    await row('a socket drop while live', async () => {
      const m = await marks(), sk = [server.sockets(S.label), server.sockets(L.label)];
      server.drop(S.label); server.drop(L.label);
      await S.p.waitForTimeout(4000);
      const still = await isLive(S) && await isLive(L), d = await since(m);
      ok(still && server.sockets(S.label) === sk[0] && server.sockets(L.label) === sk[1] && d.s + d.l === 0, `A4 a socket drops while live: live goes on peer to peer, and neither opens a socket again (live ${still}, ${fmt(d)})`);
      const [host, guest] = await hostFirst(S, L), t0 = Date.now(), k0 = await knockOf(host);
      await drop(host);
      const knocked = await knocks(host, await devId(guest), 8000, k0), back = knocked && await pump(S, L), d2 = await since(m);
      ok(back && d2.wrong === 0 && mine(d2, host) === 1 && mine(d2, guest) === 0 && await noCards(S, L),
        `A4 and its next drop goes through the folder: the host (${host.label}) has no socket, so it knocks at once, and the other dials: live in ${Date.now() - t0} ms (${fmt(d2)})`);
    });
    await row('the guest’s page reloads', async () => {
      const [host, guest] = await hostFirst(S, L), m = await marks(), t0 = Date.now(), pub0 = await pubOf(guest), tm = await toastMarks();
      await reloadDev(guest);
      const knocked = await knocksAnew(guest, await devId(host), pub0), back = knocked && await pump(S, L), took = Date.now() - t0;
      const own = await liveWrites(guest.p), other = await liveWrites(host.p) - (host === S ? m.s : m.l);
      if (back) await S.p.waitForTimeout(800);
      const said = await newLive(tm, guest);
      ok(back && own === 1 && other === 0 && server.wrong() === m.wrong && await noCards(S, L) && said === 0,
        `A4 the guest (${guest.label}) reloads: its new page knocks at its start, and the other dials, with no “Live with …”: live ${took} ms after the reload (the new page writes ${own}, the other ${other}, wrong ${server.wrong() - m.wrong}, ${said} “Live with …”)`);
      ok(back && await roleOf(guest) === 'host', `A4 and the roles swap: ${guest.label} hosts now (${await roleOf(guest)})`);
    });
    await row('the host’s page reloads', async () => {
      const [host, guest] = await hostFirst(S, L), m = await marks(), t0 = Date.now(), pub0 = await pubOf(host), tm = await toastMarks();
      await reloadDev(host);
      const knocked = await knocksAnew(host, await devId(guest), pub0), back = knocked && await pump(S, L), took = Date.now() - t0;
      const own = await liveWrites(host.p), other = await liveWrites(guest.p) - (guest === S ? m.s : m.l);
      if (back) await S.p.waitForTimeout(800);
      const said = await newLive(tm, host);
      ok(back && own === 1 && other === 0 && server.wrong() === m.wrong && await noCards(S, L) && said === 0,
        `A4 the host (${host.label}) reloads: no code to type again; its new page knocks, and the other dials, with no “Live with …”: live ${took} ms after the reload (the new page writes ${own}, the other ${other}, wrong ${server.wrong() - m.wrong}, ${said} “Live with …”)`);
    });
    await row('the matching service restarts', async () => {
      const m = await marks(), sk = [server.sockets(S.label), server.sockets(L.label)];
      server.restart();
      await S.p.waitForTimeout(5000);
      const still = await isLive(S) && await isLive(L), d = await since(m);
      ok(still && server.sockets(S.label) === sk[0] && server.sockets(L.label) === sk[1] && d.s + d.l === 0, `A4 the matching service restarts: live goes on, and no socket opens again (live ${still}, ${fmt(d)})`);
      const [host, guest] = await hostFirst(S, L), t0 = Date.now(), k0 = await knockOf(host);
      await drop(host);
      const knocked = await knocks(host, await devId(guest), 8000, k0), back = knocked && await pump(S, L), d2 = await since(m);
      ok(back && d2.wrong === 0 && mine(d2, host) === 1 && mine(d2, guest) === 0, `A4 and its next drop: the host has no socket, so it skips the heal and knocks at once: live in ${Date.now() - t0} ms (${fmt(d2)})`);
    });
    await row('apart under 15 min', async () => {
      const [host, guest] = await hostFirst(S, L), m = await marks(), k0 = await knockOf(host);
      await sleepDev(guest, server);
      const knocked = await knocks(host, await devId(guest), 15000, k0);   // (its heal finds nobody, so the host knocks and holds the code)
      await wakeDev(guest, 6 * 60e3); await guest.p.waitForTimeout(1500);
      const t0 = Date.now(), back = knocked && await pump(S, L), d = await since(m);
      ok(back && d.wrong === 0 && mine(d, host) === 1 && mine(d, guest) === 0 && await noCards(S, L),
        `A4 apart 6 min (the guest sleeps): the host knocks once, and the guest dials it when it wakes: live in ${Date.now() - t0} ms (${fmt(d)})`);
    });
    await row('apart over 15 min', async () => {
      const [host, guest] = await hostFirst(S, L);
      await autoWaits(host.p, Object.assign({}, host.waits, { dropHold: 6000 }));   // (13 min of the host's clock, made short)
      const m = await marks(), k0 = await knockOf(host), kg0 = await knockOf(guest);
      await sleepDev(guest, server);
      const knocked = await knocks(host, await devId(guest), 15000, k0), atKnock = await liveWrites(host.p);
      await host.p.waitForTimeout(6000 + 4000 + 1500);   // (its hold, then its linger)
      const quiet = knocked && await liveWrites(host.p) === atKnock && server.held(host.label) === 0;
      ok(quiet, `A4 apart 16 min: the host’s knock times out with no write, and its code goes (${knocked ? `writes ${await liveWrites(host.p) - atKnock}, codes ${server.held(host.label)}` : 'no knock'})`);
      await wakeDev(guest, 16 * 60e3);
      const t0 = Date.now(), wakerKnocks = await knocks(guest, await devId(host), 10000, kg0), back = wakerKnocks && await pump(S, L), d = await since(m);
      ok(back && d.wrong === 0 && mine(d, guest) === 1 && mine(d, host) === 1 && await noCards(S, L),
        `A4 then the one that wakes knocks, and the other dials: live in ${Date.now() - t0} ms (${fmt(d)})`);
      await autoWaits(host.p, host.waits);
    });
    // (A4's other rows: a tab closing with another open in A21, both open within D in A7, both offline in A5, a refused
    // origin in A23, a third device in A9, and leaving the folder in A11)
    noErrors(errors);
    for (const d of [S, L]) await d.c.close();
  }],

  ['Live sync through the folder: two pairs behind one address, through a server restart, both offline, and every page reloaded (A5)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' }), big = { link: false, screen: { width: 3840, height: 2160 } };
    const S1 = await autoDev(browser, 'Room 1 smartboard', errors, server, big), L1 = await autoDev(browser, 'Room 1 laptop', errors, server, { link: false });
    const S2 = await autoDev(browser, 'Room 2 smartboard', errors, server, big), L2 = await autoDev(browser, 'Room 2 laptop', errors, server, { link: false });
    const all = [S1, L1, S2, L2];
    const up = await goLive(S1, L1) && await goLive(S2, L2);
    const backAll = async () => (await Promise.all([pump(S1, L1, 20000), pump(S2, L2, 20000)])).every(Boolean);
    server.restart();
    await S1.p.waitForTimeout(4000);
    const still = (await Promise.all(all.map(isLive))).every(Boolean);
    ok(up && still && server.wrong() === 0, `A5: both rooms live behind one address, and still live after the matching service restarts (${up}, ${still})`);
    // both offline, then back: the links drop, online is a loss event, and each host knocks once its socket is back
    if (up) {
      for (const d of all) await d.c.setOffline(true);
      for (const d of all) { server.drop(d.label); await d.p.evaluate(() => { const pc = window.__board21.live.pc; if (pc) pc.close(); }); }
      await S1.p.waitForTimeout(6000);
      for (const d of all) await d.c.setOffline(false);
    }
    const back1 = up && await backAll();
    ok(back1 && server.wrong() === 0, `A5: offline, then back: every link back, 0 wrong (${back1}, wrong ${server.wrong()})`);
    if (up) await Promise.all(all.map(reloadDev));
    const back2 = up && await backAll();
    ok(back2 && server.wrong() === 0 && await noCards(...all), `A5: every page reloaded at once: every link back, 0 wrong, no card (${back2}, wrong ${server.wrong()})`);
    noErrors(errors);
    for (const d of all) await d.c.close();
  }],

  ['Live sync through the folder: a knocker that dies, sleeps, or lets go, on either server (A6)', async (browser) => {
    const errors = [];
    for (const mode of ['old', 'new']) {
      const server = matchServer({ mode }), tag = `A6 (${mode} server)`;
      // (its own knocks hold a code 6 s, so a knock for a peer that's gone doesn't keep it from knocking the next)
      const T = await autoDev(browser, `Room 4 smartboard (${mode})`, errors, server, { screen: { width: 3840, height: 2160 }, waits: { newcomer: 6000, dropHold: 6000 } });
      // ---- a knocker whose page is gone right after its knock, with no close write: 1 dial, 1 wrong by the smartboard's
      // own count (the old server counts none), and none when the same file comes again
      const dead = await deadKnock(browser, T, `Room 4 laptop (${mode})`, errors, server), w0 = server.wrong();
      await putFiles(T, dead);
      const dialed = !!dead && await eventually(async () => await dials(server, T) === 1, 6000);
      await T.p.waitForTimeout(1500);
      ok(dialed && await ownWrong(T) === 1 && server.wrong() - w0 === (mode === 'new' ? 1 : 0),
        `${tag}: a knocker gone before its knock arrives: 1 dial, and 1 wrong by the smartboard’s own count (${dead ? `${await dials(server, T)} dials, its count ${await ownWrong(T)}, the server’s ${server.wrong() - w0}` : 'it never knocked'})`);
      await putFiles(T, dead); await T.p.waitForTimeout(3000);
      ok(dialed && await dials(server, T) === 1 && await ownWrong(T) === 1, `${tag}: the same file again: no dial (${await dials(server, T)} dials)`);

      // ---- a knocker that only sleeps: its socket is still registered, so the dial is accepted, and no answer comes. The
      // smartboard lets go at the answer wait: 0 wrong, no pair block. It marks nothing: it knocks the sleeper, as after any
      // failed dial, and the sleeper dials that when it wakes.
      // (the smartboard's knocks hold 60 s here: the sleeper's clock moves on 30 s while it sleeps, and the knock it dials
      // when it wakes must still be good by its clock, as a 3-min hold is in a classroom)
      await autoWaits(T.p, Object.assign({}, T.waits, { newcomer: 60000, dropHold: 60000 }));
      const K2 = await autoDev(browser, `Room 5 laptop (${mode})`, errors, server, { link: false, waits: { newcomer: 8000 } });
      await bringAll(T, K2); await linkFolder(K2.p);
      const k2 = await knocks(K2, await devId(T));
      const f2 = k2 ? { [await liveName(K2.p)]: await fileText(K2.p, await liveName(K2.p)), [await ownFile(K2.p)]: await fileText(K2.p, await ownFile(K2.p)) } : null;
      if (k2) await sleepDev(K2, server, true);
      const b2 = { acc: told(server, T.label, 'codeAccepted'), dp: said(server, T.label, 'disconnectPeer'), w: server.wrong(), own: await ownWrong(T) };
      await putFiles(T, f2);
      const accepted = k2 && await eventually(async () => told(server, T.label, 'codeAccepted') > b2.acc, 6000);
      const letGo = accepted && await eventually(async () => said(server, T.label, 'disconnectPeer') > b2.dp, 3000 + 3000);
      ok(letGo && server.wrong() === b2.w && await ownWrong(T) === b2.own && !server.blocks.length,
        `${tag}: a knocker that only sleeps: the code is accepted, no answer comes, and the smartboard lets go at the answer wait: 0 wrong, no pair block (accepted ${accepted}, let go ${letGo}, blocks ${server.blocks.length})`);
      const again = letGo && await knocks(T, await devId(K2), 5000 + 6000);
      if (K2.cdp) await wakeDev(K2, 30e3);
      const live2 = again && await pump(T, K2);
      ok(live2 && server.wrong() === b2.w, `${tag}: no unreachable mark: the smartboard knocks the sleeper once, and it dials that when it wakes (knocked ${again}, live ${live2})`);
      // (the laptop closes: the smartboard notices before its clock is set back below, or it would wait out that minute)
      await autoWaits(T.p, T.waits); await K2.c.close(); await eventually(async () => !(await isLive(T)), 10000);

      // ---- a knock let go while its code lingers: the dial is let go at once, before any answer. Busy, not wrong.
      const K3 = await autoDev(browser, `Room 6 laptop (${mode})`, errors, server, { link: false, waits: { newcomer: 3000, linger: 8000 } });
      await tick(T.p, -60e3);   // (the smartboard's clock a minute behind the laptop's: to it, the knock is still good)
      await bringAll(T, K3); await linkFolder(K3.p);
      const k3 = await knocks(K3, await devId(T));
      const f3 = k3 ? { [await liveName(K3.p)]: await fileText(K3.p, await liveName(K3.p)), [await ownFile(K3.p)]: await fileText(K3.p, await ownFile(K3.p)) } : null;
      await K3.p.waitForTimeout(3500);   // (its hold is over: the code lingers)
      const b3 = { d: await dials(server, T), pd: told(server, T.label, 'peerDisconnected'), w: server.wrong(), own: await ownWrong(T), kdp: said(server, K3.label, 'disconnectPeer'), kans: said(server, K3.label, 'receiverAnswer') };
      await putFiles(T, f3);
      const busy = k3 && await eventually(async () => told(server, T.label, 'peerDisconnected') > b3.pd, 5000);
      ok(busy && await dials(server, T) === b3.d + 1 && said(server, K3.label, 'disconnectPeer') > b3.kdp && said(server, K3.label, 'receiverAnswer') === b3.kans && server.wrong() === b3.w && await ownWrong(T) === b3.own,
        `${tag}: a knock let go while its code lingers: the dial is accepted and let go at once, with no answer: 0 wrong (${k3 ? `${await dials(server, T) - b3.d} dials, let go ${busy}, wrong ${server.wrong() - b3.w}` : 'no knock'})`);
      await K3.c.close();

      // ---- a knock seen before a loss event stays dead through a look that can't read its file: Drive brings the file
      // again, half written on one look and whole on the next. (The smartboard is busy when the knock arrives, as when
      // it's live with another device, and it knocks nobody meanwhile.)
      if (mode === 'new') {
        const dead5 = await deadKnock(browser, T, `Room 7 laptop (${mode})`, errors, server), kn = dead5 ? Object.keys(dead5).find(n => !/\.21board$/i.test(n)) : '';
        await T.p.evaluate(() => { const V = window.__board21.live; V.pausedTo = Date.now() + 1e9; V.reopenAt = Date.now() + 1e9; });
        const b5 = { d: await dials(server, T), own: await ownWrong(T) };
        await putFiles(T, dead5);
        const kDev5 = dead5 ? JSON.parse(dead5[kn]).dev : '';
        const seen5 = !!dead5 && await eventually(() => T.p.evaluate(dev => { const p = window.__board21.live.peers.get(dev); return !!(p && p.seenAt > 0 && p.rec && p.rec.knock); }, kDev5), 8000);
        await T.p.evaluate(() => { window.dispatchEvent(new Event('online')); window.__board21.live.pausedTo = 0; });
        await T.p.waitForTimeout(2500);
        const still = await dials(server, T) === b5.d;
        if (dead5) { await putText(T.p, kn, dead5[kn].slice(0, Math.floor(dead5[kn].length / 2))); await T.p.waitForTimeout(2500); await putText(T.p, kn, dead5[kn]); await T.p.waitForTimeout(4000); }
        ok(seen5 && still && await dials(server, T) === b5.d && await ownWrong(T) === b5.own,
          `${tag}: a knock seen before a loss event, then a look that finds its file half written: still never dialed (seen ${seen5}, ${await dials(server, T) - b5.d} dials, wrong ${await ownWrong(T) - b5.own})`);
      }
      await T.c.close();
    }
    noErrors(errors);
  }],

  ['Live sync through the folder: a knock whose code a poll’s board took since, dialed as a wrong code (otherApp)', async (browser) => {
    // ---- the stand-in on its own: on the newer server, a poll's code answers a plain sender otherApp at once, and
    // charges nothing
    const s = matchServer({ mode: 'new', still: true }), pb = s.poll('ACEH'), g = conn(s, 'g'), got = tryCode(g, 'ACEH');
    ok(kinds(got()) === 'otherApp:That code is for another app.' && s.wrong() === 0 && s.bucket('school').tokens === 30 && !pb.got.some(m => m.type === 'senderConnecting'),
      `the stand-in: a poll’s code answers a plain sender otherApp, and charges nothing (${kinds(got())}, wrong ${s.wrong()}, ${s.bucket('school').tokens} left)`);
    let threw = false;
    try { matchServer().poll('ACEH'); } catch (e) { threw = true; }
    ok(threw, 'the stand-in: only the newer server has polls');

    // ---- a knocker gone right after its knock, whose code a poll's board holds by the time it's dialed: 1 dial, answered
    // otherApp, and 1 wrong by the smartboard's own count, as for a code that's gone. The server counts none.
    const errors = [], server = matchServer({ mode: 'new' });
    const T = await autoDev(browser, 'Room 8 smartboard', errors, server, { screen: { width: 3840, height: 2160 }, waits: { newcomer: 6000, dropHold: 6000 } });
    const dead = await deadKnock(browser, T, 'Room 8 laptop', errors, server);
    const kn = dead ? Object.keys(dead).find(n => !/\.21board$/i.test(n)) : '', rec = kn ? JSON.parse(dead[kn]) : null, code = rec && rec.knock ? rec.knock.code : '';
    // (the laptop's page closed its socket: the stand-in lets go of the code, and a poll's board takes it)
    const freed = !!code && await eventually(async () => !server.codes.has(code), 3000);
    const poll = freed ? server.poll(code) : null;
    const b = { d: await dials(server, T), w: server.wrong(), own: await ownWrong(T) };
    await putFiles(T, dead);
    const dialed = !!poll && await eventually(async () => await dials(server, T) === b.d + 1, 6000);
    const counted = dialed && await eventually(async () => await ownWrong(T) === b.own + 1, 4000);
    const other = server.frames.some(f => f.to === T.label && f.type === 'error' && f.text.includes('"errorType":"otherApp"'));
    const over = await T.p.evaluate(() => window.__board21.live.dialing === null);
    ok(counted && other && over && server.wrong() === b.w && !poll.got.some(m => m.type === 'senderConnecting'),
      `a knock’s code a poll took: 1 dial, answered otherApp, and 1 wrong by the smartboard’s count, none by the server’s (${poll ? `${await dials(server, T) - b.d} dials, otherApp ${other}, its count ${await ownWrong(T) - b.own}, the server’s ${server.wrong() - b.w}, dial over ${over}` : `no poll: code ${code || 'none'}, freed ${freed}`})`);
    noErrors(errors);
    await T.c.close();
  }],

  ['Live sync through the folder: crossed starts (A7), crossed knocks (A8, A24), three devices (A9), and knocks for someone else (A20)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' }), big = { link: false, screen: { width: 3840, height: 2160 } };
    const S = await autoDev(browser, 'Room 8 smartboard', errors, server, big), L = await autoDev(browser, 'Room 8 laptop', errors, server, { link: false });
    // ---- A7: both start before the other's live file arrives
    await linkFolder(S.p); await deliver(S.p, L.p); await linkFolder(L.p); await deliver(L.p, S.p);   // (device files only)
    await S.p.waitForTimeout(1500);
    const [lo, hi] = await byId(S, L);
    await bringLive(S, L); await bringLive(L, S);
    const loKnocks = await knocks(lo, await devId(hi), 6000), hiQuiet = !(await knockOf(hi));
    const up7 = loKnocks && await pump(S, L);
    const w7 = await liveWrites(S.p) + await liveWrites(L.p);
    ok(up7 && hiQuiet && w7 === 3 && server.wrong() === 0 && await noCards(S, L), `A7 crossed starts: the lower id knocks, and the higher dials: live, 3 writes in all, 0 wrong (knocked ${loKnocks}, live ${up7}, ${w7} writes)`);

    // ---- A8: both wake from one sleep and each knocks the other: the lower dials the higher's code, and its own lingers
    let up8 = false;
    if (up7) {
      await sleepDev(S, server); await sleepDev(L, server);
      await S.p.waitForTimeout(1000);
      await wakeDev(S, 4 * 60e3); await wakeDev(L, 4 * 60e3);
      const both = await eventually(async () => !!(await knockOf(S)) && !!(await knockOf(L)), 15000);
      const d0 = [await dials(server, lo), await dials(server, hi)];
      if (both) { await bringLive(S, L); await bringLive(L, S); }
      up8 = both && await bothLive(S, L, 10000);
      const lingering = server.held(lo.label);
      await S.p.waitForTimeout(4000 + 1500);
      ok(up8 && await dials(server, lo) === d0[0] + 1 && await dials(server, hi) === d0[1] && lingering === 1 && server.held(lo.label) === 0 && server.wrong() === 0,
        `A8 crossed knocks: the lower id dials the higher’s code, 0 wrong; its own code lingers, then goes (both knocked ${both}, live ${up8}, lingering ${lingering}, then ${server.held(lo.label)})`);
    } else ok(false, 'A8 crossed knocks: the lower id dials the higher’s code (never live to begin with)');

    // ---- A24: crossed knocks where the lower id's dial is refused (its address's budget is spent): it keeps its knock,
    // and the higher dials it when its own knock ends
    const s24 = matchServer({ mode: 'new' });
    const X = await autoDev(browser, 'Room 9 smartboard', errors, s24, Object.assign({ addr: 'home-x' }, big)), Y = await autoDev(browser, 'Room 9 laptop', errors, s24, { link: false, addr: 'home-y' });
    const up24 = await goLive(X, Y), [lo2, hi2] = await byId(X, Y), loAddr = lo2 === X ? 'home-x' : 'home-y';
    let live24 = false, limited = false, kept = false;
    if (up24) {
      await autoWaits(hi2.p, Object.assign({}, hi2.waits, { newcomer: 8000, dropHold: 8000 }));
      await sleepDev(X, s24); await sleepDev(Y, s24);
      await X.p.waitForTimeout(1000);
      await wakeDev(X, 4 * 60e3); await wakeDev(Y, 4 * 60e3);
      const both = await eventually(async () => !!(await knockOf(X)) && !!(await knockOf(Y)), 15000);
      for (let i = 0; i < 10; i++) { const g = conn(s24, 'burn' + i, { addr: loAddr }); for (let j = 0; j < 3; j++) tryCode(g, 'KMPR'); }
      const w0 = s24.wrong(loAddr), d0 = await dials(s24, hi2);
      if (both) { await bringLive(X, Y); await bringLive(Y, X); }
      limited = both && await eventually(async () => s24.frames.some(f => f.to === lo2.label && /rateLimited/.test(f.text)), 6000);
      kept = limited && !!(await knockOf(lo2));
      live24 = limited && await pump(X, Y, 15000);
      ok(live24 && kept && await dials(s24, hi2) > d0 && s24.wrong(loAddr) === w0 && s24.wrong(hi2 === X ? 'home-x' : 'home-y') === 0 && await ownWrong(lo2) === 0,
        `A24: the lower id’s dial gets rateLimited; it keeps its knock, and the higher dials it when its own ends: live, 0 wrong (rateLimited ${limited}, kept ${kept}, live ${live24})`);
    } else ok(false, 'A24: the lower id’s dial is refused, it keeps its knock, and the higher dials it (never live to begin with)');
    await X.c.close(); await Y.c.close();

    // ---- A9: a third device knocks the smartboard while it's live with the laptop: left untried. The laptop leaves
    // (bye 'away'), and the smartboard dials the waiting knock.
    const B = await autoDev(browser, 'Room 8 desk laptop', errors, server, { link: false });
    await tick(B.p, 4 * 60e3);   // (A8's sleep moved the smartboard's clock on 4 min: the desk laptop's knock is read by it)
    await bringAll(S, B); await bringAll(L, B); await linkFolder(B.p);
    const bKnocks = await knocks(B, await devId(S)), dS = await dials(server, S);
    await bringAll(B, S); await S.p.waitForTimeout(3000);
    const untried = await dials(server, S) === dS && await isLive(S) && await isLive(L);
    ok(up8 && bKnocks && untried, `A9: a third device knocks the smartboard while it’s live: left untried (knocked ${bKnocks}, untried ${untried})`);
    if (up8 && bKnocks) await L.p.goto(BASE + '__dev/elsewhere.html');
    const sb = up8 && bKnocks && await bothLive(S, B, 10000);
    ok(sb && !server.frames.some(f => f.to === S.label && /already in use/.test(f.text)) && server.wrong() === 0,
      `A9: the laptop leaves: the smartboard dials the waiting knock: 0 “in use”, 0 wrong (live ${sb}, wrong ${server.wrong()})`);

    // ---- A20: a knock for another device is never dialed, and a device with dial: false is never knocked
    const C = await autoDev(browser, 'Room 8 cart laptop', errors, server, { link: false });
    const bName = await liveName(B.p), bRec = await liveRecord(B.p);
    if (bRec) await putText(C.p, bName, JSON.stringify(Object.assign({}, bRec, { dial: false, n: (bRec.n || 0) + 1, at: Date.now() })));
    await deliver(B.p, C.p); await linkFolder(C.p); await C.p.waitForTimeout(4000);
    const cKnock = await knockOf(C);
    ok(bRec && bRec.knock && bRec.knock.for !== await devId(C) && await dials(server, C) === 0 && !(cKnock && cKnock.for === await devId(B)) && server.sockets(C.label) === 0,
      `A20: a knock for another device is never dialed, and a device whose record says dial: false is never knocked (${bRec ? `${await dials(server, C)} dials, knock ${JSON.stringify(cKnock)}, ${server.sockets(C.label)} sockets` : 'no record to start from'})`);
    noErrors(errors);
    for (const d of [S, L, B, C]) await d.c.close();
  }],

  ['Live sync through the folder: the switch (A10), leaving the folder (A11), versions (A12), an older build (A15), and where it doesn’t run (A16)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' }), big = { link: false, screen: { width: 3840, height: 2160 } };
    const S = await autoDev(browser, 'Room 10 smartboard', errors, server, big), L = await autoDev(browser, 'Room 10 laptop', errors, server, { link: false });
    const up = await goLive(S, L), sDev = await devId(S), lDev = await devId(L), lName = await liveName(L.p);
    const toastFree = async p => !(await heard(p)).some(t => /disconnected|Reconnecting/.test(t));
    // ---- A10: the switch off: bye 'off', its live file deleted, no left mark, and today's manual row
    const pub0 = ((await liveRecord(L.p)) || {}).pub || null;
    await watchBye(L.p);
    const there = await liveSwitch(L.p, false);
    await L.p.waitForTimeout(1500);
    const manual = await (async () => { await openSettings(L.p); const n = await L.p.locator('#settings [data-act="live-show"]').count(); await L.p.keyboard.press('Escape'); await L.p.waitForTimeout(250); return n > 0; })();
    const offRow = await statusIs(L, 'live.status.off', '', undefined, 2000);
    ok(up && there && await sentBye(L.p, 'off') && await fileText(L.p, lName) === null && manual && offRow.is,
      `A10: the switch off: bye “off”, its live file deleted, “Off”, and today’s manual row (switch ${there}, bye ${await sentBye(L.p, 'off')}, file ${await fileText(L.p, lName) === null ? 'gone' : 'still there'}, row ${JSON.stringify(offRow.st)})`);
    const peerOff = up && await eventually(async () => !(await isLive(S)), 8000);
    const left = await S.p.evaluate(dev => !!((((window.__board21.link.sync || {}).peers || {})[dev]) || {}).left, lDev);
    ok(peerOff && !left && await toastFree(S.p) && (await statusIs(S, 'live.status.notLive', '')).is,
      `A10: the smartboard shows Not live, with no toast, and Board Sync doesn’t mark the laptop left (${peerOff}, left ${left})`);
    // a manual pair, made as a teacher makes one (the switch off on both, then a code), is forgotten when the switch goes
    // on: no toast there, and the smartboard's Board Sync doesn't mark the laptop, still on its folder, as left
    await liveSwitch(S.p, false);
    let paired = false;
    try { await pairLive(L, S); paired = true; } catch (e) { /* not paired */ }
    const remembered = paired && !!((await liveStore(L.p)) || {}).pair && !!((await liveStore(S.p)) || {}).pair;
    const lt0 = (await toasts(L.p)).length;
    await liveSwitch(L.p, true);
    await L.p.waitForTimeout(2000);
    const forgot = paired && !(await L.p.evaluate(() => { const p = window.__board21.live.pair; return !!p && !p.auto; })) && !((await liveStore(L.p)) || {}).pair;
    const leftS = await S.p.evaluate(dev => JSON.stringify(((((window.__board21.link.sync || {}).peers || {})[dev]) || {}).left || null), lDev);
    await openSettings(S.p); const sSync = await S.p.evaluate(() => document.querySelector('#settings').innerText); await S.p.keyboard.press('Escape'); await S.p.waitForTimeout(250);
    const lNew = (await toasts(L.p)).slice(lt0).map(t => t.text);
    ok(remembered && forgot && !lNew.length && leftS === 'null' && !/stopped syncing through this folder/.test(sSync),
      `A10: a manual pair made with the switch off on both is forgotten when the laptop’s switch goes on: no toast there, and the smartboard’s Board Sync doesn’t mark the laptop left (paired ${paired}, remembered ${remembered}, forgot ${forgot}, toasts ${JSON.stringify(lNew)}, left ${leftS})`);
    // the smartboard's switch on too: a new start with a new key, and live through the folder, with no “Live with …”
    const tm = [(await toasts(S.p)).length, (await toasts(L.p)).length], cm = (await cards(S.p)) + (await cards(L.p));   // (the manual pair showed its own card)
    await liveSwitch(S.p, true);
    const back = await pump(S, L, 20000), pub1 = ((await liveRecord(L.p)) || {}).pub || null;
    await S.p.waitForTimeout(800);
    const said = await liveToasts(S.p, tm[0]) + await liveToasts(L.p, tm[1]);
    const cn = (await cards(S.p)) + (await cards(L.p)) - cm;
    ok(there && back && pub1 && pub1 !== pub0 && said === 0 && cn === 0,
      `A10: the switch on: a new start with a new key, and live again through the folder, with no card and no “Live with …” (new key ${!!pub1 && pub1 !== pub0}, live ${back}, ${cn} cards, ${said} “Live with …”)`);
    // storage restored from the open page (Writer.restore, when the browser threw the database away): link:live as Live
    // keeps it, with no live pair or its key, and the switch, today's wrong count, and the last partner kept
    await L.p.evaluate(() => { const V = window.__board21.live; V.wrong = { day: V.today(), n: 2 }; V.savePair(); });
    await L.p.waitForTimeout(500);
    await L.p.evaluate(() => window.__board21.store.tx('readwrite', s => { s.delete('link:live'); }));
    await L.p.evaluate(() => window.__board21.writer.restore());
    await L.p.waitForTimeout(1500);
    const rs = await liveStore(L.p);
    ok(back && rs && !rs.pair && rs.auto !== false && rs.wrong && rs.wrong.n === 2 && !!(rs.met && rs.met[sDev]),
      `A10: storage restored from the open page: no live pair or key written, and the switch, today’s wrong count, and the last partner kept (${JSON.stringify(rs && { auto: rs.auto, wrong: rs.wrong, pair: !!rs.pair, met: !!(rs.met && rs.met[sDev]) })})`);
    await L.p.evaluate(() => { const V = window.__board21.live; V.wrong = { day: '', n: 0 }; V.savePair(); });
    // a manual pair saved with no switch in the record (as an earlier labs build saved it) is forgotten at the next start:
    // no card, no toast, and live through the folder
    const pair = { dev: sDev, name: 'Room 10 smartboard', board: '', key: 'A'.repeat(43), pid: 'A'.repeat(22), room: 'A'.repeat(43), role: 'host', code: '', codeAt: Date.now(), at: Date.now(), seenAt: Date.now() };
    const met = ((await liveStore(L.p)) || {}).met || {};
    await L.p.evaluate(([pair, met]) => window.__board21.writer.put('link:live', 'link', { v: 1, met, pair }), [pair, met]);
    await L.p.waitForTimeout(500);
    if (back) await reloadDev(L);
    await L.p.waitForTimeout(1500);
    const gone = !(await L.p.evaluate(() => { const p = window.__board21.live.pair; return !!p && !p.auto; })) && !((await liveStore(L.p)) || {}).pair;
    const again = back && await pump(S, L, 15000);
    const lSaid = (await toasts(L.p)).filter(t => /^Live with |Room 10 smartboard/.test(t.text)).map(t => t.text);
    ok(gone && again && !(await cards(L.p)) && !lSaid.length,
      `A10: a manual pair saved with no switch in its record is forgotten at the next start: no card, no toast, and live through the folder (gone ${gone}, live ${again}, toasts ${JSON.stringify(lSaid)})`);

    // ---- A11: Unlink: the live file deleted, bye 'off', and the smartboard shows Not live with no toast
    await watchBye(L.p);
    await L.p.evaluate(() => window.__board21.link.unlink()); await L.p.waitForTimeout(1500);
    const unlinked = await fileText(L.p, lName) === null && await sentBye(L.p, 'off');
    const quiet = await eventually(async () => !(await isLive(S)), 8000) && await toastFree(S.p) && (await statusIs(S, 'live.status.notLive')).is;
    ok(again && unlinked && quiet, `A11: Unlink: the live file deleted and bye “off”; the smartboard shows Not live, with no toast (${unlinked}, ${quiet})`);
    // a peer whose device file says left is never dialed or knocked
    const Q = await autoDev(browser, 'Room 10 desk laptop', errors, server, { link: false });
    await bringAll(S, Q); await linkFolder(Q.p);
    const qKnocks = await knocks(Q, sDev), qLive = qKnocks ? await fileText(Q.p, await liveName(Q.p)) : null;
    const qName = await liveName(Q.p), qOwn = await ownFile(Q.p);
    await Q.p.evaluate(() => window.__board21.link.unlink()); await Q.p.waitForTimeout(1500);
    const dq = await dials(server, S);
    await putText(S.p, qOwn, await fileText(Q.p, qOwn)); if (qLive) await putText(S.p, qName, qLive);
    await S.p.waitForTimeout(4000);
    const sKnock = await knockOf(S);
    ok(qKnocks && /"left"/.test(await fileText(S.p, qOwn) || '') && await dials(server, S) === dq && !(sKnock && sKnock.for === await devId(Q)),
      `A11: a device whose device file says left: its knock is never dialed, and it’s never knocked (${qKnocks ? `${await dials(server, S) - dq} dials` : 'no knock'})`);
    await Q.c.close();
    // a live file with no device file is ignored until the device file arrives
    const R = await autoDev(browser, 'Room 10 cart laptop', errors, server, { link: false });
    await bringAll(S, R); await linkFolder(R.p);
    const rKnocks = await knocks(R, sDev), dr = await dials(server, S);
    await bringLive(R, S); await S.p.waitForTimeout(3000);
    const ignored = rKnocks && await dials(server, S) === dr;
    await deliver(R.p, S.p);
    const rLive = ignored && await bothLive(S, R, 8000);
    ok(ignored && rLive, `A11: a live file with no device file is ignored, and counts once the device file arrives (ignored ${ignored}, then live ${rLive})`);
    if (rLive) await R.p.goto(BASE + '__dev/elsewhere.html');
    await S.p.waitForTimeout(1500);
    // the switch off, Unlink, or Erase everything right after a knock: its code lingers, so the knock Drive brings before
    // the delete gets a busy dial, not a wrong one
    for (const how of ['the switch off', 'Unlink', 'Erase everything']) {
      const X = await autoDev(browser, `Room 10 ${how === 'Unlink' ? 'reading' : how === 'Erase everything' ? 'math' : 'art'} laptop`, errors, server, { link: false, waits: { linger: 12000 } });
      await bringAll(S, X); await linkFolder(X.p);
      const xk = await knocks(X, sDev), xName = await liveName(X.p), xOwn = await ownFile(X.p);
      const files = xk ? { [xOwn]: await fileText(X.p, xOwn), [xName]: await fileText(X.p, xName) } : null;
      if (how === 'the switch off') await liveSwitch(X.p, false);
      else if (how === 'Unlink') await X.p.evaluate(() => window.__board21.link.unlink());
      else {
        await openSettings(X.p, 'advanced'); await X.p.click('#settings [data-act="erase"]'); await X.p.waitForSelector('#modal', { state: 'visible' });
        await X.p.locator('#modal .modal-actions .btn', { hasText: /^Erase everything$/ }).click();
        await eventually(async () => !(await X.p.evaluate(() => !!window.__board21.link.dir)), 6000);
      }
      await X.p.waitForTimeout(500);
      const b = { d: await dials(server, S), pd: told(server, S.label, 'peerDisconnected'), w: server.wrong(), own: await ownWrong(S) };
      await putFiles(S, files);
      const busy = xk && await eventually(async () => told(server, S.label, 'peerDisconnected') > b.pd, 6000);
      await S.p.waitForTimeout(500);
      ok(busy && await dials(server, S) === b.d + 1 && server.wrong() === b.w && await ownWrong(S) === b.own,
        `A11, ${how} right after a knock: its code lingers, so the dial Drive brings is let go at once: 0 wrong (${xk ? `${await dials(server, S) - b.d} dials, let go ${busy}, wrong ${server.wrong() - b.w} by the server and ${await ownWrong(S) - b.own} by the smartboard` : 'no knock'})`);
      await X.c.close();
    }

    // ---- A12: versions. A peer that needs a newer 21Board, one that's older, and a file of a newer format: no dial, no
    // knock, and the hint says which device to update.
    const V = await autoDev(browser, 'Room 10 spare laptop', errors, server, { link: false });
    await bringAll(S, V); await linkFolder(V.p);
    const vKnocks = await knocks(V, sDev), vRec = vKnocks ? await liveRecord(V.p) : null, vName = await liveName(V.p);
    await deliver(V.p, S.p);
    const cases = [['needs a newer 21Board', { lv: 2, lmin: 2 }, 'live.hint.updateThis'], ['is older', { lv: 0, lmin: 0 }, 'live.hint.updatePeer'], ['is a newer format', { v: 2 }, 'live.hint.updateThis']];
    let n = (vRec && vRec.n) || 0;
    for (const [what, change, hint] of cases) {
      const d0 = await dials(server, S);
      if (vRec) await putText(S.p, vName, JSON.stringify(Object.assign({}, vRec, change, { n: ++n, at: Date.now() })));
      await S.p.waitForTimeout(3000);
      const st = await statusIs(S, 'live.status.notLive', 'Room 10 spare laptop', hint, 3000), sk = await knockOf(S);
      ok(vRec && await dials(server, S) === d0 && !(sk && sk.for === await devId(V)) && st.is,
        `A12: a peer that ${what}: no dial, no knock, and “${await word(S.p, hint, 'Room 10 spare laptop')}” (${vRec ? JSON.stringify(st.st) : 'no record to start from'})`);
    }
    await V.c.close();

    // ---- A15: an older build: a device file and no live file. Boards merge as today, it's never knocked, and no socket
    // opens. (The smartboard writes its own live file meanwhile.)
    const O = await autoDev(browser, 'Room 10 old laptop', errors, server, { link: false });
    await deliver(S.p, O.p); await linkFolder(O.p); await exchange(S, O);
    const sk0 = server.sockets(S.label);
    await addNote(O.p, 'Field trip forms'); await exchange(S, O); await S.p.waitForTimeout(3000);
    const sRec = await liveRecord(S.p), sk1 = await knockOf(S);
    ok(sRec && sRec.open === true && await sameBoards(S.p, O.p) && !(sk1 && sk1.for === await devId(O)) && server.sockets(S.label) === sk0 && server.sockets(O.label) === 0,
      `A15: an older build with no live file merges as today, is never knocked, and no socket opens, while the smartboard has its own live file (${sRec ? 'its live file there' : 'no live file of its own'})`);
    await O.c.close();

    // ---- A16: kiosk and an iPad write no live file; the iPad shows today's manual rows
    const K = await autoDev(browser, 'Room 10 kiosk', errors, server, { kiosk: true });
    const I = await autoDev(browser, 'Room 10 iPad', errors, server, { ipad: true });
    await openSettings(I.p);
    const ipad = await I.p.evaluate(() => ({ sw: document.querySelectorAll('#settings [data-act="live-auto"]').length, show: document.querySelectorAll('#settings [data-act="live-show"]').length }));
    await I.p.keyboard.press('Escape');
    const chromeHas = !!(await liveRecord(S.p)) && await liveSwitch(S.p, true);
    ok(chromeHas && await liveWrites(K.p) === 0 && await liveWrites(I.p) === 0 && ipad.sw === 0 && ipad.show > 0,
      `A16: kiosk (${await liveWrites(K.p)}) and an iPad (${await liveWrites(I.p)}) write no live file, and the iPad has today’s rows (${JSON.stringify(ipad)}), while Chrome on a folder writes one and shows the switch (${chromeHas})`);
    // the switch off survives storage restored from the open page
    await liveSwitch(S.p, false);
    await S.p.evaluate(() => window.__board21.store.tx('readwrite', s => { s.delete('link:live'); }));
    await S.p.evaluate(() => window.__board21.writer.restore());
    await S.p.waitForTimeout(1500);
    const offKept = await liveStore(S.p);
    ok(offKept && offKept.auto === false, `A10: the switch off survives storage restored from the open page (${JSON.stringify(offKept && { auto: offKept.auto })})`);
    // a folder this device can only view: the live file's write is refused, as Google Drive refuses a viewer. No switch,
    // today's manual rows, and no more tries; linked again with the write allowed, the switch is back with no reload.
    const rowsOf = async p => { await openSettings(p); const r = await p.evaluate(() => ({ sw: document.querySelectorAll('#settings [data-act="live-auto"]').length, show: document.querySelectorAll('#settings [data-act="live-show"]').length })); await p.keyboard.press('Escape'); await p.waitForTimeout(250); return r; };
    await S.p.evaluate(n => { window.__drive = Object.assign({}, window.__drive, { denyWrite: [n] }); window.__denied = 0; }, await liveName(S.p));
    await liveSwitch(S.p, true);
    const viewer = await eventually(async () => { const r = await rowsOf(S.p); return r.sw === 0 && r.show > 0; }, 8000);
    await S.p.waitForTimeout(6000);   // (past a failed write's wait)
    const tries = await S.p.evaluate(() => window.__denied || 0);
    ok(viewer && tries >= 1 && tries <= 2, `A16: a folder this device can only view: no switch, today’s manual rows, and ${tries} tries at its live file (rows ${JSON.stringify(await rowsOf(S.p))})`);
    const w0 = await liveWrites(S.p);
    await S.p.evaluate(() => { window.__drive.denyWrite = []; return window.__board21.link.unlink(); }); await S.p.waitForTimeout(1000);
    await linkFolder(S.p);
    const editor = await eventually(async () => (await rowsOf(S.p)).sw === 1 && await liveWrites(S.p) > w0, 10000);
    ok(viewer && editor, `A16: linked again where it can write: the switch is back and its live file written, with no reload (${JSON.stringify(await rowsOf(S.p))}, ${await liveWrites(S.p) - w0} writes)`);
    noErrors(errors);
    for (const d of [S, L, R, K, I]) await d.c.close();
  }],

  ['Live sync through the folder: a school day on the clock (A13), and the proof (A14)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' }), big = { link: false, screen: { width: 3840, height: 2160 } };
    // ---- A13: 1.4's day. The smartboard opens; the laptop opens and knocks (so it hosts), sleeps 4 times and knocks
    // when it wakes, reloads once, and closes; the smartboard closes. At most 8 writes on the laptop, 2 on the
    // smartboard (a close write counts whether or not it lands), and at most 1 wrong in all.
    const S = await autoDev(browser, 'Room 13 smartboard', errors, server, big), L = await autoDev(browser, 'Room 13 laptop', errors, server, { link: false });
    let day = await goLive(S, L);
    const sDev = await devId(S);
    for (let i = 0; i < 4 && day; i++) {
      await sleepDev(L, server);
      await S.p.waitForTimeout(4000 + 2000 + 1500);   // (the smartboard sees the drop, and its heal finds nobody; it was the guest, so it waits)
      await wakeDev(L, 6 * 60e3);
      day = await knocks(L, sDev, 10000) && await pump(S, L);
    }
    let lw = await liveWrites(L.p), sw = 0;
    const sSleeps = await liveWrites(S.p);
    ok(day && sSleeps === 1, `A13: the laptop sleeps 4 times; each time it wakes, it knocks and the smartboard dials (${day}; the smartboard wrote ${sSleeps})`);
    if (day) { await reloadDev(L); lw += 1; day = await pump(S, L, 15000); }
    ok(day, `A13: the laptop reloads: live again (${day})`);
    const wrong = server.wrong() + await ownWrong(S) + await ownWrong(L);
    lw += await liveWrites(L.p) + 1; sw = await liveWrites(S.p) + 1;
    await L.p.goto(BASE + '__dev/elsewhere.html'); await S.p.goto(BASE + '__dev/elsewhere.html');
    ok(day && lw <= 8 && sw <= 2 && wrong <= 1, `A13: a school day: ${lw} live-file writes on the laptop, ${sw} on the smartboard, ${wrong} wrong`);
    await S.c.close(); await L.c.close();

    // ---- A13: forced failures. 3 wrong codes in a day, then dial: false: no 4th dial, it still links by knocking, and
    // dialing comes back the next date.
    const T = await autoDev(browser, 'Room 14 smartboard', errors, server, { screen: { width: 3840, height: 2160 }, waits: { newcomer: 6000, dropHold: 6000 } });
    const dead = [];
    for (let i = 0; i < 4; i++) dead.push(await deadKnock(browser, T, `Room 14 laptop ${i + 1}`, errors, server));
    for (let i = 0; i < 3; i++) if (dead[i]) { await putFiles(T, dead[i]); await eventually(async () => await ownWrong(T) === i + 1, 6000); }
    await T.p.waitForTimeout(1500);
    const capped = await liveRecord(T.p);
    ok(dead.every(Boolean) && await ownWrong(T) === 3 && capped && capped.dial === false, `A13: 3 wrong codes in a day: the smartboard writes dial: false (${dead.filter(Boolean).length} dead knocks, its count ${await ownWrong(T)}, dial ${capped && capped.dial})`);
    const d4 = await dials(server, T);
    await putFiles(T, dead[3]); await T.p.waitForTimeout(3000);
    ok(dead[3] && await dials(server, T) === d4, `A13: and it dials no 4th code that day (${await dials(server, T) - d4})`);
    const N = await autoDev(browser, 'Room 14 laptop 5', errors, server, { link: false });
    await bringAll(T, N); await linkFolder(N.p); await N.p.waitForTimeout(2000);
    const nQuiet = !(await knockOf(N));
    await bringAll(N, T);
    const tKnocks = await knocks(T, await devId(N)), tn = tKnocks && await pump(T, N);
    ok(capped && capped.dial === false && nQuiet && tKnocks && tn, `A13: a new laptop doesn’t knock it; it knocks the laptop instead, and they go live (laptop quiet ${nQuiet}, knocked ${tKnocks}, live ${tn})`);
    if (tn) await N.p.goto(BASE + '__dev/elsewhere.html');
    await tick(T.p, 24 * 36e5);
    const next = await eventually(async () => { const r = await liveRecord(T.p); return !!r && r.dial === true; }, 10000);
    const M = await autoDev(browser, 'Room 14 laptop 6', errors, server, { link: false });
    await tick(M.p, 24 * 36e5);   // (the laptop's clock is at the next date too: its record and knock are read by the smartboard's)
    await bringAll(T, M); await linkFolder(M.p);
    const mKnocks = await knocks(M, await devId(T)), dm = await dials(server, T);
    if (mKnocks) await bringAll(M, T);
    const dialsAgain = mKnocks && await eventually(async () => await dials(server, T) > dm, 6000);
    ok(next && dialsAgain, `A13: the next date: its record says dial: true again, and it dials a knock (record ${next}, dialed ${dialsAgain})`);
    for (const d of [T, N, M]) await d.c.close();

    // ---- A14: the proof. G is the smartboard each laptop knocks.
    const G = await autoDev(browser, 'Room 15 smartboard', errors, server, { screen: { width: 3840, height: 2160 } }), gDev = await devId(G);
    const got = d => d.p.evaluate(() => window.__board21.live.stats.got);
    // a middle box: the matching service sends the smartboard's dial to a relay, which dials the laptop itself
    const H1 = await autoDev(browser, 'Room 15 laptop', errors, server, { link: false });
    await bringAll(G, H1); await linkFolder(H1.p);
    const k1 = await knocks(H1, gDev);
    let relayed = 0;
    if (k1) {
      const code = (await knockOf(H1)).code;
      server.mitm(code, 'relay');
      const M1 = await rawPeer(browser, server, 'relay');
      await M1.p.evaluate(c => window.rawRelay(c), code);
      await H1.p.waitForTimeout(800);
      await bringAll(H1, G); await G.p.waitForTimeout(8000);
      relayed = (await rawOf(M1.p)).relayed;
      server.relay = null; await M1.c.close();
    }
    ok(k1 && relayed >= 3 && !(await isLive(G)) && !(await isLive(H1)) && await got(G) === 0 && await got(H1) === 0,
      `A14: a middle box with the code: each proof names its own connection, so it fails: never live, and no board crosses (relayed ${relayed}, files ${await got(G)} and ${await got(H1)})`);
    await H1.c.close();
    // a 21Cast sender takes the code: refused with no Allow? card, and the laptop knocks again, once
    const H2 = await autoDev(browser, 'Room 16 laptop', errors, server, { link: false });
    await bringAll(G, H2); await linkFolder(H2.p); await deliver(H2.p, G.p);   // (the laptop's device file too: design 2.2)
    const k2 = await knocks(H2, gDev), code2 = k2 ? (await knockOf(H2)).code : null, w2 = await liveWrites(H2.p);
    if (k2) server.castSender(code2);
    const reknock = k2 && await eventually(async () => { const k = await knockOf(H2); return !!k && k.code !== code2; }, 10000);
    await H2.p.waitForTimeout(2000);
    ok(reknock && await liveWrites(H2.p) === w2 + 1 && await noCards(H2), `A14: a 21Cast sender takes the code: refused with no Allow? card, and the laptop knocks again once (${reknock ? `${await liveWrites(H2.p) - w2} writes` : 'no new knock'})`);
    const gh = reknock && await pump(G, H2);
    ok(gh, `A14: and the smartboard dials the new knock (live ${gh})`);
    // a knock made for the smartboard's old key: it reloads (a new key pair), then that knock arrives again
    const oldText = gh ? await fileText(H2.p, await liveName(H2.p)) : null;
    if (oldText) {
      await reloadDev(G);
      const r = JSON.parse(oldText), dg = await dials(server, G);
      r.n = (r.n || 0) + 1; r.at = Date.now(); if (r.knock) r.knock.until = Date.now() + 120e3;
      await putText(G.p, await liveName(H2.p), JSON.stringify(r)); await G.p.waitForTimeout(4000);
      ok(r.knock && r.knock.for === gDev && await dials(server, G) === dg, `A14: a knock made for the smartboard’s old key is never dialed (${await dials(server, G) - dg} dials)`);
    } else ok(false, 'A14: a knock made for an old key is never dialed (no knock to start from)');
    // someone who can read every file has the smartboard's knock (its code and pid) but neither private key. Dialing it
    // as the laptop it names, its proof fails, and nothing crosses.
    const gk = oldText && await knocks(G, await devId(H2)) ? await knockOf(G) : null, V = await autoDev(browser, 'Room 16 reader', errors, server, { link: false });
    if (gk) {
      const forged = { v: 1, pair: { dev: gk.for, name: 'Room 16 laptop', board: ((await liveRecord(G.p)) || {}).board || '', key: 'A'.repeat(43), pid: gk.pid, room: 'A'.repeat(43), role: 'guest', code: gk.code, codeAt: Date.now(), at: Date.now(), seenAt: Date.now() } };
      await V.p.evaluate(v => window.__board21.writer.put('link:live', 'link', v), forged);
      await V.p.reload(); await boardUp(V.p); await autoWaits(V.p);
      await G.p.waitForTimeout(8000);
    }
    ok(gk && said(server, V.label, 'registerSender') >= 1 && !(await isLive(G)) && !(await isLive(V)) && await got(G) === 0 && await got(V) === 0,
      `A14: a reader of every file dials the smartboard’s knock as the laptop, with the knock’s pid and no key: the proof fails, and nothing crosses (${gk ? `${said(server, V.label, 'registerSender')} dials, files ${await got(G)} and ${await got(V)}` : 'no knock to start from'})`);
    // (a device removed after a knock was written can't work out that knock's K: tests/live-math.js L3, a third key pair)
    noErrors(errors);
    for (const d of [G, H2, V]) await d.c.close();
  }],

  ['Live sync through the folder: both servers (A17), a pair that can’t reach each other (A18), and a refused origin (A23)', async (browser) => {
    const errors = [], big = { link: false, screen: { width: 3840, height: 2160 } };
    // ---- A17: going live and a reload, on the old server and on the new one with codes of 6 and 8 (A6 runs on both too)
    for (const cfg of [{ mode: 'old' }, { mode: 'new', codeLength: 6 }, { mode: 'new', codeLength: 8 }]) {
      const server = matchServer(cfg), len = cfg.codeLength || 4, tag = `A17 (${cfg.mode} server, codes of ${len})`;
      const S = await autoDev(browser, 'Room 17 smartboard', errors, server, big), L = await autoDev(browser, 'Room 17 laptop', errors, server, { link: false });
      await setUp(S, L);
      const k = await knocks(L, await devId(S)), code = k ? (await knockOf(L)).code : '';
      const up = k && await pump(S, L);
      ok(up && code.length === len && server.wrong() === 0 && await noCards(S, L), `${tag}: live with no taps, with the code as the server wrote it (${code || 'no knock'}, live ${up})`);
      if (up) await reloadDev(S);
      const back = up && await pump(S, L, 15000);
      ok(back && server.wrong() === 0, `${tag}: the smartboard reloads: live again, 0 wrong (${back})`);
      for (const d of [S, L]) await d.c.close();
    }
    // a knock whose code has a Q, against the new server, is never sent
    const sq = matchServer({ mode: 'new' });
    const TQ = await autoDev(browser, 'Room 18 smartboard', errors, sq, { screen: { width: 3840, height: 2160 } }), KQ = await autoDev(browser, 'Room 18 laptop', errors, sq, { link: false });
    await bringAll(TQ, KQ); await linkFolder(KQ.p);
    const kq = await knocks(KQ, await devId(TQ));
    if (kq) {
      const r = await liveRecord(KQ.p);
      r.knock.code = 'Q' + r.knock.code.slice(1);
      await putText(TQ.p, await liveName(KQ.p), JSON.stringify(r)); await deliver(KQ.p, TQ.p);
    }
    await TQ.p.waitForTimeout(4000);
    ok(kq && await dials(sq, TQ) === 0 && sq.wrong() === 0, `A17: a knock whose code has a Q, against the new server: never sent (${kq ? `${await dials(sq, TQ)} dials` : 'no knock'})`);
    for (const d of [TQ, KQ]) await d.c.close();
    // rateLimited: not counted as wrong, and no dial until the pause is over
    const sr = matchServer({ mode: 'new' });
    const TR = await autoDev(browser, 'Room 19 smartboard', errors, sr, { screen: { width: 3840, height: 2160 }, waits: { pause: 15000 } }), KR = await autoDev(browser, 'Room 19 laptop', errors, sr, { link: false });
    await bringAll(TR, KR); await linkFolder(KR.p);
    const kr = await knocks(KR, await devId(TR));
    for (let i = 0; i < 10; i++) { const g = conn(sr, 'burn' + i); for (let j = 0; j < 3; j++) tryCode(g, 'KMPR'); }
    const wr = sr.wrong();
    if (kr) await bringAll(KR, TR);
    const limited = kr && await eventually(async () => sr.frames.some(f => f.to === TR.label && /rateLimited/.test(f.text)), 6000);
    const pubR = await pubOf(KR);
    if (limited) await reloadDev(KR);   // (a new knock, with a new key)
    const kr2 = limited && await knocksAnew(KR, await devId(TR), pubR), dr = await dials(sr, TR);
    if (kr2) await bringAll(KR, TR);
    await TR.p.waitForTimeout(2500);
    const paused = kr2 && await dials(sr, TR) === dr;
    const after = paused && await eventually(async () => await dials(sr, TR) > dr, 15000);
    ok(limited && paused && after && sr.wrong() === wr && await ownWrong(TR) === 0,
      `A17: rateLimited: not counted as wrong, no dial during the pause, and the next knock is dialed after it (limited ${limited}, paused ${paused}, then dialed ${after})`);
    for (const d of [TR, KR]) await d.c.close();
    // ... and when nothing new happens: once the pause is over, the device that was refused knocks, and they go live
    const sp = matchServer({ mode: 'new' });
    const TP = await autoDev(browser, 'Room 19 cart smartboard', errors, sp, { screen: { width: 3840, height: 2160 }, waits: { pause: 8000 } }), KP = await autoDev(browser, 'Room 19 cart laptop', errors, sp, { link: false, waits: { newcomer: 6000 } });
    await bringAll(TP, KP); await linkFolder(KP.p);
    const kpk = await knocks(KP, await devId(TP));
    for (let i = 0; i < 10; i++) { const g = conn(sp, 'spent' + i); for (let j = 0; j < 3; j++) tryCode(g, 'KMPR'); }
    const wp = sp.wrong();
    if (kpk) await bringAll(KP, TP);
    const limitedP = kpk && await eventually(async () => sp.frames.some(f => f.to === TP.label && /rateLimited/.test(f.text)), 6000);
    if (limitedP) sp.advance(60e3);   // (the address earns 3 tries back, for the dial after the pause)
    const liveP = limitedP && await pump(TP, KP, 25000);
    ok(liveP && sp.wrong() === wp && await ownWrong(TP) === 0 && await ownWrong(KP) === 0,
      `A17: rateLimited, then nothing new: once the pause is over, the refused device knocks, and they go live: 0 wrong (limited ${limitedP}, live ${liveP})`);
    for (const d of [TP, KP]) await d.c.close();

    // ---- A18: the code is right and the answer comes back, but no channel opens
    const sb = matchServer({ mode: 'new', blockIce: true }), uw = { trial: 4000, unreach: 15000, unreachLong: 60000 };
    const U = await autoDev(browser, 'Room 20 smartboard', errors, sb, Object.assign({ waits: uw }, big)), W = await autoDev(browser, 'Room 20 laptop', errors, sb, { link: false, waits: uw });
    await setUp(U, W);
    const kw = await knocks(W, await devId(U));
    if (kw) await bringAll(W, U);
    const marked = kw ? await statusIs(U, 'live.status.notLive', 'Room 20 laptop', 'live.hint.reach', 12000) : { is: false, st: null };
    ok(kw && marked.is && sb.wrong() === 0, `A18: the code accepted and the answer back, but no channel: 0 wrong, and “${await word(U.p, 'live.hint.reach', 'Room 20 laptop')}” (${JSON.stringify(marked.st)})`);
    // the first 5 min (15 s here): no knocks or dials for that peer; then one more try; then an hour of none
    const tries0 = await dials(sb, U) + await dials(sb, W);
    for (const end = Date.now() + 35000; Date.now() < end; await U.p.waitForTimeout(1000)) { await bringLive(U, W); await bringLive(W, U); }
    const tries = await dials(sb, U) + await dials(sb, W) - tries0;
    ok(kw && marked.is && tries === 1 && await liveWrites(U.p) <= 2 && await liveWrites(W.p) <= 2 && sb.wrong() === 0,
      `A18: in its first hour, one more try after the 5-min mark, then none, and at most 2 writes each (${tries} more dials, writes ${await liveWrites(U.p)} and ${await liveWrites(W.p)})`);
    for (const d of [U, W]) await d.c.close();
    // a server restart mid-pair isn't a mark: the laptop knocks again, and the smartboard dials that at once
    const sm = matchServer({ mode: 'new' });
    const P = await autoDev(browser, 'Room 21 smartboard', errors, sm, { screen: { width: 3840, height: 2160 } }), Q = await autoDev(browser, 'Room 21 laptop', errors, sm, { link: false });
    await bringAll(P, Q); await linkFolder(Q.p);
    const kp = await knocks(Q, await devId(P)), code0 = kp ? (await knockOf(Q)).code : '';
    let armed = kp;
    const tell = sm.tell.bind(sm);
    sm.tell = (c, m) => { tell(c, m); if (armed && m.type === 'codeAccepted' && c.label === P.label) { armed = false; setImmediate(() => sm.restart()); } };
    if (kp) await bringAll(Q, P);
    const restarted = kp && await eventually(async () => !armed, 6000);
    const reknock = restarted && await eventually(async () => { const k = await knockOf(Q); return !!k && k.code !== code0; }, 1500 + 8000);
    const dp = await dials(sm, P);
    if (reknock) await bringLive(Q, P);
    const quick = reknock && await eventually(async () => await dials(sm, P) > dp, 3000), pq = quick && await pump(P, Q);
    ok(restarted && reknock && quick && pq && sm.wrong() === 0, `A18: a server restart mid-pair isn’t a mark: the laptop knocks again, and the smartboard dials it at once (restart ${restarted}, knocked again ${reknock}, dialed ${quick}, live ${pq})`);
    for (const d of [P, Q]) await d.c.close();

    // ---- A23: the matching service refuses this page's origin: no socket gets config, so no knock and no write
    const so = matchServer({ mode: 'new', origins: ['https://static.ccsd21.org'] });
    const R = await autoDev(browser, 'Room 22 smartboard', errors, so, big), Z = await autoDev(browser, 'Room 22 laptop', errors, so, { link: false });
    await linkUp(R); await bringAll(R, Z); await linkFolder(Z.p);
    await Z.p.waitForTimeout(4000);
    const zs = await statusIs(Z, 'live.status.notLive', '', 'live.hint.network', 3000);
    ok(so.refused.includes(Z.label) && zs.is && await liveWrites(Z.p) === 0 && !(await knockOf(Z)),
      `A23: a refused origin: Not live, with “${await word(Z.p, 'live.hint.network')}”, 0 writes, and no knock (refused ${so.refused.includes(Z.label)}, ${JSON.stringify(zs.st)}, ${await liveWrites(Z.p)} writes)`);
    noErrors(errors);
    for (const d of [R, Z]) await d.c.close();
  }],

  ['Live sync through the folder: Settings in every state and size (A19), two tabs (A21), a hidden page (A22), and sockets (A25)', async (browser) => {
    const errors = [], server = matchServer({ mode: 'new' });
    // ---- A19: Settings › Live sync in each state, on a 1366 × 768 laptop at 100% and 200% and a 3840 × 2160 smartboard
    // at 200%: the row says the state's words, and nothing is cut off.
    const S = await autoDev(browser, 'Room 23 smartboard', errors, server, { link: false, viewport: { width: 3840, height: 2160 }, screen: { width: 3840, height: 2160 } });
    const L = await autoDev(browser, 'Room 23 laptop', errors, server, { link: false, viewport: { width: 1366, height: 768 } });
    const look = async (d, scales, state, key, name, hint) => {
      for (const sc of scales) {
        await d.p.evaluate(s => window.__board21.setBoardScale(s), sc); await d.p.waitForTimeout(300);
        const st = await statusIs(d, key, name, hint, 4000);
        await openSettings(d.p); await d.p.locator('#settings .live-group').scrollIntoViewIfNeeded();
        const bad = await fitsIn(d.p, '#settings .live-group');
        await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250);
        const w = (await d.p.viewportSize()).width;
        ok(st.is && !bad.length, `A19: ${state} at ${w} wide and ${sc * 100}%: “${st.st.lbl}”${st.st.hint ? ` / “${st.st.hint}”` : ''}${bad.length ? '; ' + bad.join('; ') : ''}`);
      }
      await d.p.evaluate(() => window.__board21.setBoardScale(1));
    };
    // Board Sync off: today's rows, and no switch
    await openSettings(L.p);
    const today = await L.p.evaluate(() => ({ sw: document.querySelectorAll('#settings [data-act="live-auto"]').length, show: document.querySelectorAll('#settings [data-act="live-show"]').length }));
    await L.p.keyboard.press('Escape');
    await linkFolder(S.p); await S.p.waitForTimeout(1500);
    await look(S, [2], 'alone', 'live.status.notLive', '', '');
    await openSettings(S.p);
    const sw = await S.p.evaluate(() => { const b = document.querySelector('#settings [data-act="live-auto"]'); return b ? { name: b.getAttribute('aria-label'), on: b.getAttribute('aria-checked') } : null; });
    await S.p.keyboard.press('Escape');
    ok(today.sw === 0 && today.show > 0 && sw && sw.name === 'Live sync' && sw.on === 'true',
      `A19: with Board Sync off, today’s rows and no switch (${JSON.stringify(today)}); on a folder, a switch named Live sync, on (${JSON.stringify(sw)})`);
    await bringAll(S, L); await linkFolder(L.p); await deliver(L.p, S.p);   // (the laptop's device file too: design 2.2)
    const up = await knocks(L, await devId(S)) && await pump(S, L);
    if (up) { await look(S, [2], 'live', 'live.status.live', 'Room 23 laptop', ''); await look(L, [1, 2], 'live', 'live.status.live', 'Room 23 smartboard', ''); }
    else ok(false, 'A19: live, at every size (never live)');
    // every hint of design 10.1, with a name of 60 letters, as autoStatus gives them: shown, and nothing cut off
    const LONG = 'Room 214 smartboard by the tall windows in the north hallway';
    const hints = [['live.status.live', 'live.hint.getting'], ['live.status.live', 'live.hint.newer'], ['live.status.live', 'live.hint.tooBig'], ['live.status.live', 'live.hint.paused'],
      ['live.status.notLive', 'live.hint.network'], ['live.status.notLive', 'live.hint.reach'], ['live.status.notLive', 'live.hint.updateThis'], ['live.status.notLive', 'live.hint.updatePeer']];
    for (const [k1, k2] of hints) {
      const lbl = await word(L.p, k1, LONG), hint = await word(L.p, k2, LONG), bad = [];
      for (const [d, sc] of [[L, 1], [L, 2], [S, 2]]) {
        await d.p.evaluate(([lbl, hint, sc]) => { const V = window.__board21.live; V.__status = V.__status || V.autoStatus; V.autoStatus = () => ({ lbl, hint }); window.__board21.setBoardScale(sc); }, [lbl, hint, sc]);
        await d.p.waitForTimeout(300);
        await openSettings(d.p); await d.p.locator('#settings .live-group').scrollIntoViewIfNeeded();
        const st = await d.p.evaluate(() => { const g = document.querySelector('#settings .live-row'); return g ? [((g.querySelector('.lbl') || {}).textContent || '').trim(), ((g.querySelector('.hint') || {}).textContent || '').trim()] : []; });
        const at = `${(await d.p.viewportSize()).width} wide at ${sc * 100}%`;
        if (st[0] !== lbl || st[1] !== hint) bad.push(`${at}: shows “${st.join(' / ')}”`);
        bad.push(...(await fitsIn(d.p, '#settings .live-group')).map(b => `${at}: ${b}`));
        await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250);
      }
      ok(up && !bad.length, `A19: “${lbl}” / “${hint}” at 1366 wide (100% and 200%) and 3840 wide (200%)${bad.length ? ': ' + bad.join('; ') : ''}`);
    }
    for (const d of [L, S]) await d.p.evaluate(() => { const V = window.__board21.live; if (V.__status) { V.autoStatus = V.__status; delete V.__status; } window.__board21.setBoardScale(1); });
    // the other tab: today's line, and where to change it
    const L2 = await L.c.newPage();
    L2.on('pageerror', e => errors.push('the laptop’s second tab: ' + e.message));
    await L2.goto(BASE); await boardUp(L2); await syncWaits(L2, { idle: 2500 }); await autoWaits(L2); await watchCard(L2); await linkFolder(L2);
    const D2 = { p: L2, c: L.c, label: L.label };
    await openSettings(L2); const hint2 = await L2.evaluate(() => ((document.querySelector('#settings .live-row .hint') || {}).textContent || '').trim()); await L2.keyboard.press('Escape');
    await L2.waitForTimeout(250);
    const bad2 = await (async () => { await openSettings(L2); const b = await fitsIn(L2, '#settings .live-group'); await L2.keyboard.press('Escape'); return b; })();
    ok(up && hint2 === await word(L2, 'live.hint.otherTab') && !bad2.length, `A19: another tab of the laptop: “${hint2}”${bad2.length ? '; ' + bad2.join('; ') : ''}`);

    // ---- A21: two tabs. Only the tab that holds the lock writes the live file and opens sockets; a note typed in the
    // other shows on the smartboard in under 1.5 s.
    const ik = up ? await addNote(L.p, 'Reading groups') : null;
    if (ik) await L.p.waitForTimeout(2000);
    const ms = ik ? await typeAndTime(D2, S, ik, 'Reading groups: blue table', 1500) : -1;
    ok(up && await liveWrites(L2) === 0 && ms >= 0, `A21: only the tab holding the link writes the live file (the other wrote ${await liveWrites(L2)}), and a note typed in the other tab shows on the smartboard in under 1.5 s (${ms} ms)`);
    // a hidden holder with a front tab: the smartboard reloads and knocks it; it dials within 5 s
    const pubS = await pubOf(S);
    if (up) { await autoWaits(L.p, { lookHidden: 60000 }); await hide(L.p, true); await reloadDev(S); }
    const sKnocks = up && await knocksAnew(S, await devId(L), pubS), dl = await dials(server, L);
    if (sKnocks) await bringAll(S, L);
    const hiddenDial = sKnocks && await eventually(async () => await dials(server, L) > dl, 5000);
    const back = hiddenDial && await bothLive(S, L, 8000);
    ok(hiddenDial && back, `A21: a hidden holder with a front tab dials a delivered knock within 5 s (knocked ${sKnocks}, dialed ${hiddenDial}, live ${back})`);
    // closing the holder hands over: a new key pair and a start write, live again within one delivery (A4's tab row)
    const pubL = await pubOf(L);
    if (back) await L.p.close();
    const handed = back && await knocksAnew(D2, await devId(S), pubL, 10000), pub2 = await pubOf(D2);
    if (handed) await bringLive(D2, S);
    const live2 = handed && await bothLive(S, D2, 8000);
    ok(live2 && pub2 && pub2 !== pubL && await liveWrites(L2) === 1, `A21 and A4, a tab closes with another open: the other takes over with a new key pair and a start write, and the smartboard dials it (new key ${!!pub2 && pub2 !== pubL}, ${await liveWrites(L2)} writes, live ${live2})`);
    ok(up && await noCards(S, D2), `A19: no card opened while they went live, in either tab${up ? '' : ' (never live)'}`);
    for (const d of [S]) await d.c.close();
    await L.c.close();

    // ---- A19: Connecting, while a dial waits for a channel that never opens
    const sc = matchServer({ mode: 'new', blockIce: true });
    const C1 = await autoDev(browser, 'Room 24 smartboard', errors, sc, { link: false, viewport: { width: 3840, height: 2160 }, screen: { width: 3840, height: 2160 }, waits: { trial: 40000 } });
    const C2 = await autoDev(browser, 'Room 24 laptop', errors, sc, { link: false, viewport: { width: 1366, height: 768 }, waits: { trial: 40000 } });
    await setUp(C1, C2);
    const ck = await knocks(C2, await devId(C1));
    if (ck) { await bringAll(C2, C1); await C1.p.waitForTimeout(800); await look(C1, [2], 'connecting', 'live.status.connecting', 'Room 24 laptop', ''); await look(C2, [1, 2], 'connecting', 'live.status.connecting', 'Room 24 smartboard', ''); }
    else ok(false, 'A19: Connecting, at every size (no knock)');
    // ... and Off: the switch off shows today's manual row after the line
    await liveSwitch(C2.p, false);
    await look(C2, [1, 2], 'off', 'live.status.off', '', undefined);
    for (const d of [C1, C2]) await d.c.close();

    // ---- A22: a hidden page dials a delivered knock within its hidden look, and a delivery with the same size and date
    // is read at the next reread
    const H = await autoDev(browser, 'Room 25 smartboard', errors, server, { screen: { width: 3840, height: 2160 } }), K = await autoDev(browser, 'Room 25 laptop', errors, server, { link: false });
    await hide(H.p, true);
    await bringAll(H, K); await linkFolder(K.p);
    const hk = await knocks(K, await devId(H)), dh = await dials(server, H);
    if (hk) await bringAll(K, H);
    const hd = hk && await eventually(async () => await dials(server, H) > dh, 3000 + 2000);
    ok(hd, `A22: a hidden page dials a delivered knock within its hidden look (knocked ${hk}, dialed ${hd})`);
    for (const d of [H, K]) await d.c.close();
    const H2 = await autoDev(browser, 'Room 26 smartboard', errors, server, { screen: { width: 3840, height: 2160 } }), K2 = await autoDev(browser, 'Room 26 laptop', errors, server, { link: false });
    await bringAll(H2, K2); await linkFolder(K2.p);
    const k2 = await knocks(K2, await devId(H2)), r2 = k2 ? await liveRecord(K2.p) : null, n2 = await liveName(K2.p);
    if (r2) { await putText(H2.p, n2, JSON.stringify(Object.assign({}, r2, { open: false, knock: null, n: (r2.n || 1) - 1 }))); await deliver(K2.p, H2.p); }
    await H2.p.waitForTimeout(2000);
    const d22 = await dials(server, H2);
    if (r2) await bringLive(K2, H2, { sameStamp: true });
    const reread = r2 && await eventually(async () => await dials(server, H2) > d22, 3000 + 1000 + 2500);
    ok(reread, `A22: new content with the same size and date is read at the next reread, and its knock dialed (knocked ${k2}, dialed ${reread})`);
    for (const d of [H2, K2]) await d.c.close();

    // ---- A25: sockets. A dial while my own code lingers uses a second socket, and the linger answers a stray dial with
    // disconnectPeer without touching the dial.
    const ss = matchServer({ mode: 'new' });
    const Y = await autoDev(browser, 'Room 27 smartboard', errors, ss, { screen: { width: 3840, height: 2160 } });
    const X = await autoDev(browser, 'Room 27 laptop', errors, ss, { link: false, waits: { newcomer: 6000, linger: 12000 } });
    await bringAll(Y, X); await linkFolder(X.p);
    const xk = await knocks(X, await devId(Y)), xCode = xk ? (await knockOf(X)).code : null;
    await X.p.waitForTimeout(6500);   // (its hold is over: its code lingers, and Y never saw the knock)
    const Z = await autoDev(browser, 'Room 27 cart laptop', errors, ss, { link: false });
    await bringAll(X, Z); await linkFolder(Z.p);
    const zk = await knocks(Z, await devId(X));
    let most = 0;
    const watch = setInterval(() => { most = Math.max(most, ss.open(X.label).length); }, 50);
    if (zk) await bringAll(Z, X);
    const xdp = said(ss, X.label, 'disconnectPeer'), stray = xCode ? conn(ss, 'stray') : null, strayGot = stray ? tryCode(stray, xCode) : () => [];
    const xz = zk && await bothLive(X, Z, 10000);
    clearInterval(watch);
    const sk = kinds(strayGot());
    ok(xz && most === 2 && /codeAccepted \| peerDisconnected/.test(sk) && said(ss, X.label, 'disconnectPeer') > xdp, `A25: a dial while my code lingers uses a second socket, and the linger lets a stray dial go at once (live ${xz}, ${most} sockets at most, the stray heard: ${sk || 'nothing'})`);
    // a server that goes silent on an open socket (no codeRegistered in time) gets a new socket
    let silenced = false;
    const accept = ss.accept.bind(ss);
    ss.accept = (ws, label, o) => { const c = accept(ws, label, o); if (c && label === 'Room 27 spare laptop' && !silenced) { silenced = true; c.silentAt = ss.now(); } return c; };
    const Wd = await autoDev(browser, 'Room 27 spare laptop', errors, ss, { link: false });
    await bringAll(Y, Wd); await linkFolder(Wd.p);
    const wk = await knocks(Wd, await devId(Y), 2000 + 1500 + 6000);
    ok(silenced && wk && ss.sockets(Wd.label) >= 2, `A25: a socket the server stops answering is closed, and a new one registers (silenced ${silenced}, ${ss.sockets(Wd.label)} sockets, knocked ${wk})`);
    // live ending with a bye closes both sockets, and the code goes
    if (xz) await liveSwitch(Z.p, false);
    const closed = xz && await eventually(async () => ss.open(X.label).length === 0 && ss.open(Z.label).length === 0 && ss.held(X.label) === 0 && ss.held(Z.label) === 0, 8000);
    ok(closed, `A25: live ends with a bye: both close their sockets, and no code is held (sockets ${ss.open(X.label).length} and ${ss.open(Z.label).length}, codes ${ss.held(X.label)} and ${ss.held(Z.label)})`);
    noErrors(errors);
    for (const d of [X, Y, Z, Wd]) await d.c.close();
  }]

  ];
};
