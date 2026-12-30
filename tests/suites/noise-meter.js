// The Noise Meter, with a stand-in microphone.
'use strict';
module.exports = T => {
  const { ok, fs, path, ROOT, BASE, boardUp, freeBoard, eventually, frameNamed, setLanguage, setTheme, lockBoard, unlockBoard, syncDev, linkFolder, deliver, exchange, shownBoard, wordsOf, openSettings } = T;
  const IK = 'noise-meter:1';

  // The stand-in microphone, in every frame: getUserMedia gives a Web Audio tone as loud as top.__mic.db (dBFS), at
  // top.__mic.hz, or fails with top.__mic.fail; enumerateDevices lists top.__mic.devices microphones; silent: pure
  // digital silence. The tone is a voice: its level moves up to 3 dB either way, four times a second. steady: it holds
  // still, as a fan does. name: which microphone it is. It notes what was asked, each track handed out, each
  // MediaRecorder made, each tone another AudioContext starts (the sound when too loud), and in each window the filters
  // it makes. noFilter: Web Audio makes none. permissions.query answers top.__mic.perm.
  const MIC = () => {
    let top = window;
    try { top = window.top; void top.location.href; } catch (e) { top = window; }
    if (window === top) window.__mic = Object.assign({ db: -58, hz: 1000, steady: false, noFilter: false, name: 'Built-in', fail: null, devices: 1, perm: 'prompt', silent: false, wait: 0, asked: [], tracks: [], recorders: 0, tones: 0 }, window.__micStart || {});
    const M = () => { try { return top.__mic || null; } catch (e) { return null; } };
    const mine = new WeakSet();
    if (window.OscillatorNode) {
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...a) { const m = M(); if (m && !mine.has(this.context)) m.tones++; return start.apply(this, a); };
    }
    if (window.BaseAudioContext) {
      const make = BaseAudioContext.prototype.createBiquadFilter;
      window.__filters = [];
      BaseAudioContext.prototype.createBiquadFilter = function () { if (M() && M().noFilter) throw new DOMException('Stand-in Web Audio', 'NotSupportedError'); const f = make.call(this); window.__filters.push(f); return f; };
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
      o.connect(g); g.connect(d); o.start();
      const VOICE = [0, 3, -2, 1, -3, 2, -1];
      const set = () => { const x = M(); if (x) o.frequency.value = x.hz || 1000; g.gain.value = !x || x.silent ? 0 : Math.SQRT2 * Math.pow(10, (x.db + (x.steady ? 0 : VOICE[Math.floor(performance.now() / 250) % 7])) / 20); };
      set();
      const iv = setInterval(set, 20), tr = d.stream.getAudioTracks()[0], stop = tr.stop.bind(tr);
      Object.defineProperty(tr, 'label', { value: m.name });
      tr.stop = () => { stop(); clearInterval(iv); ac.close().catch(() => {}); };
      m.tracks.push(tr);
      return d.stream;
    };
  };
  const micSet = (p, v) => p.evaluate(v => Object.assign(window.__mic, v), v);
  const live = p => p.evaluate(() => window.__mic.tracks.filter(t => t.readyState === 'live').length);
  // The room's loudness in dB above the quiet a check sets first (QUIET, −60 dBFS).
  const QUIET = { quiet: -60 };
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
  // (config: the window's settings, such as QUIET, as if saved earlier)
  const open = async (p, rect, config) => {
    await p.evaluate(c => window.__board21.openWidget('noise-meter', c ? { config: c } : {}), config);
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
  // Start in a steady room at db, and stay the 2 seconds it takes to learn the room's quiet.
  const learned = async (p, db) => { await micSet(p, { db, steady: true }); return await startIt(p) && stays(p, 'ok', 2600); };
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
    await open(p, { w: 480, h: 400 }, QUIET);
    const W = words();
    let L = await look(p);
    ok(L.state === 'paused' && L.card.includes(W.t('paused.title')) && L.card.includes(W.t('paused.hint')) && L.button === W.t('b21.start') && L.title === 'Paused' && !L.pause,
      `it opens paused: Paused, what it does, and Start, with Paused in the title bar (${JSON.stringify(L)})`);
    ok((await p.evaluate(() => window.__mic.asked.length)) === 0, 'it asks for the microphone only at Start');
    const R = await rows(p);
    ok(R.map(r => r.id).join() === 'start,goal,room,look,sound,numbers' && R.find(r => r.id === 'goal').value === 'Whisper' && R.find(r => r.id === 'look').value === 'Level' && R.find(r => r.id === 'sound').value === 'No sound' &&
      R.find(r => r.id === 'room').disabled && !R.find(r => r.id === 'start').disabled, `its menu: Start, Goal › Whisper, Set to room…, Look › Level, Sound › No sound, and Show numbers, with Set to room… greyed while paused (${JSON.stringify(R.map(r => [r.label, r.value, r.disabled]))})`);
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
    // (a browser that can't say where the look is drawn, such as one with it hidden)
    await F(p).locator('.gg').first().evaluate(() => { const P = SVGSVGElement.prototype; window.__ctm = P.getScreenCTM; P.getScreenCTM = () => null; });
    const g2 = await F(p).locator('.gg').first().boundingBox();
    await p.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2); await p.mouse.down(); await p.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2 - 40, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
    ok((await conf(p)).goal === cf.goal && !errors.length, `with no place for the look on the screen, a drag does nothing (${JSON.stringify(await conf(p))}, ${errors.join(' | ')})`);
    await frameNamed(p, IK).evaluate(() => { SVGSVGElement.prototype.getScreenCTM = window.__ctm; });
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
    ok(typeof cf.quiet === 'number' && Math.abs(cf.quiet - -52) < 1.5, `the room's quiet is the middle reading, saved with the window's settings (${cf.quiet})`);
    ok(await stateIs(p, 'listening', 4000), 'and it carries on listening');
    await room(p, 40); await p.waitForTimeout(300);
    await pick(p, 'room');
    ok(await eventually(async () => { const x = await look(p); return x.card.includes(W.t('check.loud')) && x.button === W.t('again'); }, 9000), 'a loud room: Still too loud. Try again., with Try again');
    ok(Math.abs((await conf(p)).quiet - cf.quiet) < 0.01, 'and the room’s quiet is unchanged');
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

    // ---- A hidden tab stops the microphone; shown again, it listens again. On the same microphone, it still knows the
    // room's quiet. On another, it learns it again.
    const tab = hidden => frameNamed(p, IK).evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    await stays(p, 'ok', 2600);   // (it learns the quiet)
    await micSet(p, { db: -28 }); await levelIs(p, 'loud', 9000);
    await tab(true);
    ok(await eventually(async () => await live(p) === 0, 3000), 'a hidden tab stops every track');
    await tab(false);
    ok(await stateIs(p, 'listening') && await eventually(async () => await live(p) === 1, 3000), 'shown again, it listens again');
    ok(await levelIs(p, 'loud', 9000), 'the class still talks: still Too loud');
    await tab(true); await micSet(p, { name: 'USB' }); await tab(false); await stateIs(p, 'listening');
    ok(await stays(p, 'ok', 6000), 'back with another microphone: it learns the room again');
    await micSet(p, { db: -58 });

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
      await open(p, null, QUIET);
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
    await open(p, { w: 480, h: 400 }, QUIET);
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
    await open(p, { w: 480, h: 400 }, QUIET);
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

  ['Noise Meter: the room’s quiet, learned from made-up rooms: down at once, up after 15 steady seconds, never up for voices, nothing from silence, and no sound from it moving', async () => {
    const page = fs.readFileSync(path.join(ROOT, 'widgets/noise-meter/index.html'), 'utf8');
    const region = name => { const a = page.indexOf('// #region ' + name), b = page.indexOf('// #endregion ' + name, a); return a >= 0 && b > a ? page.slice(a, b) : ''; };
    const learning = region('The room\'s quiet'), level = region('The level');
    ok(!!learning && !!level, 'the page has its two regions, the room’s quiet and the level');
    if (!learning || !level) return;
    const { roomQuiet, talking } = require('vm').compileFunction(learning + '\nreturn { roomQuiet, talking };', [], { filename: 'noise-meter#quiet' })();
    // Sounds as the meter hears them: noise in a voice's or a projector's octaves, 16,000 samples a second, and a reading
    // in dBFS every 50 ms. Voices come in syllables, four or five a second, with pauses. Always the same ones.
    const SR = 16000, SEC = 20, N = SR * SEC, dB = p => 10 * Math.log10(p);
    let seed = 21;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
    const band = (x, f) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), al = Math.sin(w) / 2, y = new Float64Array(N); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < N; i++) { const v = (al * (x[i] - x2) + 2 * c * y1 - (1 - al) * y2) / (1 + al); x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
    const sound = octaves => { const out = new Float64Array(N); for (const [f, g] of octaves) { const y = band(Float64Array.from({ length: N }, gauss), f), k = 10 ** (g / 20) / Math.sqrt(y.reduce((s, v) => s + v * v, 0) / N); for (let i = 0; i < N; i++) out[i] += y[i] * k; } return out; };
    const talk = busy => { const e = new Float64Array(N); let t = 0; while (t < N) { const end = t + SR * (.8 + 1.6 * rnd()); while (t < end && t < N) { const len = SR * (.12 + .14 * rnd()), amp = 10 ** (-8 * rnd() / 20); for (let k = 0; k < len && t + k < N; k++) e[t + k | 0] = amp * Math.sin(Math.PI * k / len) ** .7; t += len + SR * .03 * rnd(); } t += SR * (.2 + rnd() * 2.4) * (1 - busy) / busy * .8; } return e; };
    const VOICE = [[250, -4], [500, 0], [1000, -5], [2000, -10]], FAN = [[250, -4], [500, 0], [1000, -3], [2000, -8]];
    const crowd = (n, busy) => { const out = new Float64Array(N); for (let i = 0; i < n; i++) { const x = sound(VOICE), e = talk(busy), g = 10 ** (-6 * rnd() / 20); for (let j = 0; j < N; j++) out[j] += x[j] * e[j] * g; } return out; };
    // Its readings, moved to average db: [ms, dBFS]
    const reads = (x, db, from = 0) => { const p = []; for (let i = 0; i + 683 <= N; i += SR / 20) { let s = 0; for (let k = 0; k < 683; k++) s += x[i + k] ** 2; p.push(s / 683); } const m = p.reduce((s, v) => s + v, 0) / p.length; return p.map((v, i) => [from + i * 50, db + dB(v / m + 1e-9)]); };
    const flat = (ms, db, from = 0) => Array.from({ length: ms / 50 }, (_, i) => [from + i * 50, db]);
    const hear = (q, list) => { for (const [t, db] of list) q.add(t, db); return q.quiet; };
    const near = (v, want, by = .7) => typeof v === 'number' && Math.abs(v - want) <= by;

    // ---- Start
    let q = roomQuiet(null);
    ok(hear(q, flat(1500, -48)) == null && near(hear(q, flat(1000, -48, 1500)), -48, .1), `with none saved, the first 2 seconds' average (${q.quiet})`);
    q = roomQuiet(null);
    ok(near(hear(q, [...Array(25)].flatMap((_, i) => [[i * 100, -50], [i * 100 + 50, -40]])), -42.6, .2), `averaged as power, not as dB (${q.quiet})`);
    // ---- Down
    q = roomQuiet(-40);
    ok(hear(q, flat(3000, -40.8)) === -40, 'less than 1 dB under: no change');
    ok(near(hear(q, flat(2100, -55, 3000)), -55, .1), `2 seconds under it: that's the room's quiet, at once (${q.quiet})`);
    // ---- Up
    const fan = reads(sound(FAN), -48);
    q = roomQuiet(-60);
    ok(hear(q, fan.filter(r => r[0] < 14500)) === -60 && near(hear(q, fan.filter(r => r[0] >= 14500)), -48), `a fan 12 dB up: no change for 15 seconds, then its average (${q.quiet})`);
    // A voice over the fan never lifts it, from its first second on.
    const shout = fan.map(([t, db]) => [t + SEC * 1000, dB(10 ** (db / 10) + (t >= 1000 ? 10 ** -2.5 : 0))]);
    ok(near(hear(q, shout.filter(r => r[0] < 34000)), -48), `someone talks over it: still the fan's average (${q.quiet})`);
    // Set to room…: a share of the 5-second checks, one from each second, that move as voices do.
    const moves = list => { let n = 0; for (let t = 0; t < 15000; t += 1000) n += talking(list.filter(r => r[0] >= t && r[0] < t + 5000)); return n / 15; };
    for (const [name, x] of [['two students', crowd(2, .7)], ['a class in pairs', crowd(12, .6)], ['25 students at once', crowd(25, .85)]]) {
      const list = reads(x, -35);
      q = roomQuiet(-60);
      ok(hear(q, list) === -60 && moves(list) > .7, `${name} talking for 20 seconds: no change, and Set to room… hears talking (${q.quiet}, ${Math.round(moves(list) * 100)}% of the time)`);
    }
    ok(moves(fan) === 0, 'and never in a fan');
    // Between two louder stretches, 13.6 steady seconds look like 15 for half a second, as a crowd sometimes does.
    q = roomQuiet(-60);
    const louder = (ms, from) => flat(ms, -40, from).map(([t, db]) => [t, db + 5 + 3 * Math.sin(t / 150)]);
    ok(hear(q, [...louder(5000, 0), ...flat(13600, -40, 5000), ...louder(6000, 18600)]) === -60, `steady for a moment: no change (${q.quiet})`);
    // ---- Silence: digital, or the hiss a microphone's own switch can leave.
    for (const db of [-120, -100]) {
      q = roomQuiet(-50);
      ok(hear(q, flat(20000, db)) === -50 && hear(roomQuiet(null), flat(5000, db)) == null, `silence at ${db} dBFS: no change, and never the first quiet (${q.quiet})`);
    }
    q = roomQuiet(-60);
    ok(hear(q, [...fan.filter(r => r[0] < 10000), ...flat(3000, -120, 10000), ...fan.filter(r => r[0] < 10000).map(([t, db]) => [t + 13000, db])]) === -60, `silence starts the 15 seconds over (${q.quiet})`);

    // ---- The level, with the sound on and a Silent goal. A class talks from Start on, hushes, says one more thing, and
    // hushes. The room's quiet falls during the last talking, which is too short to count, so nothing plays.
    const meter = require('vm').compileFunction(`${learning}\n${level}
      const Date = { now: () => at }, conf = { sound: 'chime' }, LV = ['ok', 'warn', 'loud'], goalDb = () => 6, warnEdge = () => 3;
      const above = db => (Q.quiet == null ? 0 : Math.max(0, Math.min(30, db - Q.quiet))), setLevel = k => { D.lvl = k; }, Board21 = { live: { sound: () => { played++; } } };
      const D = { hist: [], avg: 0, lvl: 'ok', over: [0, 0], below: [0, 0], last: -1e9, lastT: 0, under: 0, armed: true, played: -1e9 };
      let Q = roomQuiet(null), at = 0, played = 0;
      return list => { for (const [t, db] of list) { at = t; decide(db, t); } return { played, quiet: Q.quiet, level: D.lvl }; };`, [], { filename: 'noise-meter#level' })();
    let r = meter([...flat(5000, -30), ...flat(2100, -53, 5000), ...flat(2000, -33, 7100), ...flat(4000, -53, 9100)]);
    ok(r.played === 0 && near(r.quiet, -53, .1), `the room's quiet falls: no sound (${JSON.stringify(r)})`);
    r = meter(flat(6000, -33, 13100));
    ok(r.played === 1 && r.level === 'loud', `then the class talks on: Too loud, with the sound (${JSON.stringify(r)})`);
  }],

  ['Noise Meter: hears voices more than fans and learns the room’s quiet (a sensitive and a weak microphone, a fan that comes on, a hum), its filters, and Show numbers', async (browser) => {
    const { ctx, p, errors } = await board(browser);
    await open(p, { w: 480, h: 400 }, { goal: 'partner' });
    // ---- With no Set to room…, a quiet room reads Just right on any microphone, and one 30 dB louder Too loud.
    for (const [mic, db, noFilter] of [['a sensitive microphone', -35, false], ['a weak one, in a browser with no filters', -75, true]]) {
      await micSet(p, { noFilter });
      ok(await learned(p, db) && await stays(p, 'ok', 2500), `${mic}: a quiet room reads Just right`);
      await micSet(p, { db: db + 30, steady: false });
      ok(await levelIs(p, 'loud', 9000), `${mic}: 30 dB louder reads Too loud`);
      await press(p, '#pause');
    }
    await micSet(p, { noFilter: false });

    // ---- The filters, against the numbers sim.js measured.
    const WANT = { 60: -39.9, 250: -7.7, 1000: -0.2, 4000: 0.9 };
    const got = await frameNamed(p, IK).evaluate(hz => {
      const all = (window.__filters || []).slice(0, 3), sum = hz.map(() => 0);   // (one Start's)
      for (const f of all) { const m = new Float32Array(hz.length); f.getFrequencyResponse(Float32Array.from(hz), m, new Float32Array(hz.length)); m.forEach((v, i) => { sum[i] += 20 * Math.log10(v); }); }
      return Object.fromEntries(hz.map((h, i) => [h, Math.round(sum[i] * 10) / 10]));
    }, Object.keys(WANT).map(Number));
    ok(Object.keys(WANT).every(h => Math.abs(got[h] - WANT[h]) <= .5), `low hums lose most, voices nothing (${JSON.stringify(got)})`);

    // ---- Show numbers: the title bar, twice a second at most, only while it listens.
    await pick(p, 'goal:whisper', 'goal');
    await learned(p, -60);
    const title = async () => (await look(p)).title;
    ok(await title() === 'Listening' && (await rows(p)).pop().checked === false, 'Show numbers is off at first');
    await pick(p, 'numbers');
    ok((await rows(p)).pop().checked === true && await eventually(async () => await title() === '0 dB over quiet (−60)'), `on, the title bar has the numbers (${await title()})`);
    const t0 = Date.now();
    await micSet(p, { db: -48 });   // a fan comes on, 12 dB up
    ok(await eventually(async () => await title() === '12 dB over quiet (−60)', 6000), `a fan comes on, 12 dB up (${await title()})`);
    ok(await levelIs(p, 'warn', 5000), 'it reads Getting loud at first');
    ok(await levelIs(p, 'ok', 20000 - (Date.now() - t0)) && await title() === '0 dB over quiet (−48)', `then back to Just right within 20 seconds (${Math.round((Date.now() - t0) / 1000)} s, ${await title()})`);
    await micSet(p, { db: -28, steady: false });
    const seen = await p.evaluate(async ik => { const s = document.querySelector(`.win[data-ikey="${ik}"] .win-label .sub`), at = []; const o = new MutationObserver(() => at.push(performance.now())); o.observe(s, { childList: true, characterData: true, subtree: true }); await new Promise(r => setTimeout(r, 3000)); o.disconnect(); return at.length; }, IK);   // (counted over 3 s)
    ok(seen > 0 && seen <= 7, `the numbers change twice a second at most (${seen} times in 3 seconds)`);
    ok(await levelIs(p, 'loud', 9000), 'voices over the fan still count: Too loud');
    await micSet(p, { db: -30, hz: 60, steady: true });
    ok(await levelIs(p, 'ok', 12000) && await eventually(async () => await title() === '0 dB over quiet (−70)', 5000), `the voices stop, and a mains hum as loud as they were counts for almost nothing (${await title()})`);
    await press(p, '#pause');
    ok(await title() === 'Paused', `paused, the title bar is as it was (${await title()})`);
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Noise Meter: Set to room… while a class talks, with a fan that just came on, and on a sensitive, a turned-down, and a muted microphone, and a quiet saved by an older 21Board', async (browser) => {
    const { ctx, p, errors } = await board(browser);
    const W = words();
    // An older 21Board saved the room's quiet without the filters, as floor: not read, and gone with the next change. A
    // quiet out of range isn't read either. So a class that talks from Start on is the only quiet it knows.
    await open(p, { w: 480, h: 400 }, { look: 'level', goal: 'whisper', floor: -30, quiet: -200, sound: 'chime' });
    const check = async () => { await pick(p, 'room'); return stateIs(p, 'check', 2000); };
    const says = (k, ms = 9000) => eventually(async () => (await look(p)).card.includes(W.t(k)), ms);
    const saved = async () => JSON.stringify(await conf(p));
    await micSet(p, { db: -35 });
    ok(await startIt(p) && await stays(p, 'ok', 4000), 'a class talks from Start on: Just right');
    await check();
    ok(await says('check.loud') && (await conf(p)).quiet === -200, `Set to room… while they talk: Still too loud, and nothing is saved (${await saved()})`);
    await pick(p, 'pause');

    // ---- A quiet it has heard. Then anything over the goal is too loud, however steady, until it's part of the room.
    await learned(p, -60);
    await micSet(p, { db: -35, steady: false });
    ok(await levelIs(p, 'loud', 9000) && await eventually(async () => await p.evaluate(() => window.__mic.tones) > 0, 2000), 'they hush, then talk: Too loud, with the sound');
    await pick(p, 'sound:off', 'sound');
    ok(!('floor' in await conf(p)) && !('quiet' in await conf(p)), `the old quiets are gone (${await saved()})`);
    await micSet(p, { db: -38, steady: true }); await check();
    ok(await says('check.loud') && !('quiet' in await conf(p)), `a fan just came on, over the goal: Still too loud (${await saved()})`);
    ok(await eventually(async () => { const c = (await look(p)).card; if (c.includes(W.t('check.loud'))) await press(p, '#card button'); return c.includes(W.t('check.done')); }, 25000) && Math.abs((await conf(p)).quiet - -38) < 1, `Try again, once it has run 15 seconds: All set (${await saved()})`);
    await stateIs(p, 'listening', 4000); await press(p, '#pause');

    // ---- That quiet, on a more sensitive microphone, 18 dB up in a room as quiet: it sets on Whisper too.
    await micSet(p, { db: -20 }); await startIt(p); await check();
    ok(await says('check.done') && Math.abs((await conf(p)).quiet - -20) < 1, `a sensitive microphone: All set (${await saved()})`);
    await stateIs(p, 'listening', 4000);
    for (const [name, mute] of [['turned-down', () => micSet(p, { db: -100 })], ['muted', async () => { await micSet(p, { db: -20 }); await p.evaluate(() => window.__mic.tracks.forEach(t => t.dispatchEvent(new Event('mute')))); }]]) {
      if ((await look(p)).state !== 'listening') { await micSet(p, { db: -20 }); await press(p, '#card button'); await stateIs(p, 'listening'); }
      await mute(); await check();
      ok(await stateIs(p, 'silent', 9000) && (await look(p)).card.includes(W.t('silent.title')) && Math.abs((await conf(p)).quiet - -20) < 1, `a ${name} microphone: Can't hear anything, and nothing is saved (${await saved()})`);
    }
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
    await learned(p, -50);
    await pick(p, 'goal:whisper', 'goal');   // (its settings save after it learned)
    await micSet(p, { db: -20, steady: false });
    ok(await levelIs(p, 'loud', 9000), 'it learns the room’s quiet, then hears a loud room');
    ok(await p.evaluate(() => window.__mic.recorders) === 0, 'no MediaRecorder is ever made');
    ok(!asked.length, `no request leaves 21Board's address (${asked.join(' ')})`);
    const mineRecs = (await p.evaluate(() => window.__board21.store.getAll())).filter(r => r.key.includes('noise-meter')).map(r => [r.key, r.value]);
    const data = mineRecs.filter(([k]) => k.startsWith('data:')), cf = mineRecs.filter(([k]) => k.startsWith('conf:')).map(([, v]) => v);
    ok(!data.some(([, v]) => v != null) && cf.every(c => Object.keys(c || {}).every(k => ['look', 'goal', 'sound'].includes(k))), `stored: settings only, no content, no level, and no quiet it learned (${JSON.stringify(mineRecs)})`);
    const exp = await p.evaluate(() => window.__board21.buildExport('full')), inst = exp.instances.find(i => i.widgetId === 'noise-meter');
    ok(!!inst && inst.data == null && Object.keys(inst.config || {}).every(k => ['look', 'goal', 'sound'].includes(k)) && !/Too loud|Just right|Getting loud/.test(JSON.stringify(exp)), `an export: settings only (${JSON.stringify(inst && { data: inst.data, config: inst.config })})`);
    await p.evaluate(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const id = await p.evaluate(() => window.__board21.history.save('Loud room'));
    const line = await p.evaluate(async id => { const h = window.__board21.history; await h.reload(); const m = h.metas.find(m => m.id === id); return m && (m.wins['noise-meter:1'] || [])[5]; }, id);
    ok(line === 'Level, Whisper goal', `Board history's line names its look and goal, never a level (${line})`);
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }]
  ];
};
