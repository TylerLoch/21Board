// The Screen Shade (board.js section 12b, Shade): pulling and letting go, the pull tabs, what it covers and shows, Lock,
// Settings, and where it's kept. Its hands are real touches, each with its own time (CDP's timestamp, which each
// pointer event's timeStamp follows), so no release is judged by the wall clock.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, BASE, ok, boardUp, openSettings, settingsStill, setTheme, lockBoard, unlockBoard, setCornerClock, addWin, addNote, typeNote, noteOf,
    ikOf, syncDev, linkFolder, deliver, exchange, ownJSON, stubVideos, ytShow, hear, heard, deploy, marked, updateCheck, UPDATE_WAITS, RING_SPY,
    frameNamed, drawPic, mixOf, VID, eventually
  } = T;

  // ---- The shade, as the board's test hook tells it (window.__board21.shade), or null on a board without one.
  const state = p => p.evaluate(() => { const h = window.__board21 && window.__board21.shade; return h ? h.state() : null; }).catch(() => null);
  const last = p => p.evaluate(() => { const h = window.__board21 && window.__board21.shade; return h ? h.last() : null; }).catch(() => null);
  // Waits until it rests (want: 'up', 'down', or either), and says where. A slide takes 0.32 s.
  const rests = async (p, want = null, ms = 3000) => {
    await p.waitForFunction(w => { const h = window.__board21 && window.__board21.shade, s = h && h.state(); return !!s && !!s.resting && !s.sliding && (!w || s.resting === w); }, want, { timeout: ms }).catch(() => {});
    const s = await state(p);
    return s && s.resting;
  };
  // An element's box on the screen. A pull tab's face that isn't there is a point in the corner, so a hand still has
  // somewhere to go on a board without one.
  const NONE = { x: 0, y: 0, w: 0, h: 0, r: 0, b: 0, cx: 1, cy: 1, none: true };
  const rect = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null; }, sel);
  const face = async (p, side) => (await rect(p, `.shade-tab.${side} .face`)) || NONE;
  // The pull tabs that show, by side: 'left,right', 'left', 'right', or ''.
  const shown = p => p.evaluate(() => Array.from(document.querySelectorAll('.shade-tab')).filter(b => b.checkVisibility({ visibilityProperty: true })).map(b => (b.classList.contains('left') ? 'left' : 'right')).join());
  const pressed = p => p.evaluate(() => Array.from(document.querySelectorAll('.shade-tab'), b => b.getAttribute('aria-pressed')).join());
  const tap = (p, sel) => p.click(sel, { timeout: 3000 }).then(() => true, () => false);
  const settings = (p, keys = ['shade', 'shadeColor', 'shadeRelease']) => p.evaluate(k => k.map(x => String(window.__board21.state.settings[x])).join(), keys);
  const KEY = '21board-shade';
  const kept = p => p.evaluate(k => sessionStorage.getItem(k), KEY);

  // A choice in Settings, tapped as a teacher does (from that side's ▦), and Settings closed again. False if it isn't
  // there. val: a choice's value; none for a switch.
  const choose = async (p, act, val, groups = [], side = 'left') => {
    if (((await state(p)) || {}).resting === 'down') await setShade(p, 'up');   // (▦ won't open under it)
    await openSettings(p, groups, side);
    const done = await tap(p, `#settings [data-act="${act}"]${val ? `[data-val="${val}"]` : ''}`);
    await p.waitForTimeout(250); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    return done;
  };
  const letGo = (p, v) => choose(p, 'shade-release', v, ['advanced']);
  // Developer mode, where the shade shows until January, turned on or off as a teacher does, in Settings › Advanced.
  const devMode = async (p, on = true) => {
    if (await p.evaluate(() => !!window.__board21.state.settings.devMode) !== on) await choose(p, 'devmode', null, ['advanced']);
  };
  // The shade's rows that Settings shows (Settings open), by their actions.
  const shadeRows = p => p.evaluate(() => ['shade', 'shade-color', 'shade-release'].filter(a => document.querySelector(`#settings [data-act="${a}"]`)).join());
  // The shade showing at the middle of the screen.
  const covered = p => p.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !!e.closest('#shade'); });

  // ---- Hands. Each touch has its own time: one hand's times run on from the last one's, so they never go back.
  let clock = 0;
  const stamp = () => (clock = Math.max(Date.now() / 1000, clock + 0.5));
  // A finger on a pull tab: it starts on the face's middle at the first key, and each key [ms, covered] moves it by the
  // change in covered, a move every 16 ms. end: 'lift', 'cancel', or 'hold' (it stays down: moveOn and lift go on).
  const hand = async (p, cdp, side, keys, { end = 'lift', id = 1 } = {}) => {
    const f = await face(p, side), H = await p.evaluate(() => innerHeight);
    const c = ms => { for (let i = 1; i < keys.length; i++) if (ms <= keys[i][0]) { const [a, ca] = keys[i - 1], [b, cb] = keys[i]; return b > a ? ca + (cb - ca) * (ms - a) / (b - a) : cb; } return keys[keys.length - 1][1]; };
    const at = ms => ({ x: f.cx, y: Math.max(0, Math.min(H - 1, f.cy + (c(ms) - keys[0][1]) * H)), id });
    const t0 = stamp(), endMs = keys[keys.length - 1][0];
    const send = (type, ms, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts, timestamp: t0 + ms / 1000 });
    await send('touchStart', 0, [at(0)]);
    for (let ms = 16; ms < endMs; ms += 16) await send('touchMove', ms, [at(ms)]);
    if (endMs > 0) await send('touchMove', endMs, [at(endMs)]);
    clock = t0 + endMs / 1000;
    if (end === 'lift') await send('touchEnd', endMs, []);
    else if (end === 'cancel') await send('touchCancel', endMs, []);
    return { cdp, id, pt: at(endMs) };
  };
  const moveOn = async (h, dy) => { h.pt = Object.assign({}, h.pt, { y: h.pt.y + dy }); clock += 0.016; await h.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [h.pt], timestamp: clock }); };
  const lift = async h => { clock += 0.016; await h.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: clock }); };
  // A finger's tap at x, y, sliding dy px on the way.
  const touchTap = async (cdp, x, y, dy = 0) => {
    const t = stamp();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }], timestamp: t });
    if (dy) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy, id: 1 }], timestamp: t + 0.03 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t + 0.06 });
    clock = t + 0.06;
  };
  const tapTab = async (p, cdp, side, dy = 0) => { const f = await face(p, side); await touchTap(cdp, f.cx, f.cy, dy); };
  // A finger from x, y straight down to y2 in 0.4 s, then lifted: a pull wherever it starts.
  const pullFrom = async (cdp, x, y, y2) => {
    const t0 = stamp(), send = (type, ms, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts, timestamp: t0 + ms / 1000 });
    await send('touchStart', 0, [{ x, y, id: 1 }]);
    for (let ms = 16; ms <= 400; ms += 16) await send('touchMove', ms, [{ x, y: y + (y2 - y) * ms / 400, id: 1 }]);
    await send('touchEnd', 400, []);
    clock = t0 + 0.4;
  };
  // Up or down from the keyboard, on the first pull tab that shows, resting there.
  const setShade = async (p, to) => {
    const s = await state(p);
    if (s && s.resting === to) return to;
    await p.evaluate(() => { const b = Array.from(document.querySelectorAll('.shade-tab')).find(x => !x.hidden); if (b) b.focus(); });
    await p.keyboard.press(to === 'down' ? 'End' : 'Home');
    return rests(p, to);
  };
  // A board at 1600 × 900, the default Widescreen at Size 80%, that takes touches, with Developer mode on (dev: false,
  // off, as every teacher has it).
  const board = async (browser, o = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1600, height: 900 }, hasTouch: true }, o.ctx || {}));
    for (const s of o.init || []) await ctx.addInitScript(s);
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE + (o.q || '')); await boardUp(p);
    if (o.dev !== false) await devMode(p);
    return { ctx, p, cdp: await ctx.newCDPSession(p), errors };
  };
  const noErrors = errors => ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  const z = p => p.evaluate(() => ({ ui: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, s: window.__board21.zoom.s, vw: innerWidth, vh: innerHeight }));

  return [
  ['Screen shade: letting go (a push up that ends at 26%, a stop, a slow pull, a pull and a pause, a stop past the middle, a stop on the way up, and a wobble, with Gentle, Firm, and Back; taps; clicks; a tap during a slide)', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser);
    // (Each pointer event's timeStamp follows the time CDP gives its touch. Checked once, on the empty board.)
    await p.evaluate(() => { window.__ts = []; for (const t of ['pointerdown', 'pointerup']) addEventListener(t, e => window.__ts.push(e.timeStamp), true); });
    const t0 = stamp();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 800, y: 450, id: 1 }], timestamp: t0 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: t0 + 0.7 });
    clock = t0 + 0.7;
    const gap = await p.evaluate(() => (window.__ts.length === 2 ? window.__ts[1] - window.__ts[0] : null));
    ok(gap !== null && Math.abs(gap - 700) < 2, `(a pointer event’s timeStamp follows the time its touch is given: ${gap} ms for 700)`);

    // Each path starts with the shade resting where it says. Then where it ends, and why, with each behavior.
    const PATHS = [
      ['a push up that ends at 26%', 'up', [[0, .026], [450, .6], [650, .6], [1250, .26]], ['up', 'up', 'up'], ['moving', 'moving', 'moving']],
      ['a stop', 'up', [[0, .026], [500, .26], [950, .26]], ['up', 'up', 'up'], ['still', 'still', 'still']],
      ['a slow pull', 'up', [[0, .026], [2200, .4]], ['down', 'up', 'down'], ['moving', 'slow', 'moving']],
      ['a pull and a pause', 'up', [[0, .026], [400, .35], [600, .35]], ['down', 'down', 'down'], ['moving', 'moving', 'moving']],
      ['a stop past the middle', 'up', [[0, .026], [600, .7], [1100, .7]], ['down', 'down', 'up'], ['still', 'still', 'still']],
      ['a stop on the way up', 'down', [[0, .974], [500, .4], [1000, .4]], ['up', 'up', 'down'], ['still', 'still', 'still']],
      ['a wobble as the hand lifts', 'up', [[0, .026], [400, .6], [450, .59]], ['down', 'down', 'down'], ['moving', 'moving', 'moving']]];
    for (const [i, b] of ['gentle', 'firm', 'back'].entries()) {
      const set = await letGo(p, b), saved = await settings(p, ['shadeRelease']);
      const got = [];
      for (const [name, from, keys, to, kind] of PATHS) {
        await setShade(p, from);
        await hand(p, cdp, 'left', keys);
        const r = await rests(p), l = (await last(p)) || {}, s = (await state(p)) || {};
        got.push({ name, good: r === to[i] && l.to === to[i] && l.kind === kind[i] && (s.at === 0 || s.at === 1), said: `${name}: ${r} (${l.kind}${l.speed !== undefined ? `, ${(+l.speed).toFixed(2)}/s, rest ${l.rest} ms` : ''})` });
      }
      ok(set && saved === b && got.every(g => g.good), `${b}, set in Settings › Advanced: each path ends where it should, all the way up or down, and says why (${got.map(g => g.said + (g.good ? '' : ' WRONG')).join('; ')})`);
    }

    // A quick drop to 50% in 0.2 s, with Gentle.
    await letGo(p, 'gentle'); await setShade(p, 'up');
    await hand(p, cdp, 'left', [[0, .026], [200, .5]]);
    const quick = await rests(p), ql = (await last(p)) || {};
    ok(quick === 'down' && ql.kind === 'moving', `a quick drop to 50% in 0.2 s ends down (${quick}, ${ql.kind})`);

    // Taps: each toggles it once. A touch that slides 12 px still taps; a mouse that slides 12 px pulls.
    const taps = [];
    for (const [from, dy, what] of [['up', 0, 'a tap on an up shade'], ['down', 0, 'a tap on a down shade'], ['up', 12, 'a touch that slides 12 px']]) {
      await setShade(p, from);
      await tapTab(p, cdp, 'left', dy);
      const want = from === 'up' ? 'down' : 'up';
      await rests(p, want);
      await p.waitForTimeout(900);   // (past the 800 ms in which the tap's own click is swallowed)
      const s = (await state(p)) || {}, l = (await last(p)) || {};
      taps.push({ what, good: s.resting === want && l.kind === 'tap', said: `${what}: ${s.resting} (${l.kind})` });
    }
    await setShade(p, 'up');
    const fm = await face(p, 'left');
    await p.mouse.move(fm.cx, fm.cy); await p.mouse.down(); await p.mouse.move(fm.cx, fm.cy + 12, { steps: 3 }); await p.mouse.up();
    const mr = await rests(p), ml = (await last(p)) || {};
    ok(taps.every(t => t.good) && mr === 'up' && ml.kind === 'still', `taps drop it and raise it, each once; a touch that slides 12 px still taps; a mouse that slides 12 px pulls (${taps.map(t => t.said).join('; ')}; the mouse: ${mr}, ${ml.kind})`);

    // Clicks: Enter (a click with no press before it) toggles once. A script's click does nothing.
    await p.focus('.shade-tab.left').catch(() => {});
    await p.keyboard.press('Enter');
    const c1 = await rests(p, 'down'), cl = (await last(p)) || {};
    await p.waitForTimeout(400);
    const c1b = ((await state(p)) || {}).resting;
    await p.evaluate(() => { const b = document.querySelector('.shade-tab.left'); if (b) b.click(); }); await p.waitForTimeout(500);
    const c2 = ((await state(p)) || {}).resting;
    ok(c1 === 'down' && c1b === 'down' && cl.kind === 'click' && c2 === 'down', `Enter drops it, once (${c1}, then ${c1b}, ${cl.kind}); a script’s click does nothing (${c2})`);

    // A tap during a slide down sends it back up.
    await setShade(p, 'up');
    await tapTab(p, cdp, 'left');
    const mid = (await state(p)) || {};
    await tapTab(p, cdp, 'left');
    const back = await rests(p), bl = (await last(p)) || {};
    ok(mid.sliding === true && back === 'up' && bl.kind === 'tap', `a tap during a slide down sends it back up (sliding ${mid.sliding}, then ${back}, ${bl.kind})`);
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade: one hand at a time, a pull cut off, nothing opens over it, paste and drops, the keyboard, and screen readers', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser);
    const H = 900;
    // ---- Two fingers. The first pulls the left pull tab to 60%. The second presses the right one, which moved down with
    // the shade, and moves it up: nothing, and its lift ends nothing. (CDP can cancel only every touch at once, so the
    // second finger lifts.) The first lets go moving down: down. The second presses again, and then it pulls.
    const L = await face(p, 'left'), y1 = 0.6 * H, t0 = stamp();
    const f1 = y => ({ x: L.cx, y, id: 1 });
    const T = (type, ms, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts, timestamp: t0 + ms / 1000 });
    await T('touchStart', 0, [f1(L.cy)]);
    for (let i = 1; i <= 25; i++) await T('touchMove', i * 16, [f1(L.cy + i * (y1 - L.cy) / 25)]);
    const R = await face(p, 'right'), f2 = y => ({ x: R.cx, y, id: 2 });
    await T('touchStart', 420, [f1(y1), f2(R.cy)]);
    for (let i = 1; i <= 6; i++) await T('touchMove', 420 + i * 16, [f1(y1), f2(R.cy - i * 25)]);
    const during = (await state(p)) || {};
    await T('touchMove', 540, [f1(y1)]);   // (the second finger lifts: CDP lifts a finger left out of a move)
    const after2 = (await state(p)) || {};
    for (let i = 1; i <= 6; i++) await T('touchMove', 540 + i * 16, [f1(y1 + i * 12)]);
    await T('touchEnd', 640, []);
    clock = t0 + 0.64;
    const r1 = await rests(p), l1 = (await last(p)) || {};
    const h2 = await hand(p, cdp, 'right', [[0, .974], [300, .5]], { end: 'hold', id: 2 });
    const pull2 = (await state(p)) || {};
    await lift(h2);
    const r2 = await rests(p);
    ok(during.pulling === 'left' && Math.abs(during.at - 0.6) < 0.03 && after2.pulling === 'left' && r1 === 'down' && l1.kind === 'moving' && pull2.pulling === 'right' && r2 === 'up',
      `one hand at a time: a second finger does nothing while the first pulls, and its lift ends nothing; the first lets go moving down; then the second pulls (${JSON.stringify([during, after2.pulling, r1, l1.kind, pull2.pulling, r2])})`);

    // ---- A pull cut off goes back where it was.
    const cut = [];
    await setShade(p, 'up'); await hand(p, cdp, 'left', [[0, .026], [400, .6]], { end: 'cancel' });
    cut.push(['a cancel at 60% from up', await rests(p), 'up', ((await last(p)) || {}).kind]);
    await setShade(p, 'down'); await hand(p, cdp, 'left', [[0, .974], [400, .3]], { end: 'cancel' });
    cut.push(['a cancel at 30% from down', await rests(p), 'down', ((await last(p)) || {}).kind]);
    await setShade(p, 'up');
    let h = await hand(p, cdp, 'left', [[0, .026], [400, .6]], { end: 'hold' });
    await p.setViewportSize({ width: 1500, height: 860 });
    cut.push(['a resize', await rests(p), 'up', ((await last(p)) || {}).kind]);
    await lift(h); await p.waitForTimeout(300);
    const liftAfter = ((await state(p)) || {}).resting;
    await p.setViewportSize({ width: 1600, height: 900 }); await p.waitForTimeout(300);
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    h = await hand(p, cdp, 'left', [[0, .026], [400, .6]], { end: 'hold' });
    await p2.evaluate(() => window.__board21.setBoardScale(1));
    cut.push(['a Size change from a second browser tab', await rests(p), 'up', ((await last(p)) || {}).kind]);
    await lift(h);
    await p2.evaluate(() => window.__board21.setBoardScale(0.8)); await p.waitForTimeout(400);
    ok(cut.every(([, got, want, kind]) => got === want && kind === 'cancel') && liftAfter === 'up', `a pull cut off goes back where it was, and its lift does nothing (${cut.map(([w, g, , k]) => `${w}: ${g}, ${k}`).join('; ')}; after the lift ${liftAfter})`);

    // ---- Nothing opens over it.
    await p.click('.picker-btn.left'); await p.waitForTimeout(300);
    const pickWas = await p.locator('#panel.open').count();
    await p.focus('.shade-tab.right').catch(() => {}); await p.keyboard.press('ArrowDown');
    const downK = await rests(p, 'down'), pickNow = await p.locator('#panel.open').count();
    await setShade(p, 'up');
    h = await hand(p, cdp, 'left', [[0, .026], [300, .5]], { end: 'hold' });
    const W = (await rect(p, '.picker-btn.right')) || NONE, hp = (await state(p)) || {};
    clock += 0.05;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [h.pt, { x: W.cx, y: W.cy, id: 2 }], timestamp: clock });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [h.pt], timestamp: clock + 0.05 });
    clock += 0.05;
    await p.waitForTimeout(300);
    const pick2 = await p.locator('#panel.open').count();
    await lift(h); await rests(p); await setShade(p, 'up');
    const nk = await addWin(p, 'notes');
    await p.click(`.win[data-ikey="${nk}"] .win-label`); await p.waitForTimeout(250);
    const menuWas = await p.locator('#menu.open').count();
    await hand(p, cdp, 'left', [[0, .026], [200, .3]], { end: 'cancel' }); await rests(p);
    const menuNow = await p.locator('#menu.open').count();
    await openSettings(p);   // (on the left: its pull tab hides, so the right one pulls)
    const setWas = await p.locator('#settings.open').count();
    await hand(p, cdp, 'right', [[0, .026], [200, .3]], { end: 'cancel' }); await rests(p);
    const setNow = await p.locator('#settings.open').count();
    await tapTab(p, cdp, 'left');
    const slid = ((await state(p)) || {}).sliding;
    await p.evaluate(() => document.querySelector('#panel [data-ctl="settings"]').click());
    const setSlide = await p.locator('#settings.open').count();
    await rests(p);
    ok(pickWas && !pickNow && downK === 'down' && hp.pulling === 'left' && !pick2 && menuWas && !menuNow && setWas && !setNow && slid && !setSlide,
      `nothing opens over it: Down on a pull tab closes the Widget Picker and drops it; a second finger on ▦ during a pull opens nothing; a pull closes a window menu and Settings; Settings asked during a slide doesn’t open (${JSON.stringify({ pickWas, pickNow, downK, pulling: hp.pulling, pick2, menuWas, menuNow, setWas, setNow, slid, setSlide })})`);

    // ---- Paste and drops, with the shade down: nothing opens, nothing saved changes, and the drop is still taken.
    await setShade(p, 'down');
    const saved = () => p.evaluate(() => JSON.stringify([window.__board21.state.insts.size, window.__board21.state.settings]));
    const before = await saved();
    await p.evaluate(v => { const dt = new DataTransfer(); dt.setData('text/plain', 'https://youtu.be/' + v); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, VID);
    const taken = await p.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = c.height = 8;
      const b = await new Promise(r => c.toBlob(r, 'image/png')), dt = new DataTransfer();
      dt.items.add(new File([b], 'Frog.png', { type: 'image/png' }));
      const e = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true, clientX: 800, clientY: 450 });
      document.body.dispatchEvent(e);
      return e.defaultPrevented;
    });
    await p.waitForTimeout(800);
    const after = await saved();
    ok(before === after && taken && ((await state(p)) || {}).resting === 'down', `down, a pasted link and a dropped picture open no window and change nothing saved, and the drop is still taken (${taken})`);

    // ---- The keyboard.
    await setShade(p, 'up');
    await p.focus('.picker-btn.right'); await p.keyboard.press('Tab');
    const tabbed = await p.evaluate(() => { const a = document.activeElement; return a && a.matches('.shade-tab') ? (a.classList.contains('left') ? 'left' : 'right') : a ? a.id || a.className || a.tagName : null; });
    const keys = [];
    for (const [key, want] of [['ArrowDown', 'down'], ['ArrowUp', 'up'], ['End', 'down'], ['Home', 'up'], ['Enter', 'down'], ['Enter', 'up'], ['Space', 'down'], ['Space', 'up']]) {
      await p.keyboard.press(key);
      const r = await rests(p, want);
      const k = await p.evaluate(() => ({ on: !!document.activeElement && document.activeElement.matches('.shade-tab.left'), y: scrollY + document.scrollingElement.scrollTop + document.body.scrollTop }));
      keys.push({ key, want, r, on: k.on, y: k.y });
    }
    ok(tabbed === 'left' && keys.every(k => k.r === k.want && k.on && !k.y), `Tab reaches a pull tab after ▦ (${tabbed}); Down, Up, End, Home, Enter, and Space drop it and raise it, the keyboard stays on it, and the page doesn’t scroll (${keys.map(k => `${k.key}: ${k.r}${k.on ? '' : ', keyboard gone'}${k.y ? ', scrolled' : ''}`).join('; ')})`);
    h = await hand(p, cdp, 'left', [[0, .026], [300, .4]], { end: 'hold' });
    for (const k of ['End', 'Home', 'Enter']) await p.keyboard.press(k);
    const held = (await state(p)) || {};
    await lift(h); await rests(p);
    ok(held.pulling === 'left' && held.resting === null && Math.abs(held.at - 0.4) < 0.05, `keys during a pull do nothing (${JSON.stringify(held)})`);
    await setShade(p, 'down');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await p.keyboard.press('Tab');
      seen.push(await p.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'out' : a.matches('.shade-tab') ? (a.classList.contains('left') ? 'left' : 'right') : a.id || a.className || a.tagName; }));
    }
    await setShade(p, 'up');
    await p.frameLocator(`.win[data-ikey="${nk}"] iframe`).locator('#view:visible, #t:visible').first().click();
    const inWin = await p.evaluate(() => !!document.activeElement && document.activeElement.tagName === 'IFRAME');
    await tapTab(p, cdp, 'right'); await rests(p, 'down');
    const kbd = await p.evaluate(() => !!document.activeElement && document.activeElement.matches('.shade-tab.right'));
    ok(seen.includes('right') && seen.every(s => s === 'left' || s === 'right' || s === 'out') && inWin && kbd, `all the way down, Tab moves only between the pull tabs (${seen.join(', ')}); a window that had the keyboard loses it to the pull tab (${inWin}, ${kbd})`);
    // A second browser tab turns Screen shade off while it's down. Up raises it, the pull tabs go, and the keyboard is on
    // that side's ▦.
    await choose(p2, 'shade');
    await p.waitForFunction(() => window.__board21.state.settings.shade === 'off', null, { timeout: 3000 }).catch(() => {});
    const stay = ((await state(p)) || {}).resting, stayTabs = await shown(p);
    await p.keyboard.press('ArrowUp');
    const upOff = await rests(p, 'up'); await p.waitForTimeout(200);
    const gone = await shown(p), onBtn = await p.evaluate(() => !!document.activeElement && document.activeElement.matches('.picker-btn.right'));
    ok(stay === 'down' && stayTabs === 'left,right' && upOff === 'up' && gone === '' && onBtn, `Screen shade turned off in another browser tab leaves it down with its pull tabs; Up raises it, the pull tabs go, and the keyboard is on that side’s ▦ (${stay}, ${stayTabs}, ${upOff}, “${gone}”, ${onBtn})`);
    await choose(p2, 'shade');
    await p.waitForFunction(() => window.__board21.state.settings.shade === 'on', null, { timeout: 3000 }).catch(() => {});

    // ---- Screen readers: the names, aria-pressed at the release that sends it down, and inert while it's down.
    await setCornerClock(p, 'on');
    const names = await p.evaluate(() => Array.from(document.querySelectorAll('.shade-tab'), b => `${b.getAttribute('aria-label')} | ${b.title}`));
    ok(names.length === 2 && names.every(n => n === 'Screen shade | Screen shade'), `each pull tab is named “Screen shade”, its tooltip too (${names.join('; ')})`);
    h = await hand(p, cdp, 'left', [[0, .026], [300, .6]], { end: 'hold' });
    const pHeld = await pressed(p);
    await lift(h);
    const pNow = await pressed(p), sNow = ((await state(p)) || {}).sliding;
    await rests(p, 'down');
    const inert = () => p.evaluate(() => Array.from(document.querySelectorAll('#desk, .picker-btn, .save-note, .folder-note, .corner-clock, #welcome, #shape-hint'), e => `${e.id || e.className.split(' ')[0]}: ${e.inert}`));
    const inDown = await inert();
    await setShade(p, 'up');
    const inUp = await inert();
    ok(pHeld === 'false,false' && pNow === 'true,true' && sNow === true, `aria-pressed turns true at the release that sends it down, not before (${pHeld}, then ${pNow} as it slides)`);
    ok(inDown.length >= 5 && inDown.every(x => x.endsWith(': true')) && inUp.every(x => x.endsWith(': false')), `down, the board, ▦, the notes, the clock, and the welcome are inert, and not once it’s up (${inDown.join(', ')})`);
    await setCornerClock(p, 'auto');

    // ---- Windows hear nothing during a pull. At 1366 × 768, Size 80%, a full Notes window hears corners.top.
    await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(300);
    await p.evaluate(ik => window.__board21.setMaximized(ik, true), nk); await p.waitForTimeout(600);
    const nf = frameNamed(p, nk);
    const top0 = nf ? await nf.evaluate(() => Board21.window.getInfo()).then(i => i.corners && i.corners.top, () => null) : null;
    if (nf) await nf.evaluate(() => { window.__win = 0; addEventListener('message', e => { if (e.data && e.data.type === 'window') window.__win++; }); });
    h = await hand(p, cdp, 'left', [[0, .03], [300, .5]], { end: 'hold' });
    await p.waitForTimeout(200);
    await lift(h); await rests(p, 'down'); await p.waitForTimeout(500);
    const winHeard = nf ? await nf.evaluate(() => window.__win) : -1;
    ok(!!top0 && top0.height > 0 && winHeard === 0, `a full Notes window at 1366 × 768 hears corners.top (${JSON.stringify(top0)}), then no window message during a pull, a slide, or while it’s down (${winHeard})`);
    await p2.close();
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade: the pull tabs (Both corners, Left, and Right; the padlock’s spot; Size 50% to 200%; a phone to 1920 × 1080; an iPad’s status bar; light and dark; what covers them; the welcome; Screen shade off; kiosk mode; the widget dev window; a page from an earlier build)', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser, { ctx: { viewport: { width: 1920, height: 1080 } } });
    // ---- Both corners, Left, and Right.
    const corners = [];
    for (const [v, from] of [['left', 'left'], ['right', 'left'], ['both', 'right']]) { await choose(p, 'corners', v, ['advanced'], from); corners.push(`${v}: ${await shown(p)}`); }
    ok(corners.join(' | ') === 'left: left | right: right | both: left,right', `the pull tabs follow ▦’s corners (${corners.join(' | ')})`);

    // ---- Where, and how big, at each size: the face in ▦'s column, 5 px × --ui from the top, and the tap target that
    // fills the corner (elementFromPoint at its corners finds the pull tab).
    const geo = () => p.evaluate(() => {
      const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, out = { ui };
      for (const side of ['left', 'right']) {
        const t = document.querySelector(`.shade-tab.${side}`), f = t && t.querySelector('.face'), w = document.querySelector(`.picker-btn.${side}`);
        if (!f) { out[side] = null; continue; }
        const r = f.getBoundingClientRect(), b = t.getBoundingClientRect(), g = w.getBoundingClientRect();
        const pts = [[b.left + 1, b.top + 1], [b.right - 1, b.top + 1], [b.left + 1, b.bottom - 1], [b.right - 1, b.bottom - 1]];
        out[side] = { w: r.width, h: r.height, top: r.top, x: side === 'left' ? r.left : innerWidth - r.right, col: side === 'left' ? r.left - g.left : g.right - r.right,
          tw: b.width, th: b.height, ty: b.top, tx: side === 'left' ? b.left : innerWidth - b.right, hits: pts.every(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.closest('.shade-tab') === t; }) };
      }
      return out;
    });
    const near = (a, b) => Math.abs(a - b) < 0.6;
    const sizes = [];
    for (const [vw, vh, sc] of [[1920, 1080, .5], [1920, 1080, 2], [1600, 900, .8], [1600, 900, 1], [1366, 768, .8], [390, 844, .8]]) {
      await p.setViewportSize({ width: vw, height: vh }); await p.evaluate(sc => window.__board21.setBoardScale(sc), sc); await p.waitForTimeout(400);
      const g = await geo(), u = g.ui, W = Math.max(56 * u, 44), Hf = Math.max(26 * u, 20), tw = Math.max(44, 16 * u + W), th = Math.max(44, 5 * u + Hf);
      const good = ['left', 'right'].every(s => g[s] && near(g[s].w, W) && near(g[s].h, Hf) && near(g[s].top, 5 * u) && near(g[s].x, 16 * u) && near(g[s].col, 0) && near(g[s].tw, tw) && near(g[s].th, th) && near(g[s].ty, 0) && near(g[s].tx, 0) && g[s].hits);
      sizes.push({ at: `${vw} × ${vh}, ${Math.round(sc * 100)}%`, good, g: g.left ? `${g.left.w.toFixed(1)} × ${g.left.h.toFixed(1)} at ${g.left.top.toFixed(1)}, ${g.left.x.toFixed(1)} in; target ${g.left.tw.toFixed(1)} × ${g.left.th.toFixed(1)}` : 'none' });
    }
    ok(sizes.every(s => s.good), `each face sits in ▦’s column at the padlock’s side, 5 px × --ui from the top, its size and tap target as the spec’s table says (${sizes.map(s => `${s.at}: ${s.g}${s.good ? '' : ' WRONG'}`).join('; ')})`);

    // ---- Down, each face rests with its bottom on ▦'s bottom line. Under a 30 px status bar the faces sit 30 px lower,
    // and down they rest above a 20 px bottom inset, also when the bar comes while it's down, with no new screen size.
    await p.setViewportSize({ width: 1600, height: 900 }); await p.evaluate(() => window.__board21.setBoardScale(0.8)); await p.waitForTimeout(300);
    const bottoms = () => p.evaluate(() => ['left', 'right'].map(s => { const f = document.querySelector(`.shade-tab.${s} .face`), w = document.querySelector(`.picker-btn.${s}`); return f ? { b: f.getBoundingClientRect().bottom, wb: w.getBoundingClientRect().bottom, ih: innerHeight } : null; }));
    await setShade(p, 'down');
    const d0 = await bottoms();
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 30, left: 0, right: 0, bottom: 20 } }); await p.waitForTimeout(300);
    const d2 = await bottoms();
    await setShade(p, 'up');
    const gs = await geo();
    await setShade(p, 'down');
    const d1 = await bottoms();
    await setShade(p, 'up');
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: {} }); await p.waitForTimeout(200);
    ok(d0.every(d => d && near(d.b, d.wb)) && ['left', 'right'].every(s => gs[s] && near(gs[s].top, 30 + 5 * gs.ui)) && [d1, d2].every(ds => ds.every(d => d && near(d.b, d.wb) && d.b <= d.ih - 20)),
      `down, each face rests on ▦’s bottom line; under a 30 px status bar the faces sit 30 px lower, and down they rest above a 20 px bottom inset, also when the bar comes while it’s down (${JSON.stringify([d0, gs.left && gs.left.top, d1, d2])})`);

    // ---- What covers what: a window in a top corner goes under the pull tab; the Widget Picker, a window menu, and a
    // dialog open over it.
    const nk = await addWin(p, 'notes');
    await p.evaluate(ik => { const B = window.__board21, v = B.boundsRect(); B.setRect(ik, { x: v.x, y: v.y, w: 420, h: 320 }); }, nk); await p.waitForTimeout(300);
    const fl = await face(p, 'left');
    const hitAt = (x, y, sel) => p.evaluate(([x, y, sel]) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest(sel); }, [x, y, sel]);
    const under = await hitAt(fl.cx, fl.cy, '.shade-tab');
    const zs = await p.evaluate(() => { const t = document.querySelector('.shade-tab'), zi = e => +getComputedStyle(e).zIndex; return { tab: t ? zi(t) : NaN, panel: zi(document.getElementById('panel')), menu: zi(document.getElementById('menu')) }; });
    await p.evaluate(() => { window.__board21.pages.rename(); }); await p.waitForSelector('#modal.open');
    const dlg = await hitAt(fl.cx, fl.cy, '#modal');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(under && zs.tab < zs.panel && zs.panel < zs.menu && dlg, `a window in the top corner goes under the pull tab; the Widget Picker (${zs.panel}), a window menu (${zs.menu}), and a dialog open over it (${zs.tab}; ${under}, ${dlg})`);
    // Settings open on the left: no pull tab above it or beside its corner. Closed: it's back.
    await openSettings(p); await settingsStill(p);   // (opened, and done growing in)
    const sv = await p.evaluate(() => {
      const s = document.getElementById('settings').getBoundingClientRect(), hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest('.shade-tab'); };
      const t = document.querySelector('.shade-tab.left'), f = t && t.querySelector('.face').getBoundingClientRect();
      return { above: hit(s.left + 6, Math.max(1, s.top - 3)), beside: hit(Math.max(1, s.left - 3), s.top + 6), face: f ? hit(f.left + f.width / 2, f.top + f.height / 2) : false, hidden: !!t && !t.checkVisibility({ visibilityProperty: true }) };
    });
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const fl2 = await face(p, 'left'), backOn = await hitAt(fl2.cx, fl2.cy, '.shade-tab.left');
    ok(!sv.above && !sv.beside && !sv.face && sv.hidden && backOn, `Settings open on the left: no pull tab above it or beside its corner; closed, it’s back (${JSON.stringify(sv)}, ${backOn})`);
    await p.evaluate(ik => window.__board21.closeWin(ik), nk);

    // ---- The welcome on a new board: its card and the pull tabs' targets don't overlap.
    const wl = [];
    for (const [vw, vh, sc] of [[390, 844, .8], [1366, 768, 2]]) {
      const c2 = await browser.newContext({ viewport: { width: vw, height: vh } }), w = await c2.newPage();
      w.on('pageerror', e => errors.push('welcome: ' + e.message));
      await w.goto(BASE); await boardUp(w, { welcome: true }); await devMode(w);
      if (sc !== 0.8) await w.evaluate(sc => window.__board21.setBoardScale(sc), sc);
      await w.waitForTimeout(600);
      wl.push({ at: `${vw} × ${vh}, ${sc * 100}%`, r: await w.evaluate(() => {
        const c = document.querySelector('#welcome:not([hidden]) .wc'), ts = Array.from(document.querySelectorAll('.shade-tab')).filter(b => b.checkVisibility()).map(b => b.getBoundingClientRect());
        if (!c) return null;
        const b = c.getBoundingClientRect();
        return { tabs: ts.length, meets: ts.filter(t => t.left < b.right && b.left < t.right && t.top < b.bottom && b.top < t.bottom).length, card: Math.round(b.top), targets: Math.round(Math.max(0, ...ts.map(t => t.bottom))) };
      }) });
      await c2.close();
    }
    ok(wl.every(x => x.r && x.r.tabs === 2 && !x.r.meets), `the welcome’s card keeps clear of the pull tabs’ targets (${wl.map(x => `${x.at}: ${JSON.stringify(x.r)}`).join('; ')})`);

    // ---- Light and dark: the face looks like ▦. On Black, in dark, down, its edge is #6b6b6b.
    const look = () => p.evaluate(() => {
      const f = document.querySelector('.shade-tab.left .face'), w = document.querySelector('.picker-btn.left');
      if (!f) return null;
      const a = getComputedStyle(f), b = getComputedStyle(w);
      return ['backgroundColor', 'borderTopColor', 'boxShadow', 'color', 'backdropFilter'].map(k => [k, a[k] === b[k], a[k]]);
    });
    const looks = [];
    for (const th of ['light', 'dark']) { await setTheme(p, th); looks.push([th, await look()]); }
    await choose(p, 'shade-color', 'black');
    await setShade(p, 'down');
    const edge = await p.evaluate(() => { const f = document.querySelector('.shade-tab.left .face'); return f ? getComputedStyle(f).borderTopColor : null; });
    await setShade(p, 'up');
    await choose(p, 'shade-color', 'board'); await setTheme(p, 'light');
    ok(looks.every(([, l]) => l && l.every(x => x[1])) && edge === 'rgb(107, 107, 107)', `light and dark, the face looks like ▦; on Black, in dark, its edge is #6b6b6b (${looks.map(([t, l]) => `${t}: ${l ? l.filter(x => !x[1]).map(x => x[0]).join(' ') || 'same' : 'none'}`).join('; ')}; ${edge})`);

    // ---- Screen shade off: no pull tabs, and no shade.
    await choose(p, 'shade');
    const off = { saved: await settings(p, ['shade']), tabs: await shown(p), shade: await p.evaluate(() => { const s = document.getElementById('shade'); return !!s && s.checkVisibility(); }) };
    await choose(p, 'shade');
    const onAgain = await shown(p);
    ok(off.saved === 'off' && off.tabs === '' && !off.shade && onAgain === 'left,right', `Screen shade off: no pull tabs and no shade (${JSON.stringify(off)}); on again: ${onAgain}`);

    // ---- Kiosk mode: one pull drops it, and a tap raises it. The widget dev window shows no pull tabs.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('kiosk: ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    const kc = await ctx.newCDPSession(k);
    await hand(k, kc, 'left', [[0, .026], [300, .6]]);
    const kd = await rests(k);
    await tapTab(k, kc, 'left');
    const ku = await rests(k, 'up');
    await k.close();
    const dev = await ctx.newPage(); dev.on('pageerror', e => { if (!/boom from the widget/.test(e.message)) errors.push('dev window: ' + e.message); });
    await dev.goto(BASE + '__dev/top.html?s=shim-write.html');
    const kids = f => dev.frames().filter(x => x.parentFrame() === f);
    let devBoard = null;
    const started = await eventually(async () => !!(devBoard = (kids(kids(dev.mainFrame())[0] || dev.mainFrame()) || [])[0]) && await devBoard.evaluate(() => !!(window.__board21 && window.__board21.store.loaded && !document.getElementById('startup'))), 15000);
    const devTabs = started ? await devBoard.evaluate(() => Array.from(document.querySelectorAll('.shade-tab')).filter(b => b.checkVisibility()).length) : -1;
    await dev.close();
    ok(kd === 'down' && ku === 'up' && started && devTabs === 0, `kiosk mode: one pull drops it (${kd}) and a tap raises it (${ku}); the widget dev window shows no pull tabs (${devTabs})`);

    // ---- A page from before the shade (its styles taken out) with this board.js: a saved down still covers the board
    // after a reload, the pull tabs sit in their places, a pull tab raises it, and nothing errs.
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const bare = html.split('\n').filter(l => !/^\s*[^/*{]*(\.shade-|#shade)[^{]*\{/.test(l)).join('\n');
    const c3 = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true, serviceWorkers: 'block' });
    const o = await c3.newPage(), oe = []; o.on('pageerror', e => oe.push(e.message));
    await o.route(BASE, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: bare }));
    await o.goto(BASE); await boardUp(o); await devMode(o);
    const oc = await c3.newCDPSession(o);
    await setShade(o, 'down');
    await o.reload(); await boardUp(o);
    const ob = await o.evaluate(() => {
      const e = document.elementFromPoint(683, 384), h = window.__board21.shade;
      return { styled: !!document.querySelector('.shade-tab') && getComputedStyle(document.querySelector('.shade-tab')).zoom !== getComputedStyle(document.querySelector('.picker-btn')).zoom, covered: !!e && !!e.closest('#shade'), st: h ? h.state().resting : null,
        tabs: Array.from(document.querySelectorAll('.shade-tab'), b => { const r = b.getBoundingClientRect(); return { shown: getComputedStyle(b).display !== 'none', x: Math.round(r.left < innerWidth / 2 ? r.left : innerWidth - r.right), gap: Math.round(innerHeight - r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; }) };
    });
    await tapTab(o, oc, 'left');
    const ou = await rests(o, 'up');
    const oTop = await o.evaluate(() => Array.from(document.querySelectorAll('.shade-tab'), b => Math.round(b.getBoundingClientRect().top)));
    await c3.close();
    ok(bare !== html && ob.covered && ob.st === 'down' && ob.tabs.length === 2 && ob.tabs.every(t => t.shown && t.x <= 20 && t.gap <= 30 && t.w >= 44 && t.h >= 20) && ou === 'up' && oTop.every(t => t <= 10) && !oe.length,
      `a page from before the shade: a saved down still covers the board after a reload, the pull tabs sit in their places, and one raises it, with no error (${JSON.stringify(ob)}; ${ou}, tops ${oTop.join(', ')}${oe.length ? '; ' + oe.join(' | ') : ''})`);
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade: what it shows (Board background with a color, a photo, Fill, and the Widescreen margins; Black; light and dark; the hem; a page changed while it’s down; videos and timers keep going with sound; no sound of its own; Reduce motion; nothing from another site)', async (browser) => {
    const away = [], local = /^https?:\/\/([^/?#]*\.)?(youtube(-nocookie)?\.com|youtu\.be|ytimg\.com|googlevideo\.com|(drive|docs)\.google\.com|vimeo\.com|vimeocdn\.com)(:\d+)?([/?#]|$)/i;
    const watch = c => c.on('request', r => { const u = r.url(); if (!u.startsWith(BASE) && !/^(data|blob):/.test(u) && !local.test(u)) away.push(u); });
    const { ctx, p, cdp, errors } = await board(browser);
    watch(ctx);
    // ---- Board background, down, matches the same page empty with its words, ▦, and notes hidden, within 2 levels a
    // pixel, leaving out the resting pull tabs' boxes (and their shadows).
    const differ = (a, b, out = [], black = false) => p.evaluate(async ([a, b, out, black]) => {
      const load = async s => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
      const A = await load(a), B = black ? null : await load(b);
      let max = 0, at = null;
      for (let y = 0; y < A.height; y++) for (let x = 0; x < A.width; x++) {
        if (out.some(o => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) continue;
        const i = (y * A.width + x) * 4;
        for (let k = 0; k < 3; k++) { const d = black ? A.data[i + k] : Math.abs(A.data[i + k] - B.data[i + k]); if (d > max) { max = d; at = [x, y]; } }
      }
      return { max, at };
    }, [a.toString('base64'), b ? b.toString('base64') : '', out, black]);
    const HIDE = '#empty-hint, .picker-btn, .save-note, .folder-note, .corner-clock, #shape-hint, .shade-tab, #welcome { visibility: hidden !important; }';
    const tabBoxes = () => p.evaluate(() => Array.from(document.querySelectorAll('.shade-tab')).filter(b => !b.hidden).map(b => { const r = b.getBoundingClientRect(); return { x: Math.floor(r.left) - 16, y: Math.floor(r.top) - 16, w: Math.ceil(r.width) + 32, h: Math.ceil(r.height) + 32 }; }));
    const downShot = async () => { await setShade(p, 'down'); await p.waitForTimeout(200); const out = await tabBoxes(); return { shot: await p.screenshot(), out }; };
    const matches = async label => {
      const st = await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(450);
      const a = await p.screenshot();
      await st.evaluate(e => e.remove());
      const { shot, out } = await downShot();
      const d = await differ(a, shot, out);
      await setShade(p, 'up');
      return { label, max: d.max, at: d.at };
    };
    const got = [];
    await setTheme(p, 'light'); got.push(await matches('the theme’s board, light'));
    await setTheme(p, 'dark'); got.push(await matches('the theme’s board, dark'));
    await setTheme(p, 'light');
    await p.evaluate(() => window.__board21.updateBoard({ background: { color: '#1e293b', pattern: 'none' } })); got.push(await matches('a Navy page'));
    // While it's down, a second browser tab changes the page's color: the shade shows the new color.
    await setShade(p, 'down');
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await p2.evaluate(() => window.__board21.updateBoard({ background: { color: '#dcfce7', pattern: 'none' } }));
    await p.waitForFunction(() => { const l = document.querySelector('#shade .shade-look'); return !!l && getComputedStyle(l).backgroundColor === 'rgb(220, 252, 231)'; }, null, { timeout: 3000 }).catch(() => {});
    const newColor = await p.evaluate(() => { const l = document.querySelector('#shade .shade-look'); return l ? getComputedStyle(l).backgroundColor : null; });
    ok(newColor === 'rgb(220, 252, 231)', `down, a second browser tab changes the page’s color, and the shade shows it (${newColor})`);
    await setShade(p, 'up');
    await p.evaluate(() => window.__board21.updateBoard({ background: { color: null, pattern: 'none' } }));
    // A photo with a fade, then on Fill, then the margins of a Widescreen board in a 1366 × 900 window.
    const jpg = await drawPic(p, 1600, 1000, 'image/jpeg', { q: 0.9 });
    await p.setInputFiles('#photo-input', { name: 'Field trip.jpg', mimeType: 'image/jpeg', buffer: jpg });
    await p.waitForFunction(() => { const b = document.getElementById('board-bg'); return !!b && !b.hidden && /url/.test(b.style.backgroundImage); }, null, { timeout: 8000 }).catch(() => {});
    await openSettings(p, ['bg']);
    await p.evaluate(() => { const r = document.getElementById('photo-fade'); if (r) { r.value = '40'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); } });
    await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    got.push(await matches('a photo with a fade'));
    await p.evaluate(() => window.__board21.setBoardShape('free')); got.push(await matches('the photo on Fill'));
    await p.evaluate(() => window.__board21.setBoardShape('16:9'));
    await p.setViewportSize({ width: 1366, height: 900 }); got.push(await matches('a Widescreen board’s margins in a 1366 × 900 window'));
    await p.setViewportSize({ width: 1600, height: 900 }); await p.waitForTimeout(300);
    ok(got.every(g => g.max <= 2), `Board background, down, is the page empty, within 2 levels a pixel (${got.map(g => `${g.label}: ${g.max}${g.max > 2 ? ` at ${g.at}` : ''}`).join('; ')})`);
    // ---- Moving, the hem shows at its lower edge, the page's color 12% toward black on a light board, and the photo
    // stays in its place on the screen. Down, the hem goes.
    let h = await hand(p, cdp, 'left', [[0, .026], [300, .5]], { end: 'hold' });
    const mv = await p.evaluate(() => {
      const hem = document.getElementById('shade-hem'), ph = document.querySelector('#shade .shade-photo'), bg = document.getElementById('board-bg'), s = window.__board21.shade.state();
      const r = hem && hem.getBoundingClientRect(), a = ph && ph.getBoundingClientRect(), b = bg.getBoundingClientRect();
      return { color: hem ? getComputedStyle(hem).backgroundColor : null, shown: !!hem && hem.checkVisibility(), edge: s.at * innerHeight, bottom: r ? r.bottom : null, h: r ? r.height : null,
        photo: !!a && [a.left - b.left, a.top - b.top, a.width - b.width, a.height - b.height].every(v => Math.abs(v) < 0.6) };
    }).catch(() => ({}));
    await lift(h); await rests(p, 'down');
    const hemDown = await p.evaluate(() => { const e = document.getElementById('shade-hem'); return !!e && e.checkVisibility(); });
    const hemWant = (() => { const n = parseInt(mixOf('#f3f4f6', '#000000', 0.12).slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; })();
    ok(mv.shown && mv.color === hemWant && Math.abs(mv.bottom - mv.edge) < 1 && Math.abs(mv.h - 6) < 0.6 && mv.photo && !hemDown, `moving, a 6 px hem at its lower edge in the page’s color 12% toward black (${mv.color}, want ${hemWant}), the photo in its place (${mv.photo}); down, no hem (${hemDown})`);
    await setShade(p, 'up');
    // ---- Black, down, is black all over, light and dark, with a photo on the page.
    await choose(p, 'shade-color', 'black');
    const blacks = [];
    for (const th of ['light', 'dark']) { await setTheme(p, th); const { shot, out } = await downShot(); blacks.push([th, (await differ(shot, null, out, true)).max]); await setShade(p, 'up'); }
    await choose(p, 'shade-color', 'board'); await setTheme(p, 'light');
    ok(blacks.every(([, m]) => m === 0), `Black, down, is black all over, with a photo on the page (${blacks.map(([t, m]) => `${t}: brightest level ${m}`).join('; ')})`);

    // ---- Reduce motion, from the switch and from the device: a tap, a key, and a release land at once, with no frame
    // sliding. A pull still follows the hand.
    const calm = async () => {
      await p.evaluate(() => { window.__slid = 0; if (window.__calm) return; window.__calm = 1; const f = () => { const h = window.__board21.shade; if (h && h.state().sliding) window.__slid++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const at = [];
      await tapTab(p, cdp, 'left'); at.push(['a tap', (await state(p)) || {}]);
      await p.focus('.shade-tab.left').catch(() => {}); await p.keyboard.press('Home'); at.push(['a key', (await state(p)) || {}]);
      h = await hand(p, cdp, 'left', [[0, .026], [300, .45]], { end: 'hold' });
      const follows = ((await state(p)) || {}).at;
      await lift(h); at.push(['a release', (await state(p)) || {}]);
      await setShade(p, 'up');
      const slid = await p.evaluate(() => window.__slid);
      return { good: at.every(([, s]) => !!s.resting && !s.sliding) && !slid && Math.abs(follows - 0.44) < 0.05, said: `${at.map(([w, s]) => `${w}: ${s.resting}${s.sliding ? ' sliding' : ''}`).join(', ')}; ${slid} frames sliding; the pull at ${follows}` };
    };
    await choose(p, 'motion', null, ['advanced']);
    const bySwitch = await calm();
    await choose(p, 'motion', null, ['advanced']);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await p.waitForTimeout(300);
    const byDevice = await calm();
    await cdp.send('Emulation.setEmulatedMedia', { features: [] });
    ok(bySwitch.good && byDevice.good, `Reduce motion: a tap, a key, and a release land at once, and a pull still follows the hand (the switch: ${bySwitch.said}. The device: ${byDevice.said})`);
    await p2.close();
    await ctx.close();

    // ---- Sound, counted in every frame. A Timer that ends under the shade rings. A press on the shade stops it, as a
    // tap anywhere does. A stubbed video plays on, a Clock ticks, and the board makes no sound of its own.
    const c2 = await browser.newContext({ viewport: { width: 1600, height: 900 }, hasTouch: true });
    watch(c2);
    await c2.addInitScript(RING_SPY);
    const yt = await stubVideos(c2);
    const s = await c2.newPage(); s.on('pageerror', e => errors.push('sound: ' + e.message));
    await s.goto(BASE); await boardUp(s); await devMode(s);
    const sc = await c2.newCDPSession(s);
    const tk = await addWin(s, 'timer'), ck = await addWin(s, 'clock'), vk = await addWin(s, 'youtube-player');
    await s.evaluate(([a, b, c]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(a, { x: v.x + 200, y: v.y + 200, w: 420, h: 340 }); B.setRect(b, { x: v.x + 700, y: v.y + 200, w: 340, h: 340 }); B.setRect(c, { x: v.x + 1100, y: v.y + 200, w: 560, h: 400 }); }, [tk, ck, vk]);
    await ytShow(s, 'https://youtu.be/' + VID, vk);
    await s.frameLocator(`.win[data-ikey="${tk}"] iframe`).locator('#display').click({ force: true });   // (a window can make sound once tapped)
    const tf = frameNamed(s, tk), cf = frameNamed(s, ck);
    await cf.evaluate(() => { window.__ticks = 0; const t = window.tick; window.tick = function () { window.__ticks++; return t.apply(this, arguments); }; });
    const embeds0 = yt.embeds(), vSrc = () => s.evaluate(ik => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`); return f && f.contentDocument && f.contentDocument.querySelector('iframe') ? f.contentDocument.querySelector('iframe').src : null; }, vk);
    const src0 = await vSrc();
    const own = () => s.evaluate(() => JSON.stringify((window.__audio || []).map(r => r.notes.length)));
    const own0 = await own();
    // Its own sound: none during a pull, a tap, or a slide.
    h = await hand(s, sc, 'left', [[0, .026], [300, .5]], { end: 'hold' }); await lift(h);
    const byHand = [await rests(s)];
    await tapTab(s, sc, 'left'); byHand.push(await rests(s));
    byHand.push(await setShade(s, 'down'));
    const own1 = await own();
    await s.evaluate(([ik]) => window.__board21.state.wins.get(ik).post('data', { data: { duration: 300000, remaining: 300000, endsAt: Date.now() + 1500 }, reason: 'remote' }), [tk]);
    const ringing = () => tf.evaluate(() => { const r = typeof ring !== 'undefined' ? ring : typeof phase === 'function' && phase() === 'up' ? alarm : null; return !!(r && audio && audio.state === 'running' && audio.currentTime < r.end); }).catch(() => false);
    const rang = await eventually(ringing, 6000);
    const notes = await tf.evaluate(() => (window.__audio || []).reduce((n, r) => n + r.notes.length, 0));
    await s.mouse.click(800, 450);   // (a press on the shade)
    const stopped = await eventually(async () => !(await ringing()), 2000);
    const ticks = await cf.evaluate(() => window.__ticks), src1 = await vSrc(), st = ((await state(s)) || {}).resting;
    ok(rang && notes > 0 && stopped && st === 'down', `under the shade a Timer rings at its end (${notes} notes), and a press on the shade stops it (${rang}, ${stopped}, ${st})`);
    ok(byHand.join() === 'down,up,down' && st === 'down' && ticks >= 3 && src1 && src1 === src0 && yt.embeds() === embeds0 && own1 === own0 && (await own()) === own0, `a Clock ticks under it (${ticks} ticks), a stubbed video plays on (${src1 === src0}, ${yt.embeds() - embeds0} loads since), and the board makes no sound of its own through a pull, a tap, and a slide down (${byHand.join(', ')}; ${own0} → ${await own()})`);
    await c2.close();
    ok(!away.length, `nothing reaches another site (${away.slice(0, 5).join(', ') || 'none'})`);
    noErrors(errors);
  }],

  ['Screen shade: windows and the corners (a full window’s size and name unchanged, the pull tabs on its title bar’s ends, corners.top on 1920 × 1080, 1600 × 900, and 1366 × 768, the tap target over a full window, a window in a top corner, and the widgets keeping clear)', async (browser) => {
    const { ctx, p, errors } = await board(browser);
    const nk = await addWin(p, 'notes');
    await p.evaluate(ik => window.__board21.setMaximized(ik, true), nk); await p.waitForTimeout(500);
    const winAt = () => p.evaluate(ik => {
      const w = document.querySelector(`.win[data-ikey="${ik}"]`), l = w.querySelector('.win-label').getBoundingClientRect(), t = w.querySelector('.win-title').getBoundingClientRect(), a = w.getBoundingClientRect();
      return { win: [a.left, a.top, a.width, a.height].map(Math.round).join(), name: [l.left, l.top, l.width].map(Math.round).join(), l: { x: l.left, r: l.right, y: l.top, b: l.bottom }, bar: t.bottom };
    }, nk);
    const on = await winAt(), faces = [await face(p, 'left'), await face(p, 'right')];
    await choose(p, 'shade'); const off = await winAt(); await choose(p, 'shade');
    ok(on.win === off.win && on.name === off.name && !faces[0].none, `a full Notes window keeps its size and its name’s place (${on.win}, ${on.name}; off: ${off.win}, ${off.name})`);
    ok(faces.every(f => !f.none && f.b <= on.bar + 0.5 && (f.r <= on.l.x || f.x >= on.l.r)), `each face sits over its title bar’s ends, clear of the name ⌄ (${faces.map(f => `${Math.round(f.x)}–${Math.round(f.r)}, bottom ${f.b.toFixed(1)}`).join('; ')}; the bar ends at ${on.bar.toFixed(1)})`);

    // ---- corners.top: all 0 where the face fits inside the title bar. Where it reaches past, its height is that reach.
    const info = () => { const f = frameNamed(p, nk); return f ? f.evaluate(() => Board21.window.getInfo()).catch(() => null) : null; };
    const at = async (vw, vh, sc) => { await p.setViewportSize({ width: vw, height: vh }); await p.evaluate(sc => window.__board21.setBoardScale(sc), sc); await p.waitForTimeout(500); };
    const zeros = [];
    for (const [vw, vh, sc] of [[1920, 1080, .6], [1920, 1080, .8], [1600, 900, .75], [1600, 900, .8], [1600, 900, 1]]) {
      await at(vw, vh, sc);
      const i = await info();
      zeros.push({ at: `${vw} × ${vh}, ${Math.round(sc * 100)}%`, top: i && i.corners && i.corners.top, tabs: await shown(p) });
    }
    ok(zeros.every(x => x.top && !x.top.left && !x.top.right && !x.top.height && x.tabs === 'left,right'), `corners.top is all 0 where the face fits inside the title bar (${zeros.map(x => `${x.at}: ${JSON.stringify(x.top)}, ${x.tabs}`).join('; ')})`);
    const reach = [];
    for (const [vw, vh, sc, past] of [[1920, 1080, .5, 2.5], [1366, 768, .8, 2]]) {
      await at(vw, vh, sc);
      const i = await info(), g = await p.evaluate(() => {
        const s = window.__board21.zoom.s, sp = ['left', 'right'].map(x => document.querySelector(`.shade-spot.${x}`)).map(e => (e && !e.hidden ? e.getBoundingClientRect() : null)), f = document.querySelector('.shade-tab.left .face');
        return { s, past: f ? f.getBoundingClientRect().bottom - 40 * s : null, want: sp[0] && sp[1] ? { left: Math.ceil(sp[0].right / s), right: Math.ceil((innerWidth - sp[1].left) / s), height: Math.ceil((Math.max(sp[0].bottom, sp[1].bottom) - 40 * s) / s) } : null };
      });
      const top = i && i.corners && i.corners.top;
      reach.push({ at: `${vw} × ${vh}, ${Math.round(sc * 100)}%`, good: !!top && !!g.want && Math.abs(g.past - past) < 0.2 && JSON.stringify(top) === JSON.stringify(g.want) && top.height * g.s >= past - 0.01 && top.height * g.s < past + g.s, top, past: g.past && +g.past.toFixed(2) });
    }
    ok(reach.every(r => r.good), `where the face reaches past the title bar, corners.top’s height is that reach, and its left and right reach the targets’ inner edges (${reach.map(r => `${r.at}: ${JSON.stringify(r.top)}, the face ${r.past} px past`).join('; ')})`);
    // (still at 1366 × 768, Size 80%) Screen shade off: all 0. Locked: the padlocks, as before.
    await choose(p, 'shade');
    const offTop = ((await info()) || {}).corners;
    await choose(p, 'shade');
    await lockBoard(p, 'widgets'); await p.waitForTimeout(400);
    const lockTop = ((await info()) || {}).corners, lockWant = await p.evaluate(ik => { const l = document.querySelector('.lock-pad.left').getBoundingClientRect(), r = document.querySelector('.lock-pad.right').getBoundingClientRect(), f = document.querySelector(`.win[data-ikey="${ik}"] iframe`).getBoundingClientRect(), s = window.__board21.zoom.s; return { left: Math.ceil((l.right - f.left) / s), right: Math.ceil((f.right - r.left) / s), height: Math.ceil((Math.max(l.bottom, r.bottom) - f.top) / s) }; }, nk);
    await unlockBoard(p); await p.waitForTimeout(300);
    const onTop = reach[reach.length - 1].top;
    ok(onTop && onTop.height > 0 && offTop && !offTop.top.height && !offTop.top.left && lockTop && JSON.stringify(lockTop.top) === JSON.stringify(lockWant), `Screen shade on, corners.top reaches past the title bar (${JSON.stringify(onTop)}); off, it’s all 0 (${offTop && JSON.stringify(offTop.top)}); locked, it’s the padlocks (${lockTop && JSON.stringify(lockTop.top)})`);

    // ---- The tap target over a full window: a tap 1 px below corners.top.height in its top left corner reaches the
    // widget. Two taps in the middle of the title bar still restore the window.
    const top = (((await info()) || {}).corners || {}).top || { height: 0 };
    const tp = await p.evaluate(([ik, hh]) => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`).getBoundingClientRect(), s = window.__board21.zoom.s, y = f.top + (hh + 1) * s, e = document.elementFromPoint(5, y); return { y: +y.toFixed(1), hit: !!e && e.tagName === 'IFRAME' && !!e.closest(`.win[data-ikey="${ik}"]`) }; }, [nk, top.height]);
    await p.mouse.dblclick(300, 10); await p.waitForTimeout(500);   // (between a pull tab and the name ⌄)
    const restored = !(await p.evaluate(ik => window.__board21.state.insts.get(ik).maximized, nk));
    ok(top.height > 0 && tp.hit && restored, `at 1366 × 768, Size 80%, a tap 1 px below corners.top (${top.height}) reaches the widget (${JSON.stringify(tp)}); two taps in the title bar’s middle restore it (${restored})`);

    // ---- A window at the board's top left, not full, hears corners.top as the target's box. One between the pull tabs
    // hears nothing.
    const put = x => p.evaluate(([ik, x]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(ik, { x: x === 'mid' ? v.x + v.w / 2 - 250 : v.x, y: v.y, w: 500, h: 300 }); }, [nk, x]);
    await put('left'); await p.waitForTimeout(500);
    const i3 = await info(), want3 = await p.evaluate(ik => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`).getBoundingClientRect(), s = window.__board21.zoom.s, t = document.querySelector('.shade-spot.left'); if (!t) return null; const r = t.getBoundingClientRect(); return { left: Math.ceil((r.right - f.left) / s), height: Math.ceil((r.bottom - f.top) / s) }; }, nk);
    await put('mid'); await p.waitForTimeout(500);
    const i4 = await info();
    const c3 = i3 && i3.corners && i3.corners.top;
    ok(!!want3 && !!c3 && c3.left === want3.left && c3.height === want3.height && c3.height > 0 && i4 && !i4.corners, `a window at the board’s top left hears corners.top as the target’s box (${JSON.stringify(c3)}, want ${JSON.stringify(want3)}); one between the pull tabs hears nothing (${i4 && JSON.stringify(i4.corners)})`);
    await p.evaluate(ik => window.__board21.closeWin(ik), nk);

    // ---- At 1366 × 768, Size 80%, filling the board, the widgets that keep clear of the padlocks keep clear of the
    // pull tabs' targets.
    const meets = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
    const inFrame = (ik, sel) => p.evaluate(([ik, sel]) => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth; return Array.from(f.contentDocument.querySelectorAll(sel), e => e.getBoundingClientRect()).filter(b => b.width && b.height).map(b => ({ x: r.left + b.left * k, y: r.top + b.top * k, w: b.width * k, h: b.height * k })); }, [ik, sel]);
    const spots = () => p.evaluate(() => Array.from(document.querySelectorAll('.shade-spot')).filter(e => !e.hidden).map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }));
    const stub = await stubVideos(ctx);
    const clear = [];
    for (const [id, sel, ready] of [['calculator', '#grid button'], ['name-picker', '#done'], ['youtube-player', '#player iframe', ik => ytShow(p, 'https://youtu.be/' + VID, ik)], ['first-then-board', '#cards > *'],
      ['task-timer', '.edit-header button', async ik => { await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.click('#menu [data-id="open_edit"]', { timeout: 3000 }).catch(() => {}); await p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#view-edit:not(.hidden)').waitFor({ timeout: 5000 }).catch(() => {}); }]]) {
      const ik = await addWin(p, id);
      await p.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await p.waitForTimeout(600);
      if (ready) await ready(ik);
      await p.waitForTimeout(300);
      const els = await inFrame(ik, sel), sp = await spots();
      clear.push({ id, good: els.length > 0 && sp.length === 2 && !els.some(e => sp.some(s => meets(e, s))), said: `${id}: ${els.filter(e => sp.some(s => meets(e, s))).length} of ${els.length} under ${sp.length} targets` });
      await p.evaluate(ik => window.__board21.closeWin(ik), ik); await p.waitForTimeout(200);
    }
    ok(clear.every(c => c.good), `filling the board at 1366 × 768, Size 80%, the Calculator’s keys, the Name Picker’s Done, the Player’s video, the First/Then Board’s cards, and the Task Timer editor’s Done keep clear of the pull tabs’ targets (${clear.map(c => c.said).join('; ')}; ${stub.embeds()} video loads)`);

    // ---- A full window, then a page with none: a new page, and the window deleted. The target is 44 px tall again.
    const tgt = () => p.evaluate(() => { const t = document.querySelector('.shade-tab.left'); return { h: t ? +t.getBoundingClientRect().height.toFixed(1) : 0, full: document.body.classList.contains('full-window') }; });
    const fk = await addWin(p, 'clock');   // (a widget not opened yet: Notes would reopen the closed one)
    await p.evaluate(ik => window.__board21.setMaximized(ik, true), fk); await p.waitForTimeout(500);
    const pg1 = await p.evaluate(() => window.__board21.state.boardId), tg = [await tgt()];
    await p.evaluate(() => window.__board21.pages.add());
    await p.waitForFunction(b => window.__board21.state.boardId !== b && !window.__board21.pages.busy, pg1, { timeout: 5000 }).catch(() => {});
    tg.push(await tgt());
    await p.evaluate(b => window.__board21.pages.go(b), pg1); tg.push(await tgt());
    await p.evaluate(ik => window.__board21.deleteInstance(ik), fk); tg.push(await tgt());
    const t44 = t => !t.full && Math.abs(t.h - 44) < 0.6;
    ok(tg[0].full && tg[0].h < 43 && t44(tg[1]) && tg[2].full && t44(tg[3]), `a full window, then a new page, and that window deleted: the pull tab’s target is 44 tall again each time (${tg.map(t => `${t.h}${t.full ? ' full' : ''}`).join(' → ')})`);
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade and Lock (no pull tabs while locked, the padlocks in their place, a hold to unlock, a lock from another browser tab while it’s down, during a pull, and during a slide, Reduce motion, a reload while locked, Lock everything’s message, and unlocked again)', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser);
    const pads = q => q.evaluate(() => Array.from(document.querySelectorAll('.lock-pad')).filter(b => !b.hidden).map(b => (b.classList.contains('left') ? 'left' : 'right')).join());
    // ---- Locked, either way: no pull tabs, and the padlocks in their place. Unlocked: the pull tabs.
    const ways = [];
    for (const mode of ['widgets', 'all']) {
      await lockBoard(p, mode);
      ways.push(`${mode}: tabs “${await shown(p)}”, padlocks ${await pads(p)}`);
      await unlockBoard(p);
      ways.push(`unlocked: tabs “${await shown(p)}”`);
    }
    ok(ways.join(' | ') === 'widgets: tabs “”, padlocks left,right | unlocked: tabs “left,right” | all: tabs “”, padlocks left,right | unlocked: tabs “left,right”', `locked, no pull tabs and the padlocks; unlocked, the pull tabs (${ways.join(' | ')})`);
    // ---- A hold to unlock: no pull tab shows until the padlock goes, 300 ms after the finger lifts.
    await lockBoard(p, 'widgets');
    const pad = await rect(p, '.lock-pad.left');
    await p.mouse.move(pad.cx, pad.cy); await p.mouse.down();
    await p.waitForTimeout(2300);   // (held past the 2 seconds that unlock)
    const holding = [await shown(p), await pads(p)];
    await p.mouse.up();
    const lifted = [await shown(p), await pads(p)];
    await p.waitForTimeout(700);
    const later = [await shown(p), await pads(p)];
    ok(holding.join('/') === '/left' && lifted.join('/') === '/left' && later.join('/') === 'left,right/', `held to unlock: no pull tab while the padlock stays, and they come once it goes (${JSON.stringify({ holding, lifted, later })})`);

    // ---- Another browser tab on this device locks. Its helpers: lock now, or ready to lock at once.
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    const lockSoon = async () => {
      await p2.click('.picker-btn.left'); await p2.click('#panel.open [data-ctl="lock"]'); await p2.waitForSelector('#modal.open');
      return async () => { await p2.locator('#modal.open .btn', { hasText: 'Widgets still work' }).click(); await p2.waitForTimeout(300); if (await p2.locator('.lock-notice:not(.out)').count()) await p2.keyboard.press('Escape'); };
    };
    // While it's down, with the keyboard on a pull tab: up, kind 'lock', the padlocks, no pull tab, aria-pressed false,
    // the key gone, and the keyboard on that side's padlock.
    await setShade(p, 'down');
    const keyWas = await kept(p);
    await lockBoard(p2, 'widgets');
    const up1 = await rests(p, 'up'), l1 = (await last(p)) || {};
    const a1 = { pads: await pads(p), tabs: await shown(p), pressed: await pressed(p), key: await kept(p), kbd: await p.evaluate(() => !!document.activeElement && document.activeElement.matches('.lock-pad.left')) };
    await unlockBoard(p2); await p.waitForTimeout(400);
    ok(keyWas === 'down' && up1 === 'up' && l1.to === 'up' && l1.kind === 'lock' && a1.pads === 'left,right' && a1.tabs === '' && a1.pressed === 'false,false' && a1.key === null && a1.kbd,
      `a lock from another browser tab while it’s down sends it up, with the padlocks, no pull tab, aria-pressed false, the key gone, and the keyboard on that side’s padlock (${up1}, ${JSON.stringify(l1)}, ${JSON.stringify(a1)})`);

    // During a pull held at 60% from up, and during a slide down. Then with Reduce motion: each jumps. A sampler in every
    // frame says whether one slid after the lock, and what the first frame without pull tabs showed.
    await p.evaluate(() => {
      window.__fr = [];
      const f = () => { const h = window.__board21.shade, s = h && h.state(); window.__fr.push({ locked: window.__board21.lock.on(), sliding: !!s && s.sliding, resting: s ? s.resting : null, tabs: Array.from(document.querySelectorAll('.shade-tab')).filter(b => !b.hidden).length }); requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    const ways2 = [];
    for (const less of [false, true]) {
      if (less) await choose(p, 'motion', null, ['advanced']);
      for (const how of less ? ['down', 'pull'] : ['down', 'pull', 'slide']) {
        await setShade(p, how === 'down' ? 'down' : 'up');
        await p.evaluate(() => { window.__fr = []; });
        let hh = null, was = null;
        if (how === 'slide') { const go = await lockSoon(); await tapTab(p, cdp, 'left'); was = await state(p); await go(); }
        else { if (how === 'pull') hh = await hand(p, cdp, 'left', [[0, .026], [400, .6]], { end: 'hold' }); await lockBoard(p2, 'widgets'); }
        const r = await rests(p, 'up');
        if (hh) { await moveOn(hh, 120); await lift(hh); await p.waitForTimeout(300); }
        const fr = await p.evaluate(() => window.__fr.filter(x => x.locked)), first = fr.find(x => !x.tabs);
        const end = { st: ((await state(p)) || {}).resting, kind: ((await last(p)) || {}).kind, pads: await pads(p), tabs: await shown(p) };
        const slid = fr.some(x => x.sliding);
        ways2.push({ how: `${how}${less ? ', Reduce motion' : ''}`, good: r === 'up' && end.st === 'up' && end.kind === 'lock' && end.pads === 'left,right' && end.tabs === '' && (how !== 'slide' || (was && was.sliding)) && (less ? !slid && !!first && first.resting === 'up' : slid), said: `${r}, ${end.kind}, ${slid ? 'slid' : 'jumped'}, first frame without pull tabs ${first ? first.resting : 'none'}` });
        await unlockBoard(p2); await p.waitForTimeout(400);
      }
      if (less) await choose(p, 'motion', null, ['advanced']);
    }
    ok(ways2.every(w => w.good), `a lock from another browser tab while it’s down, being pulled, or sliding down sends it up: a slide, or with Reduce motion a jump; the padlocks show; the finger’s later moves and lift change nothing (${ways2.map(w => `${w.how}: ${w.said}${w.good ? '' : ' WRONG'}`).join('; ')})`);
    // The same lock during a pull held above the top, with nothing covered. Unlocked again, nothing of the moving shade
    // stays: no cover, and the pull tab at its resting place.
    await setShade(p, 'up');
    const hTop = await hand(p, cdp, 'left', [[0, .026], [200, .2], [400, -.05]], { end: 'hold' });
    const pulledTop = await state(p);
    await lockBoard(p2, 'widgets');
    await p.waitForFunction(() => !!document.querySelector('.lock-pad:not([hidden])'), null, { timeout: 3000 }).catch(() => {});
    await lift(hTop);
    await unlockBoard(p2);
    await p.waitForFunction(() => !!document.querySelector('.shade-tab.left:not([hidden])'), null, { timeout: 3000 }).catch(() => {});
    const top0 = await p.evaluate(() => { const t = document.querySelector('.shade-tab.left'); return { cover: document.body.classList.contains('shade-on') || !document.getElementById('shade').hidden, z: t ? getComputedStyle(t).zIndex : null }; });
    ok(!!pulledTop && pulledTop.pulling === 'left' && !top0.cover && top0.z === '997', `a lock during a pull held above the top: unlocked, no cover stays and the pull tab rests at z-index 997 (${JSON.stringify(pulledTop)}, ${JSON.stringify(top0)})`);

    // ---- A reload with the key still saved on a locked board starts up, with the padlocks, and the key goes.
    await lockBoard(p2, 'widgets');
    const p3 = await ctx.newPage(); p3.on('pageerror', e => errors.push('tab 3: ' + e.message));
    await p3.goto(BASE); await boardUp(p3);
    await p3.addInitScript(k => { if (window.top === window) try { sessionStorage.setItem(k, 'down'); } catch (e) { /* none */ } }, KEY);
    await p3.reload(); await boardUp(p3);
    const r3 = { st: ((await state(p3)) || {}).resting, pads: await pads(p3), key: await kept(p3) };
    await p3.close();
    await unlockBoard(p2); await p.waitForTimeout(400);
    ok(r3.st === 'up' && r3.pads === 'left,right' && r3.key === null, `a reload with the key still saved, on a locked board, starts up with the padlocks, and the key goes (${JSON.stringify(r3)})`);

    // ---- Lock everything: a press on the shade as it slides up says nothing. Once it's up, a press on the board does.
    await setShade(p, 'down'); await hear(p);
    const sliding = p.waitForFunction(() => window.__board21.lock.on() && window.__board21.shade.state().sliding, null, { polling: 'raf', timeout: 5000 }).catch(() => {});
    const locking = lockBoard(p2, 'all');
    await sliding;
    const mid = await state(p);
    await p.mouse.click(800, 40);
    await locking;
    await rests(p, 'up'); await p.waitForTimeout(400);
    const saidMid = (await heard(p)).filter(t => t === 'The board is locked.').length;
    await p.mouse.click(800, 450); await p.waitForTimeout(500);
    const saidAfter = (await heard(p)).filter(t => t === 'The board is locked.').length;
    await unlockBoard(p2); await p.waitForTimeout(400);
    ok(!!mid && mid.sliding && saidMid === 0 && saidAfter === 1, `under Lock everything, a press on the shade as it slides up says nothing (${mid && mid.sliding}, ${saidMid}); once it’s up, a press on the board says “The board is locked.” (${saidAfter})`);
    ok(await shown(p) === 'left,right' && ((await state(p)) || {}).resting === 'up', 'unlocked again: the pull tabs, and the shade stays up');
    await p2.close();
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade: Settings (Appearance after Background, the switch, Color, Advanced after Widget Picker and its line, saved on this device, This device only with Board Sync, and values it doesn’t know)', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser, { ctx: { viewport: { width: 1366, height: 768 } } });
    const appearance = () => p.evaluate(() => {
      const h = [...document.querySelectorAll('#settings .sheet-body > h3')].find(x => x.textContent === 'Appearance'), out = [];
      for (let e = h.nextElementSibling; e && e.tagName !== 'H3' && !e.classList.contains('gap'); e = e.nextElementSibling) if (e.matches('.row')) out.push(e.querySelector('.lbl').textContent);
      return out.join();
    });
    const row = act => p.evaluate(act => {
      const b = document.querySelector(`#settings [data-act="${act}"]`), r = b && b.closest('.row'), g = r && r.querySelector('[role="radiogroup"]');
      return r ? { lbl: r.querySelector('.lbl').textContent, hints: [...r.querySelectorAll('.hint')].map(h => h.textContent.trim()).filter(Boolean), on: b.getAttribute('aria-checked'), group: g ? g.getAttribute('aria-label') : null,
        choices: [...r.querySelectorAll('[role="radio"]')].map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? ' (chosen)' : '')).join(', '), desc: [...r.querySelectorAll('[role="radio"]')].map(x => x.getAttribute('aria-describedby')).join() } : null;
    }, act);
    await openSettings(p);
    const a1 = await appearance(), sw = await row('shade'), col = await row('shade-color');
    ok(a1 === 'Theme,Background,Screen shade,Color,Accent color,Board shape' && !!sw && sw.on === 'true' && sw.hints.join(' | ') === 'Pull it down to cover the board.' && !!col && col.choices === 'Black, Board background (chosen)' && col.group === 'Color',
      `Appearance: ${a1}; the switch on, “${sw && sw.hints.join(' | ')}”; Color: ${col && col.choices} (named ${col && col.group})`);
    // Off: Color goes, the pull tabs go, Advanced's row goes, and it's saved. On again: all back.
    const now = async () => { await openSettings(p, ['advanced']); return { appearance: await appearance(), adv: await p.locator('#settings [data-act="shade-release"]').count(), tabs: await shown(p), saved: await settings(p, ['shade']) }; };
    await tap(p, '#settings [data-act="shade"]'); await p.waitForTimeout(300);
    const offNow = await now();
    await tap(p, '#settings [data-act="shade"]'); await p.waitForTimeout(300);
    const onNow = await now();
    ok(offNow.appearance === 'Theme,Background,Screen shade,Accent color,Board shape' && !offNow.adv && offNow.tabs === '' && offNow.saved === 'off' && onNow.appearance === a1 && onNow.adv === 3 && onNow.tabs === 'right' && onNow.saved === 'on',
      `Screen shade off: Color, the pull tabs, and Advanced’s row go, and it’s saved (${JSON.stringify(offNow)}); on again: all back (${JSON.stringify(onNow)})`);
    // Advanced: Widget Picker, Screen shade, then Clock in the corner. Gentle chosen, with its line; Firm's and Back's.
    const adv = await p.evaluate(() => [...document.getElementById('grp-advanced').children].filter(e => e.matches('.row') && e.querySelector('.lbl')).slice(0, 3).map(e => e.querySelector('.lbl').textContent).join());
    const sub = await p.evaluate(() => document.querySelector('#settings [data-act="group"][data-val="advanced"] .hint').textContent);
    const rel = [await row('shade-release')];
    for (const v of ['firm', 'back', 'gentle']) { await tap(p, `#settings [data-act="shade-release"][data-val="${v}"]`); await p.waitForTimeout(250); rel.push(await row('shade-release')); }
    const line = await p.evaluate(() => { const l = document.getElementById('set-shade-release'); return l ? l.textContent : null; });
    ok(adv === 'Widget Picker,Screen shade,Clock in the corner' && !!rel[0] && rel[0].choices === 'Gentle (chosen), Firm, Back' && rel[0].hints.slice(-1)[0] === 'Even a slow pull counts.' && rel[1] && rel[1].hints.slice(-1)[0] === 'Only a quick pull counts.' && rel[2] && rel[2].hints.slice(-1)[0] === 'A pause puts it back where it was.'
      && rel[0].group === 'Screen shade' && rel[0].desc === 'set-shade-release,set-shade-release,set-shade-release' && line === 'Even a slow pull counts.' && sub === 'Widget Picker, screen shade, clock, size, motion, moving windows, history, backups, developer, erase',
      `Advanced: ${adv}; ${rel.map(r => r && `${r.choices}: “${r.hints.slice(-1)[0]}”`).join(' / ')}; named ${rel[0] && rel[0].group}, described by ${rel[0] && rel[0].desc}; its line: “${sub}”`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    // Black: saved, and the next pull shows black.
    await choose(p, 'shade-color', 'black');
    const h = await hand(p, cdp, 'left', [[0, .026], [300, .5]], { end: 'hold' });
    const bl = await p.evaluate(() => { const l = document.querySelector('#shade .shade-look'); return l ? getComputedStyle(l).backgroundColor : null; });
    await lift(h); await rests(p); await setShade(p, 'up');
    ok(await settings(p, ['shadeColor']) === 'black' && bl === 'rgb(0, 0, 0)', `Black: saved as black, and the next pull shows black (${bl})`);
    // A second browser tab on this device follows each change at once.
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    const follows = [];
    for (const [act, val, want] of [['shade', null, 'off,black,gentle'], ['shade', null, 'on,black,gentle'], ['shade-color', 'board', 'on,board,gentle'], ['shade-release', 'firm', 'on,board,firm'], ['shade-release', 'gentle', 'on,board,gentle']]) {
      await choose(p, act, val, act === 'shade-release' ? ['advanced'] : []);
      await p2.waitForFunction(w => ['shade', 'shadeColor', 'shadeRelease'].map(k => String(window.__board21.state.settings[k])).join() === w, want, { timeout: 2000 }).catch(() => {});
      follows.push(`${await settings(p2)}${await settings(p2) === want ? '' : ' (want ' + want + ')'}`);
    }
    ok(follows.every(f => !/want/.test(f)), `a second browser tab follows each change at once (${follows.join(' | ')})`);
    await p2.close();
    // Values it doesn't know read as on, Board background, and Gentle.
    await p.evaluate(() => window.__board21.writer.patch('settings', 'settings', { set: { shade: 'maybe', shadeColor: 3, shadeRelease: 'fast' } }));
    await p.evaluate(() => window.__board21.writer.settled(3000));
    await p.reload(); await boardUp(p);
    await openSettings(p, ['advanced']);
    const odd = { tabs: await shown(p), sw: ((await row('shade')) || {}).on, col: ((await row('shade-color')) || {}).choices, rel: ((await row('shade-release')) || {}).choices };
    await p.keyboard.press('Escape');
    ok(odd.tabs === 'right' && odd.sw === 'true' && odd.col === 'Black, Board background (chosen)' && odd.rel === 'Gentle (chosen), Firm, Back', `values it doesn’t know read as on, Board background, and Gentle (${JSON.stringify(odd)})`);
    // With Board Sync set up, both Screen shade rows say "This device only."
    const D = await syncDev(browser, 'the laptop', errors); await devMode(D.p);
    await linkFolder(D.p);
    await openSettings(D.p, ['advanced']);
    const lines = await D.p.evaluate(() => ['shade', 'shade-release'].map(a => { const b = document.querySelector(`#settings [data-act="${a}"]`), r = b && b.closest('.row'); return r ? [...r.querySelectorAll('.hint')].map(h => h.textContent.trim()) : null; }));
    await D.c.close();
    ok(lines.every(l => l && l.includes('This device only.')), `with Board Sync, both Screen shade rows say “This device only.” (${JSON.stringify(lines)})`);
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade: kept where it belongs (a reload keeps it down, offline too, an update’s restart, any other start shows the board, Board Sync, export, import, and Board history)', async (browser) => {
    // Every frame from the first, in each page: a window drawn while the shade isn't all the way down, and a slide.
    const SEEN = () => {
      if (window.top !== window) return;
      window.__seen = { frames: 0, bad: 0, slid: 0 };
      const f = () => { const h = window.__board21 && window.__board21.shade, s = h && h.state(); if (document.querySelector('.win') && (!s || s.at !== 1)) window.__seen.bad++; if (s && s.sliding) window.__seen.slid++; window.__seen.frames++; requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    const { ctx, p, cdp, errors } = await board(browser, { init: [SEEN] });
    const nk = await addWin(p, 'notes');
    await setShade(p, 'down');
    const key1 = await kept(p);
    await p.reload(); await boardUp(p);
    const r1 = { st: ((await state(p)) || {}).resting, seen: await p.evaluate(() => window.__seen), key: await kept(p) };
    await setShade(p, 'up');
    const key2 = await kept(p);
    ok(key1 === 'down' && r1.st === 'down' && r1.seen.frames > 0 && !r1.seen.bad && !r1.seen.slid && r1.key === 'down' && key2 === null, `down, a reload keeps it down from the first frame, with no slide (${JSON.stringify(r1)}); raised, the key goes (${key2})`);
    // A new page given the key, as a duplicated or restored browser tab would be, starts up and drops it. A reload of
    // the first still keeps it down.
    await setShade(p, 'down');
    const n = await ctx.newPage(); n.on('pageerror', e => errors.push('new tab: ' + e.message));
    await n.addInitScript(k => { if (window.top === window) try { sessionStorage.setItem(k, 'down'); } catch (e) { /* none */ } }, KEY);   // (not in a window's frame, which shares its storage)
    await n.goto(BASE); await boardUp(n);
    const dup = { st: ((await state(n)) || {}).resting, key: await kept(n) };
    await n.close();
    await p.reload(); await boardUp(p);
    const again = ((await state(p)) || {}).resting;
    ok(dup.st === 'up' && dup.key === null && again === 'down', `a new page given the key starts up and drops it (${JSON.stringify(dup)}); a reload of the first still keeps it down (${again})`);
    // Offline, a reload keeps it down, and a pull tab raises it.
    await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.active); }, null, { timeout: 15000 }).catch(() => {});   // (the offline copy is saved)
    if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) { await p.reload(); await boardUp(p); }
    await ctx.setOffline(true);
    await p.reload(); await boardUp(p);
    const off = ((await state(p)) || {}).resting;
    await tapTab(p, cdp, 'left');
    const offUp = await rests(p, 'up');
    await ctx.setOffline(false);
    ok(off === 'down' && offUp === 'up', `offline, a reload keeps it down (${off}), and a pull tab raises it (${offUp})`);

    // ---- An urgent copy waiting: the board restarts on its own after its idle time, and stays covered from the first frame.
    const ship = (version, rel, below = '') => deploy('shade', { version, change: Object.assign(marked(rel), { 'sw.js': t => t.replace(/const URGENT_BELOW = '[^']*'/, `const URGENT_BELOW = '${below}'`) }) });
    ship('2026.12.13-90', 's1');
    const c2 = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    await c2.addInitScript(UPDATE_WAITS, { idle: 3000, tick: 250 });
    await c2.addInitScript(SEEN);
    const u = await c2.newPage(); u.on('pageerror', e => errors.push('update: ' + e.message));
    await u.goto(BASE + '__site/shade/');
    await u.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }); await boardUp(u); await devMode(u);
    await addWin(u, 'notes');
    await setShade(u, 'down');
    ship('2026.12.13-91', 's2', '2026.12.13-91');
    await updateCheck(u);
    const restarted = await eventually(async () => (await u.evaluate(() => window.__rel).catch(() => null)) === 's2' && (await u.evaluate(() => !!window.__board21 && window.__board21.store.loaded).catch(() => false)), 30000);
    const ur = { st: ((await state(u)) || {}).resting, seen: await u.evaluate(() => window.__seen).catch(() => null) };
    await c2.close();
    ok(restarted && ur.st === 'down' && !!ur.seen && !ur.seen.bad && !ur.seen.slid, `with an urgent copy waiting, the board restarts on its own and stays covered from the first frame (${restarted}, ${JSON.stringify(ur)})`);

    // ---- Board Sync never carries the three settings, nor the shade.
    const L = await syncDev(browser, 'the laptop', errors), SB = await syncDev(browser, 'the smartboard', errors);
    await devMode(L.p);
    const lk = await addNote(L.p, 'Spelling');
    await linkFolder(L.p); await deliver(L.p, SB.p); await linkFolder(SB.p); await exchange(L, SB);
    await choose(L.p, 'shade-color', 'black'); await choose(L.p, 'shade-release', 'firm', ['advanced']); await choose(L.p, 'shade');
    await exchange(L, SB);
    const lj = JSON.stringify(await ownJSON(L.p));
    ok(await settings(SB.p) === 'on,board,gentle' && await settings(L.p) === 'off,black,firm' && !/"shade(Color|Release)?"/.test(lj), `the laptop turns it off and picks Black and Firm; after a round the smartboard still has on, Board background, and Gentle (${await settings(SB.p)}), and the laptop’s file holds none of them`);
    await choose(L.p, 'shade');
    await setShade(L.p, 'down');
    await exchange(L, SB);
    const sbUp = ((await state(SB.p)) || {}).resting;
    await hear(L.p);
    const wid = await L.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, lk), sk = await ikOf(SB.p, wid);
    if (sk) await typeNote(SB.p, sk, 'Spelling words for Friday');   // (typed as a teacher types, then saved)
    await SB.p.waitForTimeout(800);
    await exchange(L, SB);
    const lText = await noteOf(L.p, lk).catch(() => ''), lDown = ((await state(L.p)) || {}).resting;
    const over = await L.p.evaluate(() => { const t = [...document.querySelectorAll('#toasts .toast')].pop(); if (!t) return false; const r = t.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && !!e.closest('#toasts'); });
    ok(sbUp === 'up' && lText === 'Spelling words for Friday' && lDown === 'down' && (await heard(L.p)).length > 0 && over, `the laptop’s shade down leaves the smartboard’s up (${sbUp}); a note changed on the smartboard reaches the laptop under its shade, which stays down, with the merge’s message over it (${lText}, ${lDown}, ${(await heard(L.p)).join(' | ')}, ${over})`);
    await L.c.close(); await SB.c.close();

    // ---- Export, import, and Board history: never the three keys.
    await choose(p, 'shade-color', 'black'); await choose(p, 'shade-release', 'back', ['advanced']);
    const files = await p.evaluate(async () => [JSON.stringify(await window.__board21.buildExport('full')), JSON.stringify(await window.__board21.buildExport('template'))]);
    const inFile = files.filter(f => /"shade(Color|Release)?"/.test(f)).length;
    const imp = JSON.parse(files[0]);
    Object.assign(imp, { shade: 'off', shadeColor: 'board', shadeRelease: 'firm', settings: { shade: 'off', shadeColor: 'board', shadeRelease: 'firm' } });
    if (imp.look && typeof imp.look === 'object') Object.assign(imp.look, { shade: 'off', shadeColor: 'board', shadeRelease: 'firm' });
    await p.evaluate(f => window.__board21.applyImport(f, 'replace'), imp); await p.waitForTimeout(1200);   // (the imported page's windows open)
    const afterImport = await settings(p);
    ok(!inFile && afterImport === 'on,black,back', `a full backup and a blank template hold none of the three keys (${inFile}); an import of a file that holds them leaves this device’s as they were (${afterImport})`);
    await boardUp(p);
    await setShade(p, 'down');
    const vid = await p.evaluate(() => window.__board21.history.save('Covered'));
    const body = await p.evaluate(async id => JSON.stringify(await window.__board21.history.get(id)), vid);
    await setShade(p, 'up');
    await choose(p, 'shade-release', 'gentle', ['advanced']);
    await p.evaluate(id => window.__board21.history.restore(id), vid); await p.waitForTimeout(800);
    const afterBack = await settings(p);
    ok(!!vid && !/"shade(Color|Release)?"/.test(body) && afterBack === 'on,black,gentle', `a Board history version saved with the shade down holds none of them; going back to it leaves the three settings as they are (${afterBack})`);
    void nk;
    noErrors(errors);
    await ctx.close();
  }],

  ['Screen shade with Developer mode off, as every teacher has it (no pull tabs, a pull from a top corner, Tab, Down and End, no Settings rows, a reload with it saved down, the padlocks, and a full window’s title bar, at 1366 × 768 and 768 × 1024)', async (browser) => {
    for (const [vw, vh] of [[1366, 768], [768, 1024]]) {
      const at = `${vw} × ${vh}`;
      const { ctx, p, cdp, errors } = await board(browser, { dev: false, ctx: { viewport: { width: vw, height: vh } } });
      // ---- No pull tab in either corner. A pull from each top corner, at the edge and in ▦'s column, drops nothing.
      const tabs = await shown(p), pulls = [];
      for (const side of ['left', 'right']) for (const y of [1, 12]) {
        const w = await rect(p, `.picker-btn.${side}`);
        await pullFrom(cdp, w.cx, y, vh * 0.6);
        pulls.push(`${side} at ${y} px: ${await rests(p)}${await kept(p) ? ', kept down' : ''}`);
        await setShade(p, 'up');   // (on a board where it dropped: up again, so each check stands alone)
      }
      ok(tabs === '' && pulls.every(x => /: up$/.test(x)), `${at}: no pull tab in either corner (“${tabs}”), and a pull from either top corner drops nothing (${pulls.join('; ')})`);
      // Tab from ▦ never reaches a pull tab, and Down and End, there and after Tab, drop nothing.
      await p.focus('.picker-btn.right');
      const seen = [];
      for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'out' : a.matches('.shade-tab') ? 'pull tab' : a.id || a.className || a.tagName; })); }
      await p.focus('.picker-btn.right'); await p.keyboard.press('Tab');
      for (const k of ['ArrowDown', 'End']) await p.keyboard.press(k);
      const keyed = await rests(p);
      await setShade(p, 'up');
      ok(!seen.includes('pull tab') && keyed === 'up', `${at}: Tab never reaches a pull tab (${seen.join(', ')}), and Down and End drop nothing (${keyed})`);

      // ---- Settings: no Screen shade row in Appearance or Advanced, no Color, and Advanced's grey line leaves it out.
      await openSettings(p, ['advanced']);
      const rows = await p.evaluate(() => {
        const h = [...document.querySelectorAll('#settings .sheet-body > h3')].find(x => x.textContent === 'Appearance'), look = [];
        for (let e = h.nextElementSibling; e && e.tagName !== 'H3' && !e.classList.contains('gap'); e = e.nextElementSibling) if (e.matches('.row')) look.push(e.querySelector('.lbl').textContent);
        const adv = [...document.getElementById('grp-advanced').children].filter(e => e.matches('.row') && e.querySelector('.lbl')).map(e => e.querySelector('.lbl').textContent);
        return { look, adv, sub: document.querySelector('#settings [data-act="group"][data-val="advanced"] .hint').textContent };
      });
      const acts = await shadeRows(p);
      await p.keyboard.press('Escape');
      ok(!rows.look.includes('Screen shade') && !rows.look.includes('Color') && !rows.adv.includes('Screen shade') && !acts && !/screen shade/i.test(rows.sub),
        `${at}: Appearance (${rows.look.join(', ')}) and Advanced (${rows.adv.slice(0, 3).join(', ')}…) have no Screen shade row and no Color (“${acts}”); Advanced’s grey line: “${rows.sub}”`);

      // ---- A reload with the tab's down still saved shows the board, and the key goes.
      const r = await ctx.newPage(); r.on('pageerror', e => errors.push('reload: ' + e.message));
      await r.goto(BASE); await boardUp(r);
      await r.addInitScript(k => { if (window.top === window) try { sessionStorage.setItem(k, 'down'); } catch (e) { /* none */ } }, KEY);
      await r.reload(); await boardUp(r);
      const re = { st: await rests(r), cover: await covered(r), key: await kept(r) };
      await r.close();
      ok(re.st === 'up' && !re.cover && re.key === null, `${at}: a reload with it saved down shows the board, and the key goes (${JSON.stringify(re)})`);

      // ---- Locked: both padlocks in the top corners. Unlocked again: no pull tab.
      await lockBoard(p, 'widgets');
      const pads = await p.evaluate(() => Array.from(document.querySelectorAll('.lock-pad:not([hidden])'), b => { const r = b.getBoundingClientRect(); return { side: b.classList.contains('left') ? 'left' : 'right', top: Math.round(r.top), x: Math.round(b.classList.contains('left') ? r.left : innerWidth - r.right) }; }));
      await unlockBoard(p);
      const after = await shown(p);
      ok(pads.map(x => x.side).join() === 'left,right' && pads.every(x => x.top < 40 && x.x < 40) && after === '', `${at}: locked, both padlocks in the top corners (${JSON.stringify(pads)}); unlocked, no pull tab (“${after}”)`);

      // ---- A full window's title bar takes a double tap 30 px from its left end.
      await setShade(p, 'up');
      const nk = await addWin(p, 'notes');
      await p.evaluate(ik => window.__board21.setMaximized(ik, true), nk);
      await p.waitForFunction(ik => document.querySelector(`.win[data-ikey="${ik}"]`).classList.contains('maximized'), nk, { timeout: 3000 }).catch(() => {});
      await p.waitForTimeout(400);   // (its zoom in)
      const bar = await p.evaluate(ik => { const t = document.querySelector(`.win[data-ikey="${ik}"] .win-title`).getBoundingClientRect(); return { x: t.left, y: (t.top + t.bottom) / 2 }; }, nk);
      await p.mouse.dblclick(bar.x + 30, bar.y);
      const restored = await p.waitForFunction(ik => !window.__board21.state.insts.get(ik).maximized, nk, { timeout: 2000 }).then(() => true, () => false);
      ok(restored, `${at}: a full window’s title bar takes a double tap 30 px from its left end (${restored}, at ${Math.round(bar.x + 30)}, ${Math.round(bar.y)})`);
      noErrors(errors);
      await ctx.close();
    }
  }],

  ['Screen shade and Developer mode (turned on: the pull tabs and rows at once, and it works; turned off while it’s down and mid-pull, from another browser tab: the board shows; its settings kept)', async (browser) => {
    const { ctx, p, cdp, errors } = await board(browser, { dev: false, ctx: { viewport: { width: 1366, height: 768 } } });
    await p.evaluate(() => { window.__same = 'same page'; });
    // ---- On, in Settings › Advanced: the rows at once, both pull tabs once Settings closes, and no reload. It stays up,
    // and one pull drops it and a tap raises it.
    const tabs0 = await shown(p);
    await openSettings(p, ['advanced']);
    const rows0 = await shadeRows(p);
    await tap(p, '#settings [data-act="devmode"]');
    await p.waitForFunction(() => !!document.querySelector('#settings [data-act="shade-release"]'), null, { timeout: 2000 }).catch(() => {});
    const rows1 = await shadeRows(p);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => Array.from(document.querySelectorAll('.shade-tab')).filter(b => b.checkVisibility({ visibilityProperty: true })).length === 2, null, { timeout: 2000 }).catch(() => {});
    const on = { tabs: await shown(p), st: await rests(p), same: await p.evaluate(() => window.__same) };
    await hand(p, cdp, 'left', [[0, .026], [300, .6]]);
    const dropped = await rests(p, 'down');
    await tapTab(p, cdp, 'left');
    const raised = await rests(p, 'up');
    ok(tabs0 === '' && !rows0 && rows1 === 'shade,shade-color,shade-release' && on.tabs === 'left,right' && on.st === 'up' && on.same === 'same page' && dropped === 'down' && raised === 'up',
      `Developer mode on: off, no pull tab (“${tabs0}”) and no rows (“${rows0}”); on, the rows at once (${rows1}) and both pull tabs (${on.tabs}), up, with no reload (${on.same}); a pull drops it (${dropped}) and a tap raises it (${raised})`);

    // ---- Off from another browser tab while it's down: the board shows, the key goes, and so do the pull tabs and rows.
    const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await setShade(p, 'down');
    const key0 = await kept(p);
    await devMode(p2, false);
    await p.waitForFunction(() => !window.__board21.state.settings.devMode, null, { timeout: 3000 }).catch(() => {});
    const off = { st: await rests(p, 'up'), cover: await covered(p), inert: await p.evaluate(() => document.getElementById('desk').inert), key: await kept(p), tabs: await shown(p) };
    await setShade(p, 'up');   // (on a board where it stayed down: up, so Settings opens)
    await openSettings(p, ['advanced']);
    off.rows = await shadeRows(p);
    await p.keyboard.press('Escape');
    ok(key0 === 'down' && off.st === 'up' && !off.cover && !off.inert && off.key === null && off.tabs === '' && !off.rows,
      `down, then Developer mode off in another browser tab: the board shows, the key goes, and so do the pull tabs and rows (${key0}, then ${JSON.stringify(off)})`);

    // ---- Off from another browser tab during a pull held at 60%: the pull ends, and the hand's later moves and lift do
    // nothing.
    await devMode(p2, true);
    await p.waitForFunction(() => Array.from(document.querySelectorAll('.shade-tab')).filter(b => !b.hidden).length === 2, null, { timeout: 3000 }).catch(() => {});
    const h = await hand(p, cdp, 'left', [[0, .026], [400, .6]], { end: 'hold' });
    const mid = (await state(p)) || {};
    await devMode(p2, false);
    await p.waitForFunction(() => !window.__board21.state.settings.devMode, null, { timeout: 3000 }).catch(() => {});
    const cut = { st: await rests(p, 'up'), pulling: ((await state(p)) || {}).pulling };
    await moveOn(h, 120); await lift(h); await p.waitForTimeout(400);
    const end = { st: ((await state(p)) || {}).resting, at: ((await state(p)) || {}).at, cover: await covered(p), key: await kept(p) };
    ok(mid.pulling === 'left' && mid.at > 0.5 && cut.st === 'up' && !cut.pulling && end.st === 'up' && end.at === 0 && !end.cover && end.key === null,
      `a pull held at 60%, then Developer mode off in another browser tab: the pull ends and the board shows; the hand’s later moves and lift do nothing (${JSON.stringify([mid, cut, end])})`);
    await p2.close();

    // ---- Screen shade off and Black, then Developer mode off: the rows go and the settings stay. On again: the switch
    // reads off, and they're the same.
    await devMode(p, true);
    await choose(p, 'shade-color', 'black'); await choose(p, 'shade');
    const set0 = await settings(p);
    await openSettings(p, ['advanced']);
    await tap(p, '#settings [data-act="devmode"]');
    await p.waitForFunction(() => !document.querySelector('#settings [data-act="shade"]'), null, { timeout: 2000 }).catch(() => {});
    const kept1 = { rows: await shadeRows(p), set: await settings(p) };
    await tap(p, '#settings [data-act="devmode"]');
    await p.waitForFunction(() => !!document.querySelector('#settings [data-act="shade"]'), null, { timeout: 2000 }).catch(() => {});
    const kept2 = { rows: await shadeRows(p), sw: await p.evaluate(() => { const b = document.querySelector('#settings [data-act="shade"]'); return b ? b.getAttribute('aria-checked') : null; }), set: await settings(p) };
    await p.keyboard.press('Escape');
    ok(set0 === 'off,black,gentle' && !kept1.rows && kept1.set === set0 && kept2.rows === 'shade' && kept2.sw === 'false' && kept2.set === set0,
      `Screen shade off and Black (${set0}); Developer mode off: the rows go and the settings stay (${JSON.stringify(kept1)}); on again, the switch reads off (${JSON.stringify(kept2)})`);
    noErrors(errors);
    await ctx.close();
  }]
  ];
};
