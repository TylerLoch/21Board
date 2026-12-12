// The Noise Meter, with a stand-in microphone.
'use strict';
module.exports = T => {
  const { ok, BASE, boardUp, freeBoard, eventually, frameNamed, setLanguage, setTheme, lockBoard, unlockBoard, syncDev, linkFolder, deliver, exchange, shownBoard, wordsOf, openSettings } = T;
  const IK = 'noise-meter:1';

  // The stand-in microphone, in every frame: getUserMedia gives a Web Audio tone as loud as top.__mic.db (dBFS), or
  // fails with top.__mic.fail; enumerateDevices lists top.__mic.devices microphones; silent: pure digital silence. It
  // notes what was asked, each track handed out, each MediaRecorder made, and each tone another AudioContext starts
  // (the sound when too loud). permissions.query answers top.__mic.perm.
  const MIC = () => {
    let top = window;
    try { top = window.top; void top.location.href; } catch (e) { top = window; }
    if (window === top) window.__mic = Object.assign({ db: -58, fail: null, devices: 1, perm: 'prompt', silent: false, wait: 0, asked: [], tracks: [], recorders: 0, tones: 0 }, window.__micStart || {});
    const M = () => { try { return top.__mic || null; } catch (e) { return null; } };
    const mine = new WeakSet();
    if (window.OscillatorNode) {
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...a) { const m = M(); if (m && !mine.has(this.context)) m.tones++; return start.apply(this, a); };
    }
    if (window.MediaRecorder) window.MediaRecorder = new Proxy(window.MediaRecorder, { construct(t, a) { const m = M(); if (m) m.recorders++; return Reflect.construct(t, a); } });
    if (navigator.permissions) {
      const q = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = async d => (d && d.name === 'microphone' && M() ? { name: 'microphone', state: M().perm, onchange: null, addEventListener() {}, removeEventListener() {} } : q(d));
    }
    const md = navigator.mediaDevices;
    if (!md) return;
    md.enumerateDevices = async () => { const m = M(); return Array.from({ length: m ? m.devices : 0 }, () => ({ kind: 'audioinput', deviceId: '', groupId: '', label: '', toJSON() { return {}; } })); };
    md.getUserMedia = async c => {
      const m = M();
      m.asked.push(JSON.parse(JSON.stringify(c || {})));
      if (m.wait) await new Promise(r => setTimeout(r, m.wait));
      if (m.fail) { if (m.fail === 'NotAllowedError') m.perm = 'denied'; throw new DOMException('Stand-in microphone', m.fail); }
      if (!m.devices) throw new DOMException('Stand-in microphone', 'NotFoundError');
      m.perm = 'granted';
      const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination();
      mine.add(ac);
      o.frequency.value = 440; o.connect(g); g.connect(d); o.start();
      const set = () => { const x = M(); g.gain.value = !x || x.silent ? 0 : Math.SQRT2 * Math.pow(10, x.db / 20); };
      set();
      const iv = setInterval(set, 20), tr = d.stream.getAudioTracks()[0], stop = tr.stop.bind(tr);
      tr.stop = () => { stop(); clearInterval(iv); ac.close().catch(() => {}); };
      m.tracks.push(tr);
      return d.stream;
    };
  };
  const micSet = (p, v) => p.evaluate(v => Object.assign(window.__mic, v), v);
  const live = p => p.evaluate(() => window.__mic.tracks.filter(t => t.readyState === 'live').length);
  // The room's loudness in dB above the starting quiet (−60 dBFS).
  const room = (p, db) => micSet(p, { db: -60 + db });

  // A board with the stand-in microphone (start: its first values).
  async function board(browser, { width = 1366, height = 768, free = true, start = {}, opts = {} } = {}) {
    const ctx = await browser.newContext(Object.assign({ viewport: { width, height } }, opts));
    await ctx.addInitScript(`window.__micStart = ${JSON.stringify(start)};`);
    await ctx.addInitScript(MIC);
    const p = await ctx.newPage();
    const errors = [], asked = [];
    p.on('pageerror', e => errors.push(e.message));
    ctx.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob|about):/.test(u)) asked.push(u); });
    await p.goto(BASE); await boardUp(p);
    if (free) await freeBoard(p);
    return { ctx, p, errors, asked };
  }
  const open = async (p, rect) => {
    await p.evaluate(() => window.__board21.openWidget('noise-meter'));
    await eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, IK), 10000);
    if (rect) await size(p, rect);
    await p.waitForTimeout(400);
  };
  const size = async (p, r) => { await p.evaluate(([ik, r]) => window.__board21.setRect(ik, Object.assign({ x: 80, y: 60 }, r)), [IK, r]); await p.waitForTimeout(500); };
  const F = p => p.frameLocator(`.win[data-ikey="${IK}"] iframe`);
  // What the window shows: its state and level, its look and form, the card's words and button, and the title bar.
  const look = async p => {
    const f = frameNamed(p, IK);
    const w = await f.evaluate(() => {
      const card = document.getElementById('card'), b = card && card.querySelector('button'), shown = e => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
      return { state: document.body.dataset.state, level: document.body.dataset.level, look: document.body.dataset.look, form: document.body.dataset.form,
        card: shown(card) ? card.innerText.replace(/\s+/g, ' ').trim() : '', button: shown(b) ? b.textContent.trim() : '',
        pause: shown(document.getElementById('pause')), grip: [...document.querySelectorAll('.gg')].some(shown) };
    });
    w.title = await p.evaluate(ik => window.__board21.state.wins.get(ik).subtitle, IK);
    return w;
  };
  const stateIs = (p, s, ms = 8000) => eventually(async () => (await look(p)).state === s, ms);
  const levelIs = (p, l, ms = 8000) => eventually(async () => { const x = await look(p); return x.state === 'listening' && x.level === l; }, ms);
  // Stays at this level for ms, sampled every 150 ms.
  const stays = async (p, l, ms) => { for (const end = Date.now() + ms; Date.now() < end; await p.waitForTimeout(150)) if ((await look(p)).level !== l) return false; return true; };
  const press = async (p, sel) => { await F(p).locator(sel).click(); await p.waitForTimeout(300); };
  const startIt = async p => { await press(p, '#card button'); return stateIs(p, 'listening'); };
  const rows = p => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.filter(i => !i.separator).map(i => ({ id: i.id, label: i.label, value: i.value || '', disabled: !!i.disabled, checked: i.checked,
    sub: (i.sub || []).filter(x => !x.separator).map(x => ({ id: x.id, label: x.label, checked: x.checked, disabled: !!x.disabled })) })), IK);
  const pick = async (p, id, sub) => {
    await p.click(`.win[data-ikey="${IK}"] .win-label`); await p.waitForSelector('#menu.open');
    if (sub) { await p.click(`#menu [data-act="sub"][data-sub="${sub}"]`); await p.waitForSelector('#menu-sub.open'); await p.click(`#menu-sub [data-id="${id}"]`); }
    else await p.click(`#menu [data-id="${id}"]`);
    await p.waitForTimeout(350);
    for (let i = 0; i < 2 && await p.locator('#menu.open').count(); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  };
  const conf = p => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, IK);
  const words = (lang = 'en') => wordsOf('noise-meter', lang);
  const audit = p => frameNamed(p, IK).evaluate(() => Board21.__audit());
  // The look's words: whether each level has its word and the goal's name shows, and any of them outside the look, under
  // Pause, cut off, or on another.
  const placed = p => frameNamed(p, IK).evaluate(() => {
    const box = e => e.getBoundingClientRect(), shown = e => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    const on = (a, b) => a.right > b.left + .5 && a.left < b.right - .5 && a.bottom > b.top + .5 && a.top < b.bottom - .5;
    const svg = box(document.querySelector('#look > svg')), pz = document.getElementById('pause'), name = document.querySelector('#look .gname');
    const words = ['ok', 'warn', 'loud'].map(k => document.querySelector(`#look text.lv.${k}, #look .lv.${k} text`)), bad = [];
    for (const w of words.filter(Boolean).concat(shown(name) ? [name] : [])) {
      const b = box(w), s = w.textContent;
      if (b.left < svg.left - .5 || b.top < svg.top - .5 || b.right > svg.right + .5 || b.bottom > svg.bottom + .5) bad.push(`${s} outside the look`);
      if (shown(pz) && on(b, box(pz))) bad.push(`${s} under Pause`);
      if (w !== name && shown(name) && on(b, box(name))) bad.push(`${s} on ${name.textContent}`);
    }
    return { words: words.every(Boolean), name: shown(name), bad: bad.concat(Board21.__audit().cut.map(c => 'cut off: ' + JSON.stringify(c))) };
  });
  // The state card's title and hint, as a share of the board's width.
  const cardSizes = p => frameNamed(p, IK).evaluate(() => {
    const BW = Board21.context.window.board.width, fs = s => { const e = document.querySelector('#card ' + s); return e && e.getClientRects().length ? Math.round(parseFloat(getComputedStyle(e).fontSize) / BW * 1000) / 10 : 0; };
    return { title: fs('.c-t'), hint: fs('.c-h') };
  });

  return [
  ['Noise Meter: starts paused and asks nothing until Start, the three levels and their holds, each voice level, a dragged goal, its keys, and Set to room…', async (browser) => {
    const { ctx, p, errors, asked } = await board(browser);
    await open(p, { w: 480, h: 400 });
    const W = words();
    let L = await look(p);
    ok(L.state === 'paused' && L.card.includes(W.t('paused.title')) && L.card.includes(W.t('paused.hint')) && L.button === W.t('b21.start') && L.title === 'Paused' && !L.pause,
      `it opens paused: Paused, what it does, and Start, with Paused in the title bar (${JSON.stringify(L)})`);
    ok((await p.evaluate(() => window.__mic.asked.length)) === 0, 'it asks for the microphone only at Start');
    const R = await rows(p);
    ok(R.map(r => r.id).join() === 'start,goal,room,look,sound' && R.find(r => r.id === 'goal').value === 'Whisper' && R.find(r => r.id === 'look').value === 'Level' && R.find(r => r.id === 'sound').value === 'No sound' &&
      R.find(r => r.id === 'room').disabled && !R.find(r => r.id === 'start').disabled, `its menu: Start, Goal › Whisper, Set to room…, Look › Level, Sound › No sound, with Set to room… greyed while paused (${JSON.stringify(R.map(r => [r.label, r.value, r.disabled]))})`);
    ok(await startIt(p), 'Start: it listens');
    const c = await p.evaluate(() => window.__mic.asked[0]);
    ok(c && c.audio && c.audio.echoCancellation === false && c.audio.noiseSuppression === false && c.audio.autoGainControl === false && !c.video,
      `it asks for the room's sound as it is: no echo cancelling, noise suppression, or gain control (${JSON.stringify(c)})`);
    L = await look(p);
    ok(L.title === 'Listening' && L.pause && !L.card && (await rows(p))[0].id === 'pause', `listening: Listening in the title bar, Pause in the corner, and Pause first in its menu (${JSON.stringify(L)})`);

    // ---- The levels: a quiet room stays Just right; held loud, Too loud after its hold; a short burst changes nothing.
    await room(p, 2);
    ok(await levelIs(p, 'ok') && await stays(p, 'ok', 2500), 'a quiet room stays Just right');
    await room(p, 30);
    ok(await stays(p, 'ok', 1200), 'a loud room is still Just right a second later (the 3-second average and the hold)');
    ok(await levelIs(p, 'loud', 9000), 'held loud, it turns Too loud');
    L = await look(p);
    ok(L.title === 'Listening', `the title bar never names a level (${L.title})`);
    await room(p, 2);
    ok(await stays(p, 'loud', 1500), 'back to quiet, it stays Too loud for its hold');
    ok(await levelIs(p, 'ok', 12000), 'then back to Just right');
    await p.waitForTimeout(2500);
    await room(p, 30); await p.waitForTimeout(400); await room(p, 2);
    ok(await stays(p, 'ok', 6000), 'a short burst of noise changes nothing');
    // A 1.5-second shout in a quiet room keeps the 3-second average over Too loud's edge for under 2 s.
    await room(p, 0); await p.waitForTimeout(3500);
    const burst = await frameNamed(p, IK).evaluate(async () => {
      const seen = new Set(), t0 = performance.now(), until = async ms => { while (performance.now() - t0 < ms) { seen.add(document.body.dataset.level); await new Promise(r => setTimeout(r, 50)); } };
      top.__mic.db = -20; await until(1500);
      top.__mic.db = -60; await until(8000);
      return [...seen];
    });
    ok(!burst.includes('loud'), `a 1.5-second shout in a quiet room reads Getting loud at most (${burst.join(', ')})`);

    // ---- Each voice level, from the menu, with one loudness: 18 dB over the room's quiet.
    await room(p, 18); await p.waitForTimeout(3500);
    const want = { silent: 'loud', whisper: 'loud', partner: 'warn', group: 'ok' }, got = {};
    for (const k of ['group', 'silent', 'partner', 'whisper']) { await pick(p, 'goal:' + k, 'goal'); await eventually(async () => (await look(p)).level === want[k], 3000); got[k] = (await look(p)).level; }
    ok(Object.keys(want).every(k => got[k] === want[k]), `the same room under each voice level: Silent and Whisper Too loud, Partner voice Getting loud, Group voice Just right, at once (${JSON.stringify(got)})`);
    ok((await conf(p)).goal === 'whisper' && (await rows(p)).find(r => r.id === 'goal').value === 'Whisper', 'the goal is saved as its key, and the menu shows its name');

    // ---- The goal mark, dragged by its grip while the window is selected, and its keys.
    await room(p, 2); await levelIs(p, 'ok', 12000);
    await F(p).locator('#look').click({ position: { x: 20, y: 20 } }); await p.waitForTimeout(300);
    L = await look(p);
    ok(L.grip, 'selected, the goal mark shows its grip');
    const g = await F(p).locator('.gg').first().boundingBox();
    await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await p.mouse.down();
    await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2 - 40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
    let cf = await conf(p), R2 = await rows(p);
    ok(typeof cf.goal === 'number' && cf.goal > 12 && R2.find(r => r.id === 'goal').value === 'Custom' && R2.find(r => r.id === 'goal').sub.every(x => !x.checked),
      `dragged up, the goal is a number of dB above Whisper's, and the menu says Custom (${JSON.stringify(cf)})`);
    const flag = await F(p).locator('.gname').first().textContent();
    ok(flag === W.t('goal.custom'), `the goal mark's name reads Goal (${flag})`);
    await pick(p, 'goal:whisper', 'goal');
    const slider = F(p).locator('[role="slider"]').first();
    await slider.focus(); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(250);
    cf = await conf(p);
    ok(cf.goal === 13 && await slider.getAttribute('aria-valuenow') === '13', `ArrowUp moves the goal 1 dB (${JSON.stringify(cf)})`);
    await p.keyboard.press('PageUp'); await p.waitForTimeout(250);
    ok((await conf(p)).goal === 'partner', 'PageUp jumps to the next voice level');
    await p.keyboard.press('PageDown'); await p.keyboard.press('PageDown'); await p.waitForTimeout(250);
    ok((await conf(p)).goal === 'silent' && await slider.getAttribute('aria-valuetext') === 'Silent', 'PageDown jumps down the voice levels, and a screen reader hears the name');
    await pick(p, 'goal:whisper', 'goal');

    // ---- Set to room…: a quiet room sets the room's quiet; a loud one says so and changes nothing.
    await room(p, 8); await p.waitForTimeout(500);
    await pick(p, 'room');
    L = await look(p);
    ok(L.state === 'check' && L.card.includes(W.t('check.title')) && L.card.includes(W.t('check.hint')) && L.title === 'Quiet check', `Set to room… counts down: Quiet check, Stay quiet for 5 seconds (${JSON.stringify(L)})`);
    ok(await eventually(async () => (await look(p)).card.includes(W.t('check.done')), 9000), 'then All set');
    cf = await conf(p);
    ok(typeof cf.floor === 'number' && Math.abs(cf.floor - -52) < 1.5, `the room's quiet is the middle reading, saved with the window's settings (${cf.floor})`);
    ok(await stateIs(p, 'listening', 4000), 'and it carries on listening');
    await room(p, 40); await p.waitForTimeout(300);
    await pick(p, 'room');
    ok(await eventually(async () => { const x = await look(p); return x.card.includes(W.t('check.loud')) && x.button === W.t('again'); }, 9000), 'a loud room: Still too loud. Try again., with Try again');
    ok(Math.abs((await conf(p)).floor - cf.floor) < 0.01, 'and the room’s quiet is unchanged');
    await room(p, 8); await press(p, '#card button');
    ok(await eventually(async () => (await look(p)).card.includes(W.t('check.done')), 9000), 'Try again runs the quiet check again');
    ok(!errors.length && !asked.length, `no page errors, and nothing asked of another site (${errors.concat(asked).join(' | ')})`);
    await ctx.close();
  }],

  ['Noise Meter: each state and its button, Pause stops the microphone, a hidden tab, the track ending with and without a microphone left, a locked board, and the board starting again', async (browser) => {
    const { ctx, p, errors } = await board(browser);
    await open(p, { w: 480, h: 400 });
    const W = words();
    const card = async (fail, state, title, hint, button, bar) => {
      await micSet(p, { fail, wait: 0 });
      await press(p, '#card button');
      await stateIs(p, state);
      const L = await look(p);
      ok(L.state === state && L.card.includes(W.t(title)) && (!hint || L.card.includes(W.t(hint))) && L.button === (button ? W.t(button) : '') && L.title === bar && !L.pause,
        `${fail}: ${W.t(title)}, ${button ? 'with ' + W.t(button) : 'no button'}, and ${bar} in the title bar (${JSON.stringify(L)})`);
    };
    await micSet(p, { wait: 1500 });
    await press(p, '#card button');
    let L = await look(p);
    ok(L.state === 'asking' && L.card.includes(W.t('asking.title')) && L.card.includes(W.t('asking.hint')) && !L.button && L.title === 'Starting', `while the browser asks: Allow the microphone, no button (${JSON.stringify(L)})`);
    await stateIs(p, 'listening');
    await press(p, '#pause');
    ok((await look(p)).state === 'paused' && await live(p) === 0, 'Pause stops every track: the microphone is off');
    await card('NotAllowedError', 'denied', 'denied.title', 'denied.hint', 'again', 'Not allowed');
    await card('NotReadableError', 'busy', 'busy.title', 'busy.hint', 'again', 'Busy');
    await micSet(p, { fail: null });
    await press(p, '#card button');
    ok(await stateIs(p, 'listening'), 'Try again: it listens');

    // ---- Pure digital silence for 10 seconds: Can't hear anything.
    await micSet(p, { silent: true });
    ok(await stays(p, 'ok', 6000) && (await look(p)).state === 'listening', 'silence is not a problem at first');
    ok(await stateIs(p, 'silent', 8000), 'after 10 seconds of pure silence it says so');
    L = await look(p);
    ok(L.card.includes(W.t('silent.title')) && L.card.includes(W.t('silent.hint')) && L.button === W.t('again') && L.title === 'Not listening', `Can't hear anything, with Try again (${JSON.stringify(L)})`);
    await micSet(p, { silent: false });
    await press(p, '#card button');
    ok(await stateIs(p, 'listening'), 'Try again: listening again');

    // ---- A hidden tab stops the microphone; shown again, it listens again.
    await frameNamed(p, IK).evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(await eventually(async () => await live(p) === 0, 3000), 'a hidden tab stops every track');
    await frameNamed(p, IK).evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(await stateIs(p, 'listening') && await eventually(async () => await live(p) === 1, 3000), 'shown again, it listens again');

    // ---- The track ends. With a microphone still listed (a USB one unplugged, the built-in one there): Paused, with
    // Start. With none left: No microphone, no button.
    const endTrack = () => p.evaluate(() => { for (const t of window.__mic.tracks) if (t.readyState === 'live') { t.stop(); t.dispatchEvent(new Event('ended')); } });
    const plugged = async () => { await p.evaluate(() => navigator.mediaDevices.dispatchEvent(new Event('devicechange'))); await frameNamed(p, IK).evaluate(() => navigator.mediaDevices.dispatchEvent(new Event('devicechange'))); };
    await endTrack();
    ok(await stateIs(p, 'paused'), 'the track ends with a microphone still listed: Paused');
    L = await look(p);
    ok(L.button === W.t('b21.start') && !(await rows(p))[0].disabled && await live(p) === 0, `Paused, with Start in the window and its menu (${JSON.stringify(L)})`);
    ok(await startIt(p), 'Start: it listens again');
    await micSet(p, { devices: 0 });
    await endTrack();
    ok(await stateIs(p, 'nomic'), 'unplugged, with no microphone left: No microphone');
    L = await look(p);
    ok(L.card.includes(W.t('nomic.title')) && L.card.includes(W.t('nomic.hint')) && !L.button && L.title === 'No microphone' && (await rows(p))[0].disabled, `No microphone: Connect one to start, no button, and Start greyed (${JSON.stringify(L)})`);
    await micSet(p, { devices: 1 }); await plugged();
    ok(await stateIs(p, 'paused'), 'one connected again: Paused, ready to start');
    await micSet(p, { devices: 0 });
    await card('NotFoundError', 'nomic', 'nomic.title', 'nomic.hint', null, 'No microphone');
    await micSet(p, { devices: 1 }); await plugged();
    await stateIs(p, 'paused');

    // ---- A locked board: listening keeps listening, without Pause or the grip; paused, it says Unlock to start.
    await micSet(p, { fail: null });
    ok(await startIt(p), 'started again');
    await F(p).locator('#look').click({ position: { x: 20, y: 20 } }); await p.waitForTimeout(300);
    await lockBoard(p);
    await p.waitForTimeout(500);
    L = await look(p);
    const R = await rows(p);
    ok(L.state === 'listening' && !L.pause && !L.grip && await live(p) === 1, `locked, it keeps listening, with no Pause and no grip (${JSON.stringify(L)})`);
    ok(R.every(r => r.disabled), `every menu row is greyed (${JSON.stringify(R.map(r => [r.id, r.disabled]))})`);
    await unlockBoard(p);
    await press(p, '#pause');
    await lockBoard(p);
    await p.waitForTimeout(500);
    L = await look(p);
    ok(L.state === 'paused' && L.card.includes(W.t('paused.title')) && L.card.includes(W.t('locked.hint')) && !L.button, `paused and locked: Paused, Unlock to start., and no Start (${JSON.stringify(L)})`);
    // Filling the board, the card keeps clear of the padlocks in the top corners.
    await p.evaluate(ik => window.__board21.setMaximized(ik, true), IK); await p.waitForTimeout(700);
    const pads = await frameNamed(p, IK).evaluate(() => { const c = (Board21.context.window || {}).corners || {}, kids = [...document.querySelectorAll('#card > *')].filter(e => e.getClientRects().length); return { top: (c.top && c.top.height) || 0, at: Math.min(...kids.map(e => e.getBoundingClientRect().top)) }; });
    ok(pads.top > 0 && pads.at >= pads.top, `filling a locked board, its words start below the padlocks (${JSON.stringify(pads)})`);
    await p.evaluate(ik => window.__board21.setMaximized(ik, false), IK); await p.waitForTimeout(500);
    await unlockBoard(p);
    await micSet(p, { fail: 'NotReadableError' }); await press(p, '#card button'); await stateIs(p, 'busy');
    await lockBoard(p); await p.waitForTimeout(500);
    L = await look(p);
    ok(L.state === 'busy' && L.card.includes(W.t('busy.title')) && L.card.includes(W.t('busy.hint')) && !L.button, `a problem on a locked board keeps its words, without Try again (${JSON.stringify(L)})`);
    await unlockBoard(p);

    // ---- The board starts again while it listens, as an update does: it listens again, since the browser still allows
    // the microphone. Closed while listening and opened again: Paused.
    await micSet(p, { fail: null });
    await startIt(p);
    await ctx.addInitScript(() => { if (window.__mic) window.__mic.perm = 'granted'; });   // (the browser remembers)
    await p.reload(); await boardUp(p);
    await eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, IK), 10000);
    ok(await stateIs(p, 'listening') && await eventually(async () => await live(p) === 1, 3000), `the board starting again while it listens: it listens again (${(await look(p)).state})`);
    await p.evaluate(ik => window.__board21.closeWin(ik), IK); await p.waitForTimeout(400);
    await open(p);
    ok((await look(p)).state === 'paused' && await live(p) === 0, 'closed while it listens, and opened again: Paused');
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Noise Meter: Level, Face, and Dial at 160 × 120, the usual size, and a full 1920 × 1080 board, in English and Русский, light and dark, nothing cut off; the usual size on 1366 × 768 in all four languages, a tall window, and a strip, with every word in place; and less motion', async (browser) => {
    for (const [lang, theme] of [['en', 'light'], ['ru', 'dark']]) {
      const { ctx, p, errors } = await board(browser, { width: 1920, height: 1080, free: false });
      if (theme === 'dark') await setTheme(p, 'dark');
      await open(p);
      if (lang !== 'en') ok(await setLanguage(p, IK, lang), 'the window in Русский');
      const W = words(lang);
      for (const lk of ['level', 'face', 'dial']) {
        if (lk !== 'level') await pick(p, 'look:' + lk, 'look');
        for (const [name, r] of [['160 × 120', { w: 160, h: 160 }], ['the usual size', { w: 480, h: 400 }], ['the full board', null]]) {
          if (r) { await p.evaluate(ik => window.__board21.setMaximized(ik, false), IK); await size(p, r); }
          else { await p.evaluate(ik => window.__board21.setMaximized(ik, true), IK); await p.waitForTimeout(600); }
          // Paused, then listening.
          if ((await look(p)).state !== 'paused') { await pick(p, 'pause'); await stateIs(p, 'paused'); }
          let a = await audit(p), L = await look(p);
          ok(!a.cut.length && (lang === 'en' || !a.missed.length) && L.look === lk && (name === '160 × 120' ? L.form === 'chip' : L.form === 'main') && (name === '160 × 120' || L.card.includes(W.t('paused.title'))),
            `${lang}, ${theme}, ${lk}, ${name}, paused: nothing cut off, every word its own (${JSON.stringify({ L, a })})`);
          if (!r) { const c = await cardSizes(p); ok(c.title >= 1.6 && c.hint >= 1.6, `${lang}, ${theme}, ${lk}, ${name}: Paused and its hint grow with the window, to 1.6% of the board's width or more (${JSON.stringify(c)})`); }
          if (name === '160 × 120') await F(p).locator('#card').click(); else await press(p, '#card button');
          await stateIs(p, 'listening');
          await room(p, 30); await levelIs(p, 'loud', 9000);
          // (the word fades in, so it may still be at 0 the moment the level turns)
          let word = '';
          await eventually(async () => (word = await frameNamed(p, IK).evaluate(() => [...document.querySelectorAll('#look text.lv.loud, #look .lv.loud text')].filter(t => getComputedStyle(t).opacity !== '0' && t.getClientRects().length).map(t => t.textContent).join('|'))) !== '', name === '160 × 120' ? 300 : 2000);
          a = await audit(p); L = await look(p);
          ok(!a.cut.length && L.level === 'loud' && (name === '160 × 120' || word === W.t('level.loud')), `${lang}, ${theme}, ${lk}, ${name}, Too loud: nothing cut off, and the level's word shows where there is room (${JSON.stringify({ word, cut: a.cut })})`);
          await room(p, 2);
          await pick(p, 'pause');
          await stateIs(p, 'paused');
        }
      }
      await p.evaluate(ik => window.__board21.setMaximized(ik, false), IK);
      await pick(p, 'look:level', 'look');
      ok((await conf(p)).look === 'level', 'the look is saved as its key');
      ok(!errors.length, 'no page errors: ' + errors.join(' | '));
      await ctx.close();
    }
    // ---- Tyler's board, 1366 × 768: the usual window in each language, and a tall one and a strip in English. Each
    // level's word and the goal's name show, inside the look, clear of Pause and of each other.
    {
      const { ctx, p, errors } = await board(browser, { free: false });
      await open(p);
      for (const lang of ['en', 'es', 'ru', 'uk']) {
        if (lang !== 'en') ok(await setLanguage(p, IK, lang), `the window in ${lang}`);
        await startIt(p);
        for (const lk of ['level', 'face', 'dial']) {
          await pick(p, 'look:' + lk, 'look');
          const w = await placed(p);
          ok(w.words && w.name && !w.bad.length, `1366 × 768, ${lang}, ${lk}, the usual size: each level's word and the goal's name, clear of Pause and each other (${JSON.stringify(w)})`);
        }
      }
      ok(await setLanguage(p, IK, 'en'), 'the window in English again');
      await startIt(p);
      for (const [name, r] of [['a tall window', { w: 300, h: 760 }], ['a strip', { w: 960, h: 260 }]]) {
        await size(p, r);
        for (const lk of name === 'a strip' ? ['level', 'dial'] : ['level', 'face', 'dial']) {
          await pick(p, 'look:' + lk, 'look');
          const w = await placed(p), L = await look(p);
          ok(L.form === (name === 'a strip' ? 'strip' : 'main') && w.words && (name === 'a strip' || w.name) && !w.bad.length, `1366 × 768, ${lk}, ${name}: each level's word${name === 'a strip' ? '' : ' and the goal’s name'}, clear of Pause and each other (${JSON.stringify({ form: L.form, w })})`);
        }
      }
      ok(!errors.length, 'no page errors: ' + errors.join(' | '));
      await ctx.close();
    }
    // ---- Less motion: no easing, and the graphic moves 4 times a second at most.
    const { ctx, p } = await board(browser, { opts: { reducedMotion: 'reduce' } });
    await open(p, { w: 480, h: 400 });
    await startIt(p);
    const steps = await frameNamed(p, IK).evaluate(async () => {
      const fill = document.querySelector('#look .fill'), lv = document.querySelector('#look .lv'), seen = [];
      let last = fill.getAttribute('y');
      for (let t0 = performance.now(), i = 0; performance.now() - t0 < 3000; i++) {
        top.__mic.db = i % 2 ? -30 : -55;
        await new Promise(r => setTimeout(r, 40));
        const y = fill.getAttribute('y'); if (y !== last) { seen.push(performance.now()); last = y; }
      }
      const gaps = seen.slice(1).map((t, i) => t - seen[i]);
      return { n: seen.length, min: Math.min(...gaps), ease: getComputedStyle(lv).transitionDuration };
    });
    ok(steps.n >= 3 && steps.n <= 14 && steps.min >= 180 && /^0s/.test(steps.ease), `less motion: the level steps about 4 times a second, and colors swap at once (${JSON.stringify(steps)})`);
    await ctx.close();
  }],

  ['Noise Meter: the sound when too loud plays once, and not again within 30 seconds', async (browser) => {
    const { ctx, p, errors } = await board(browser);
    await open(p, { w: 480, h: 400 });
    ok((await rows(p)).find(r => r.id === 'sound').sub.map(x => x.id).join() === 'sound:chime,sound:gentle,sound:off', 'Sound: Chime, Gentle, and No sound, with no Play sound row');
    await startIt(p);
    await room(p, 30); await levelIs(p, 'loud', 9000);
    ok(await p.evaluate(() => window.__mic.tones) === 0, 'No sound at first: Too loud plays nothing');
    await room(p, 2); await levelIs(p, 'ok', 12000);
    const t0 = await p.evaluate(() => window.__mic.tones);
    await pick(p, 'sound:chime', 'sound');
    const t1 = await p.evaluate(() => window.__mic.tones);
    ok(t1 > t0 && (await conf(p)).sound === 'chime', `picking Chime plays it once (${t1 - t0} tones)`);
    await p.waitForTimeout(10500);
    await room(p, 30); await levelIs(p, 'loud', 9000); await p.waitForTimeout(500);
    const t2 = await p.evaluate(() => window.__mic.tones);
    ok(t2 - t1 === t1 - t0, `turning Too loud plays it once (${t2 - t1} tones)`);
    await room(p, 2); await levelIs(p, 'ok', 12000);
    await room(p, 30); await levelIs(p, 'loud', 9000); await p.waitForTimeout(500);
    ok(await p.evaluate(() => window.__mic.tones) === t2, 'Too loud again within 30 seconds: no sound');
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Noise Meter: in Developer mode only for now; there, its tile follows the microphone (none, one connected, an iPad), one window even from its pin, and Board Sync to a device with no microphone', async (browser) => {
    // ---- Not ready for teachers yet: no tile until Developer mode is on, even with a microphone.
    let { ctx, p } = await board(browser, { start: { devices: 1 } });
    const tile = async () => { await p.click('.picker-btn.left'); await p.waitForSelector('#panel.open'); await p.waitForTimeout(300); const n = await p.locator('#panel [data-widget="noise-meter"]').count(); await p.keyboard.press('Escape'); await p.waitForTimeout(250); return n; };
    const devMode = async () => { await openSettings(p, ['advanced']); await p.click('#settings [data-act="devmode"]'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(300); };
    ok(await tile() === 0, 'with Developer mode off, a device with a microphone has no Noise Meter tile');
    await devMode();
    ok(await tile() === 1, 'Developer mode on: the tile shows');
    // ---- No microphone: no tile. One connected: the tile.
    await micSet(p, { devices: 0 });
    ok(await tile() === 0, 'a device with no microphone has no Noise Meter tile');
    await micSet(p, { devices: 1 }); await p.evaluate(() => navigator.mediaDevices.dispatchEvent(new Event('devicechange'))); await p.waitForTimeout(300);
    ok(await tile() === 1, 'one connected: the tile shows');
    await micSet(p, { devices: 0 });
    ok(await tile() === 0, 'unplugged, the next time the picker opens it is gone');
    await micSet(p, { devices: 1 });
    ok(await tile() === 1, 'and back');
    await p.click('.picker-btn.left'); await p.waitForSelector('#panel.open');
    const t = p.locator('#panel [data-widget="noise-meter"]');
    ok((await t.locator('.widget-name').innerText()).trim() === 'Noise Meter' && await t.locator('.devtag').count() === 1 && (await t.getAttribute('title')) === 'Noise Meter\nShow how loud the room is.', `its tile, with the DEV tag, and tooltip (${await t.getAttribute('title')})`);
    await t.click(); await p.waitForTimeout(800);
    await p.evaluate(() => window.__board21.openWidget('noise-meter')); await p.waitForTimeout(600);
    const windows = () => p.evaluate(() => [...window.__board21.state.insts.values()].filter(i => i.widgetId === 'noise-meter' && i.open).length);
    ok(await windows() === 1, 'one window only: opening it again brings that one forward');
    ok(/(^|;\s*)microphone(;|$)/.test(await p.locator(`.win[data-ikey="${IK}"] iframe`).getAttribute('allow')), 'its window may use the microphone');
    // Pinned, its pin's tile brings that window forward too, however often it's tapped.
    await p.click(`.win[data-ikey="${IK}"] .win-label`); await p.waitForSelector('#menu.open');
    await p.click('#menu [data-act="pin"]'); await p.waitForSelector('#modal.open input');
    await p.click('#modal.open .btn.primary'); await p.waitForTimeout(600);
    for (let i = 0; i < 2; i++) { await p.click('.picker-btn.left'); await p.waitForSelector('#panel.open'); await p.locator('#panel [data-pin]').first().click(); await p.waitForTimeout(800); }
    ok(await windows() === 1, `its pin's tile, tapped twice, brings that one window forward (${await windows()} open)`);
    await ctx.close();

    // ---- An iPad: always the tile, with nothing listed until it is allowed.
    const ipad = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
    await ipad.addInitScript('window.__micStart = { devices: 0 };');
    await ipad.addInitScript(MIC);
    await ipad.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }); });
    p = await ipad.newPage(); await p.goto(BASE); await boardUp(p);
    await devMode();
    ok(await tile() === 1, 'an iPad always shows the tile');
    await ipad.close();

    // ---- Board Sync: a Noise Meter set on the laptop arrives on a smartboard with no microphone.
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    await A.c.addInitScript(MIC);
    await A.p.evaluate(() => { window.__mic = { db: -58, fail: null, devices: 1, perm: 'prompt', silent: false, wait: 0, asked: [], tracks: [], recorders: 0, tones: 0 }; });
    await A.p.evaluate(() => window.__board21.openWidget('noise-meter')); await A.p.waitForTimeout(1500);
    p = A.p;
    await pick(A.p, 'look:face', 'look'); await pick(A.p, 'goal:partner', 'goal');
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const bk = await B.p.evaluate(() => { for (const [k, i] of window.__board21.state.insts) if (i.widgetId === 'noise-meter' && i.open) return k; return null; });
    ok(!!bk, 'the Noise Meter arrives on the smartboard');
    await B.p.waitForTimeout(1500);
    const bf = bk && frameNamed(B.p, bk);
    const seen = bf && await bf.evaluate(() => ({ state: document.body.dataset.state, look: document.body.dataset.look }));
    const bc = Object.values(await shownBoard(B.p)).flatMap(pg => Object.values(pg.wins)).filter(w => w.widgetId === 'noise-meter').map(w => w.conf)[0];
    ok(!!seen && seen.state === 'nomic' && seen.look === 'face' && bc && bc.look === 'face' && bc.goal === 'partner', `there, with no microphone: No microphone, and its settings kept (${JSON.stringify({ seen, bc })})`);
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],

  ['Noise Meter: records nothing, sends nothing, and keeps no level in storage, Board Sync, an export, or Board history', async (browser) => {
    const { ctx, p, errors, asked } = await board(browser);
    await open(p, { w: 480, h: 400 });
    await startIt(p);
    await room(p, 30); await levelIs(p, 'loud', 9000);
    await p.waitForTimeout(1500);
    ok(await p.evaluate(() => window.__mic.recorders) === 0, 'no MediaRecorder is ever made');
    ok(!asked.length, `no request leaves 21Board's address (${asked.join(' ')})`);
    const mineRecs = (await p.evaluate(() => window.__board21.store.getAll())).filter(r => r.key.includes('noise-meter')).map(r => [r.key, r.value]);
    const data = mineRecs.filter(([k]) => k.startsWith('data:')), cf = mineRecs.filter(([k]) => k.startsWith('conf:')).map(([, v]) => v);
    ok(!data.some(([, v]) => v != null) && cf.every(c => Object.keys(c || {}).every(k => ['look', 'goal', 'floor', 'sound'].includes(k))), `stored: settings only, no content and no level (${JSON.stringify(mineRecs)})`);
    const exp = await p.evaluate(() => window.__board21.buildExport('full')), inst = exp.instances.find(i => i.widgetId === 'noise-meter');
    ok(!!inst && inst.data == null && Object.keys(inst.config || {}).every(k => ['look', 'goal', 'floor', 'sound'].includes(k)) && !/Too loud|Just right|Getting loud/.test(JSON.stringify(exp)), `an export: settings only (${JSON.stringify(inst && { data: inst.data, config: inst.config })})`);
    await p.evaluate(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const id = await p.evaluate(() => window.__board21.history.save('Loud room'));
    const line = await p.evaluate(async id => { const h = window.__board21.history; await h.reload(); const m = h.metas.find(m => m.id === id); return m && (m.wins['noise-meter:1'] || [])[5]; }, id);
    ok(line === 'Level, Whisper goal', `Board history's line names its look and goal, never a level (${line})`);
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }]
  ];
};
