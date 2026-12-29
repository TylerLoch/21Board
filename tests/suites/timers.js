// The Timer, the Stopwatch, the Task Timer, and the Traffic Light.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, OUT, ok, freeBoard, openSettings, addWin, addNote, noteOf, hear, heard, eventually, release, boardUp, contrast, rgbOf, setLanguage,
    wordsOf, pictureCards, leftovers, CLOCK, setClock, BASE, hexOf, mixOf, hslOf, hueGap, setTheme, setCornerClock, lockBoard, unlockBoard, frameNamed, contentOf, RING_SPY, ttIn, ttUp, TT_RWC, ttPlan, ttRun
  } = T;
  // The Task Timer's suites: its frame, its content as the board keeps it, content set as another tab would set it (no
  // check waits on the clock), and where things are on screen. Its schedules are in tests/lib.js (ttPlan, ttRun).
  const ttFrame = (p, ik) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
  const ttSaved = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
  const ttPut = (p, ik, data) => p.evaluate(([ik, d]) => window.__board21.state.wins.get(ik).post('data', { data: d, reason: 'remote' }), [ik, data]);
  // Elements in the window (sel), as boxes on the board's screen.
  const ttRects = (p, ik, sel) => p.evaluate(([ik, sel]) => {
    const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth;
    return Array.from(f.contentDocument.querySelectorAll(sel), e => e.getBoundingClientRect()).filter(b => b.width && b.height).map(b => ({ x: r.left + b.left * k, y: r.top + b.top * k, w: b.width * k, h: b.height * k }));
  }, [ik, sel]);
  // A point on the board's screen in slice i of the pie, r of the way out from the middle circle (or the middle) to its edge.
  const ttSlice = async (p, ik, i, r = 0.6) => {
    const at = await ttIn(p, ik, ([i, r]) => {
      const s = document.getElementById('pie');
      if (!s) return { x: innerWidth / 2, y: innerHeight / 2 };
      const b = s.getBoundingClientRect(), d = k => parseFloat(s.getAttribute('data-' + k)) || 0;
      const sum = state.tasks.reduce((a, t) => a + t.minutes, 0), total = state.totalMode === 'custom' ? Math.max(sum, state.totalMinutes) : sum;
      let a = state.tasks[i].minutes / total * Math.PI;
      state.tasks.slice(0, i).forEach(t => { a += t.minutes / total * 2 * Math.PI; });
      const t = d('hole') + (d('r') - d('hole')) * r;
      return { x: b.left + d('cx') + Math.sin(a) * t, y: b.top + d('cy') - Math.cos(a) * t };
    }, [i, r]);
    return p.evaluate(([ik, at]) => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth; return { x: r.left + at.x * k, y: r.top + at.y * k }; }, [ik, at]);
  };
  // In the open editor, as a teacher does: a typed activity (Add activity, unless its sheet is open, then Type a name),
  // and Delete on row i (its ⋯, then Delete).
  const ttTyped = async f => { await f.locator('#view-edit:not(.hidden)').waitFor(); if (!await f.locator('#sheet:not(.hidden)').count()) await f.locator('.editor-footer button.primary').click(); await f.locator('#sheet-type').click(); };
  // The board's emoji picker with nothing in its search, on School: it opens on Recent once a pick was made.
  const ttSchool = async page => {
    await page.locator('#emoji-sheet .b21ep-clear').click();
    await page.locator('#emoji-sheet .b21ep-tab[data-tab="school"]').click();
    await page.locator('#emoji-sheet .b21ep-tab[data-tab="school"][aria-selected="true"]').waitFor();
  };
  const ttDelete = async (f, i) => { await f.locator('#tasks-list .task-card').nth(i).locator('.btn-more').click(); await f.locator('#row-menu [data-act="delete"]').click(); };
  const ttMenu = (p, ik) => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => i.label + (i.disabled ? ' (off)' : '')).join(' | '), ik);
  const ttTitle = (p, ik) => p.locator(`.win[data-ikey="${ik}"] .win-label .sub`).textContent();
  // A row of the window's menu, tapped as a teacher does. False when it has no such row.
  const ttChoose = async (p, ik, id) => {
    await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForSelector('#menu.open');
    const it = p.locator(`#menu [data-id="${id}"]`);
    if (!await it.count()) { await p.keyboard.press('Escape'); return false; }
    await it.click(); return true;
  };
  // Keep going off, for the checks that wait at time's up: it's on at first. From the window's menu, or from the editor's
  // checkbox while the editor is open. A menu that stays open after its row closes with Escape.
  const ttStop = async (p, ik) => {
    if (await ttFrame(p, ik).locator('#view-edit:not(.hidden)').count()) await ttFrame(p, ik).locator('label.keep').click();
    else if (await ttChoose(p, ik, 'autoNext') && await p.locator('#menu.open').count()) await p.keyboard.press('Escape');
    ok(await eventually(() => p.evaluate(ik => (window.__board21.state.conf.get(ik) || {}).autoNext === false, ik)), '(Keep going off: time’s up waits for Start)');
  };
  const meets = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  // Six activities, as the brief's scenes: five of 12 minutes and Clean up at 3, in the calm colors. Running: Writing with
  // 09:12 left, two done.
  const TT_SIX = [['📖', 'Reading', 12, '#4f8ef7'], ['👥', 'Small group', 12, '#14b8a6'], ['✏️', 'Writing', 12, '#a78bfa'], ['👫', 'Partner work', 12, '#34d399'], ['🔢', 'Math', 12, '#38bdf8'], ['🧹', 'Clean up', 3, '#f472b6']];
  const ttSix = (o = {}) => ttRun(552000, 2, TT_SIX, o);
  // The test's own geometry, in px from the pie's middle (y down, angles from 12 o'clock, clockwise). inCircle: the largest
  // circle inside a slice (radius R, middle circle H, a0 to a1), by a grid along its middle line, then refined. boxRoom: how
  // far a square box ({ x, y, b }: its middle and side) stays inside the slice, to the pie's edge, the middle circle, and
  // both straight edges. boxIn: at least m. edgeRoom: to the pie's edge and the middle circle alone; sideRoom: to the straight
  // edges alone, under 0 past them. offLine: how far its middle is from the slice's middle line.
  const inCircle = (R, H, a0, a1) => {
    const th = a1 - a0, mid = (a0 + a1) / 2, room = t => Math.min(R - t, H ? t - H : Infinity, th < Math.PI ? t * Math.sin(th / 2) : t);
    let best = H, lo = H, hi = R;
    for (let k = 0; k < 5; k++) { const step = (hi - lo) / 40; for (let t = lo; t <= hi + 1e-9; t += step) if (room(t) > room(best)) best = t; lo = Math.max(H, best - step); hi = Math.min(R, best + step); }
    return { x: best * Math.sin(mid), y: -best * Math.cos(mid), rho: room(best) };
  };
  const boxRoom = (bx, R, H, a0, a1) => {
    const h = bx.b / 2, cs = [[bx.x - h, bx.y - h], [bx.x + h, bx.y - h], [bx.x + h, bx.y + h], [bx.x - h, bx.y + h]];
    let r = Math.min(...cs.map(([x, y]) => R - Math.hypot(x, y)));
    if (H) r = Math.min(r, Math.hypot(Math.max(Math.abs(bx.x) - h, 0), Math.max(Math.abs(bx.y) - h, 0)) - H);
    if (a1 - a0 <= Math.PI) for (const [a, s] of [[a0, 1], [a1, -1]]) r = Math.min(r, ...cs.map(([x, y]) => s * (x * Math.cos(a) + y * Math.sin(a))));
    return r;
  };
  const boxIn = (bx, R, H, a0, a1, m) => boxRoom(bx, R, H, a0, a1) >= m - 0.5;
  const edgeRoom = (bx, R, H) => boxRoom(bx, R, H, 0, 2 * Math.PI), sideRoom = (bx, a0, a1) => boxRoom(bx, Infinity, 0, a0, a1);
  const offLine = (bx, a0, a1) => Math.abs(bx.x * Math.cos((a0 + a1) / 2) + bx.y * Math.sin((a0 + a1) / 2));
  const boxGap = (a, b) => Math.hypot(Math.max(0, Math.abs(a.x - b.x) - (a.b + b.b) / 2), Math.max(0, Math.abs(a.y - b.y) - (a.b + b.b) / 2));
  // The pie as drawn (#pie), in its own px (CSS px), from its middle: R, the middle circle H, whether they match the slices'
  // drawn box (1 px), and each slice's angles (from the content's minutes and Fixed time), its picture and ✓ boxes from
  // their data (found by the slice's data-i, as they draw above every slice), its pop, and whether its picture is drawn
  // where its data says (0.5 px).
  const ttPie = async (p, ik) => {
    const d = await ttIn(p, ik, () => ({ tasks: state.tasks.map(t => ({ minutes: t.minutes })), totalMode: state.totalMode, totalMinutes: state.totalMinutes }));
    const sum = d.tasks.reduce((a, t) => a + t.minutes, 0), total = d.totalMode === 'custom' ? Math.max(sum, d.totalMinutes) : sum;
    const pie = await ttIn(p, ik, () => {
      const svg = document.getElementById('pie'), num = (e, k) => parseFloat(e.getAttribute('data-' + k)), zoom = (Board21.context.window || {}).zoom || 1;
      if (!svg) return { cx: 0, cy: 0, R: 0, H: 0, drawn: false, box: [], slices: [], zoom };
      const cx = num(svg, 'cx'), cy = num(svg, 'cy'), R = num(svg, 'r');
      const u = [Infinity, Infinity, -Infinity, -Infinity];
      for (const e of svg.querySelectorAll('g.slice path:not(.tick):not(.outline), .spare')) { const b = e.getBBox(); u[0] = Math.min(u[0], b.x); u[1] = Math.min(u[1], b.y); u[2] = Math.max(u[2], b.x + b.width); u[3] = Math.max(u[3], b.y + b.height); }
      const at = (e, dx = 0, dy = 0) => e && { x: num(e, 'cx') - cx + dx, y: num(e, 'cy') - cy + dy, b: num(e, 'box') };
      const slices = Array.from(svg.querySelectorAll('g.slice'), g => {
        const m = g.transform.baseVal.consolidate(), pop = m ? [m.matrix.e, m.matrix.f] : [0, 0], t = svg.querySelector(`[data-i="${g.dataset.i}"] text.pic`);
        const fs = t && parseFloat(t.getAttribute('font-size')), pic = at(t);
        const placed = !t || (Math.abs(+t.getAttribute('x') - num(t, 'cx')) <= 0.5 && Math.abs(+t.getAttribute('y') + 0.035 * fs - num(t, 'cy')) <= 0.5 && Math.abs(fs * 1.15 - num(t, 'box')) <= 0.5);
        return { i: +g.dataset.i, now: g.classList.contains('now'), outline: !!g.querySelector('.outline'), pop, pic, tick: at(svg.querySelector(`[data-i="${g.dataset.i}"] path.tick`)), placed };
      });
      return { cx, cy, R, H: num(svg, 'hole') || 0, drawn: [cx - R, cy - R, cx + R, cy + R].every((v, i) => Math.abs(v - u[i]) <= 1), box: u.map(Math.round), slices, zoom };
    });
    const at = i => d.tasks.slice(0, i).reduce((a, t) => a + t.minutes / total * 2 * Math.PI, 0);
    for (const s of pie.slices) Object.assign(s, { a0: at(s.i), a1: at(s.i + 1), minutes: d.tasks[s.i].minutes });
    pie.slices.sort((x, y) => x.i - y.i);
    return pie;
  };
  return [
  ['Timer sounds', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('timer')); await page.waitForTimeout(1200);
    const timer = page.frameLocator('.win[data-ikey="timer:1"] iframe');
    // Count notes played by wrapping the iframe's AudioContext.
    await timer.locator('html').evaluate(() => {
      const Real = window.AudioContext || window.webkitAudioContext;
      window.__notes = 0;
      window.AudioContext = function () { const c = new Real(); const mk = c.createOscillator.bind(c); c.createOscillator = () => { window.__notes++; return mk(); }; return c; };
    });
    const soundMenu = async () => { await page.click('.win[data-ikey="timer:1"] .win-label'); await page.waitForTimeout(200); await page.click('#menu [data-act="sub"][data-sub="sound"]'); await page.waitForSelector('#menu-sub.open'); };
    await soundMenu();
    const labels = await page.locator('#menu-sub [data-act="widget"]').allTextContents();
    ok(['Beep', 'Chime', 'Bell', 'Marimba', 'Gentle', 'Alarm', 'No sound'].every(l => labels.some(x => x.includes(l))), 'Sound in the window menu offers several alarm sounds');
    await page.click('#menu-sub [data-id="sound:marimba"]'); await page.waitForTimeout(400);
    ok(await timer.locator('html').evaluate(() => window.__notes) === 4, 'picking a sound plays a preview');
    ok(await page.evaluate(() => window.__board21.state.conf.get('timer:1').sound) === 'marimba', 'the chosen sound is saved for this timer');
    // A timer saved before this change (sound: false) stays silent; sound: true is the old beep.
    await page.evaluate(() => { const s = window.__board21.state; s.conf.set('timer:1', { sound: false }); s.wins.get('timer:1').post('config', { config: { sound: false } }); });
    await page.waitForTimeout(300);
    await soundMenu();
    ok((await page.locator('#menu-sub [data-id="sound:off"]').getAttribute('aria-checked')) === 'true', 'older timers with sound turned off stay silent');
    await page.keyboard.press('Escape');
    // The timer ending plays the chosen sound.
    await page.evaluate(() => window.__board21.state.wins.get('timer:1').post('config', { config: { sound: 'chime' } }));
    await timer.locator('html').evaluate(() => { window.__notes = 0; });
    await timer.locator('#chips button[data-min="1"]').click();
    await page.evaluate(() => { const s = window.__board21.state; s.wins.get('timer:1').post('data', { data: { duration: 60000, remaining: 60000, endsAt: Date.now() + 300 }, reason: 'remote' }); });
    await page.waitForTimeout(1200);
    const chimes = await timer.locator('html').evaluate(() => window.__notes);
    ok(chimes >= 2 && chimes % 2 === 0, `when the timer ends it plays the chosen sound (${chimes} notes of Chime’s 2)`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- The alarm when 21Board isn't the tab or window on screen, and with several copies open.
    // Every AudioContext a page makes is noted: its state when made and since, and how far ahead each note was set.
    const SPY = () => {
      const Real = window.AudioContext;
      window.__audio = [];
      window.AudioContext = function () {
        const c = new Real(), rec = { ctx: c, states: [c.state], ahead: [] };
        window.__audio.push(rec);
        console.log('audio made ' + c.state);
        c.addEventListener('statechange', () => { rec.states.push(c.state); console.log('audio ' + c.state); });
        const mk = c.createOscillator.bind(c);
        c.createOscillator = () => { const o = mk(), start = o.start.bind(o); o.start = at => { rec.ahead.push(Math.round((at - c.currentTime) * 10) / 10); return start(at); }; return o; };
        return c;
      };
      // (This headless browser never hides a page, so a test says when the timer's page is behind another tab.)
      Object.defineProperty(document, 'visibilityState', { get: () => (window.__hidden ? 'hidden' : 'visible') });
    };
    const ctx2 = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx2.addInitScript(SPY);
    const A = await ctx2.newPage(); A.on('pageerror', e => errors.push(e.message));
    await A.goto(BASE); await boardUp(A); await freeBoard(A);
    await A.evaluate(() => window.__board21.openWidget('timer'));
    const tA = A.frameLocator('.win[data-ikey="timer:1"] iframe');
    await tA.locator('#chips button[data-min="1"]').click();
    const audio = f => f.locator('html').evaluate(() => (window.__audio || []).map(r => ({ state: r.ctx.state, ahead: r.ahead })));
    const ends = (page, ms) => page.evaluate(ms => window.__board21.state.wins.get('timer:1').post('data', { data: { duration: 60000, remaining: 60000, endsAt: Date.now() + ms }, reason: 'remote' }), ms);
    ok((await audio(tA)).length === 0, 'no sound is prepared before Start');
    await tA.locator('#go').click();
    let au = await audio(tA);
    ok(au.length === 1 && au[0].state === 'running' && au[0].ahead.filter(a => a < 61).length === 3 && Math.min(...au[0].ahead) > 59 && au[0].ahead[0] <= 60, `tapping Start gets the sound ready and sets the alarm for the end of the countdown (its first notes ${au[0] && au[0].ahead.slice(0, 3).join(', ')} s ahead)`);
    await tA.locator('#go').click();   // Pause
    ok(await eventually(async () => (await audio(tA))[0].state === 'closed', 3000), 'pausing calls the alarm off');
    await tA.locator('#go').click();   // Start again
    // A second copy of the board, and the first one goes behind another tab; the countdown ends 1.5 s from now.
    const B = await ctx2.newPage(); B.on('pageerror', e => errors.push(e.message));
    await B.goto(BASE); await boardUp(B);
    const tB = B.frameLocator('.win[data-ikey="timer:1"] iframe');
    await tB.locator('#go').waitFor();
    await tA.locator('html').evaluate(() => { window.__hidden = true; });
    await ends(A, 1500); await ends(B, 1500);
    ok(await eventually(async () => await tA.locator('body.done').count() === 1 && (await audio(tA)).length === 2), 'the countdown ends while 21Board is behind another tab');
    au = await audio(tA);
    const soon = au.length === 2 ? au[1].ahead.filter(a => a < 3) : [];
    ok(au.length === 2 && soon.length === 3 && soon[0] > 0.8 && soon[0] <= 1.5, `its alarm had been set ahead for that moment (its first notes ${soon.join(', ')} s ahead)`);
    ok((await audio(tB)).length === 0 && await tB.locator('body.done').count() === 1, 'the other copy shows Time’s up! too, and leaves the ringing to the copy where Start was tapped');
    await ctx2.close();

    // The page was loaded again while the timer ran, and nobody has tapped it since: the browser lets it make
    // no sound, so the alarm rings at the first tap.
    const ctx3 = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await ctx3.addInitScript(SPY);
    const C = await ctx3.newPage(); C.on('pageerror', e => errors.push(e.message));
    const said = [], hear = text => new Promise(res => { const look = () => (said.includes(text) ? res(true) : setTimeout(look, 100)); look(); setTimeout(() => res(false), 15000); });
    C.on('console', m => said.push(m.text()));
    await C.goto(BASE); await boardUp(C); await freeBoard(C);
    await C.evaluate(() => window.__board21.openWidget('timer'));
    const tC = C.frameLocator('.win[data-ikey="timer:1"] iframe');
    await tC.locator('#chips button[data-min="1"]').click();
    await tC.locator('html').evaluate(() => Board21.save({ duration: 60000, remaining: 60000, endsAt: Date.now() + 5000 }));
    said.length = 0;
    await C.reload();   // (from here on the test only listens, until its tap: looking into the page would count as a tap)
    const made = await hear('audio made suspended');
    await new Promise(r => setTimeout(r, 500));
    ok(made && !said.includes('audio running'), 'after the page is loaded again, the alarm can’t sound until the page is tapped');
    await C.mouse.click(900, 600);   // anywhere on the board
    ok(await hear('audio running'), 'and it rings at the first tap');
    await C.waitForTimeout(800);
    const rings = () => C.frameLocator('.win[data-ikey="timer:1"] iframe').locator('html').evaluate(() => !!alarm && !!audio && audio.state === 'running');
    const woke = await rings();
    await C.mouse.click(900, 600);
    ok(woke && await eventually(async () => !(await rings()), 2000), 'and that tap doesn’t stop it, but the next one on the board does');
    au = await audio(C.frameLocator('.win[data-ikey="timer:1"] iframe'));
    ok(au.length === 1 && au[0].ahead.filter(a => a < 1).length === 3, `once (${au.length} alarm, first ${au[0] && au[0].ahead.filter(a => a < 1).length} notes)`);
    await ctx3.close();
    // Left unheard for more than a minute, it's over: a tap then makes no sound. (A page beside the board moves its clock,
    // as a look into the board would count as a tap.)
    const over = [];
    for (const id of ['timer', 'task-timer']) {
      const ctx4 = await browser.newContext({ viewport: { width: 1200, height: 800 } });
      await ctx4.addInitScript(SPY); await ctx4.addInitScript(CLOCK);
      const D = await ctx4.newPage(), beside = await ctx4.newPage(), log = []; D.on('pageerror', e => errors.push(e.message)); D.on('console', m => log.push(m.text()));
      await D.goto(BASE); await boardUp(D);
      const ik = await addWin(D, id);
      await ttIn(D, ik, d => Board21.save(d), id === 'timer' ? { duration: 60000, remaining: 60000, endsAt: Date.now() + 5000 } : ttRun(5000, 2));
      await beside.goto(BASE + 'widgets/timer/words.js');
      log.length = 0;
      await D.reload();
      const waits = await eventually(async () => log.includes('audio made suspended'), 15000);
      await setClock(beside, 120000); await new Promise(r => setTimeout(r, 1000));   // (its next ticks see the time)
      await D.mouse.click(900, 600); await new Promise(r => setTimeout(r, 1000));   // (it would ring in this time)
      over.push(waits && !log.includes('audio running') && await ttIn(D, ik, () => !audio && document.body.innerText.length > 0));
      await ctx4.close();
    }
    ok(over.every(Boolean), `two minutes after its end, a tap rings neither the Timer nor the Task Timer (${over.join()})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Task Timer: schedule, reload, two tabs, the alarm, a crafted file', async (browser) => {
    const errors = [];
    // Every AudioContext the widget makes is noted, with how far ahead (s) each oscillator was started.
    const SPY = () => {
      const Real = window.AudioContext;
      window.__audio = [];
      window.AudioContext = function () {
        const c = new Real(), rec = { ctx: c, ahead: [] };
        window.__audio.push(rec);
        const mk = c.createOscillator.bind(c);
        c.createOscillator = () => { const o = mk(), start = o.start.bind(o); o.start = at => { rec.ahead.push(Math.round((at - c.currentTime) * 10) / 10); return start(at); }; return o; };
        return c;
      };
    };
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(SPY);
    const A = await ctx.newPage(); A.on('pageerror', e => errors.push(e.message));
    await A.goto(BASE); await boardUp(A); await freeBoard(A);
    await A.evaluate(() => window.__board21.openWidget('task-timer'));
    const tt = page => page.frameLocator('.win[data-ikey="task-timer:1"] iframe');
    const started = f => f.locator('html').evaluate(() => typeof lastTickSecs !== 'undefined' && lastTickSecs !== null);   // (its first tick has run)
    const look = f => f.locator('html').evaluate(() => { const n = document.querySelector('#names .name-tile.now .name'), pie = document.getElementById('pie');
      return { name: n ? n.textContent : '', time: document.getElementById('clock-task-time').textContent, btn: document.getElementById('btn-playpause').textContent,
        alarm: !!document.querySelector('#times-up:not(.hidden)'), pie: pie ? pie.getAttribute('aria-label') : '' }; });
    const secs = t => +t.split(':')[0] * 60 + +t.split(':')[1];
    const audio = f => f.locator('html').evaluate(() => (window.__audio || []).map(r => ({ state: r.ctx.state, ahead: r.ahead })));
    const saved = page => page.evaluate(() => JSON.stringify(window.__board21.state.data.get('task-timer:1')));
    const fA = tt(A);
    ok(await eventually(() => started(fA)) && await A.evaluate(() => window.__board21.state.wins.get('task-timer:1').connected), 'Task Timer opens and connects');
    await ttStop(A, 'task-timer:1');   // (time's up here waits for Start)
    // A schedule, made in its editor: Reading (1 min), Snack (2 min).
    await ttChoose(A, 'task-timer:1', 'open_edit');
    await ttTyped(fA); await ttTyped(fA);
    await fA.locator('.task-name').nth(0).fill('Reading'); await fA.locator('.task-mins').nth(0).fill('1');
    await fA.locator('.task-name').nth(1).fill('Snack'); await fA.locator('.task-mins').nth(1).fill('2');
    await fA.locator('#view-edit .edit-header button').click();
    // (Done asks for Snack's emoji first, on the board's sheet. ✕ skips it, and the editor closes.)
    await A.locator('#emoji-sheet .b21ep').waitFor(); await A.locator('#emoji-sheet .b21ep-close').click(); await fA.locator('#view-timer:not(.hidden)').waitFor();
    let a = await look(fA);
    ok(/Reading$/.test(a.name) && a.time === '1:00' && a.btn.includes('Start'), `the schedule is made in its editor (${a.name}, ${a.time})`);
    ok(await audio(fA).then(au => au.length === 0), 'no sound is prepared before Start');
    await fA.locator('#btn-playpause').click();
    // (The save reaches the board a moment after the tap: wait for it.)
    ok(await eventually(async () => { const d = JSON.parse(await saved(A)); return d.running === true && Math.abs(d.endsAt - Date.now() - 60000) < 3000 && d.tasks.length === 2; }), 'Start saves when the activity ends (a wall-clock time)');
    let au = await audio(fA);
    let first = au.length ? au[0].ahead.filter(s => s < 61) : [];
    ok(au.length === 1 && au[0].state === 'running' && first.length === 2 && first.every(s => s > 55 && s <= 61), `tapping Start gets the sound ready and sets it for the end of the activity (its first notes ${first.join(', ')} s ahead)`);
    // Loaded again while it runs: it carries on from the saved end time. (Loaded once it shows 0:58, so a start over at
    // its full time would show.)
    let was = '';
    const goneOn = await eventually(async () => secs(was = (await look(fA)).time) <= 58);
    await A.reload(); await boardUp(A);
    ok(await eventually(() => started(fA)), 'it starts again after a reload');
    a = await look(fA);
    const expect = Math.ceil((JSON.parse(await saved(A)).endsAt - Date.now()) / 1000);
    ok(goneOn && a.btn.includes('Pause') && secs(a.time) <= 58 && Math.abs(secs(a.time) - expect) <= 1, `after a reload it is still running and the time has gone on (${was}, then ${a.time})`);
    // A second copy of the board shows the same time, and the copies don't fight.
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push(e.message));
    await B.goto(BASE); await boardUp(B);
    const fB = tt(B);
    ok(await eventually(() => started(fB)), 'it opens in a second copy of the board');
    let b; [a, b] = [await look(fA), await look(fB)];
    ok(a.name === b.name && Math.abs(secs(a.time) - secs(b.time)) <= 1 && b.btn.includes('Pause'), `both copies show the same activity and time (${a.time} / ${b.time})`);
    const before = await saved(A);
    await A.waitForTimeout(1300);   // (over a tick: a copy that saved back would have by now)
    ok(await saved(A) === before && await saved(B) === before, 'while it runs, neither copy saves again (no back and forth)');
    await fB.locator('#btn-playpause').click();   // Pause, in the second copy
    ok(await eventually(async () => (await look(fA)).btn.includes('Start')), 'pausing in one copy pauses the other');
    [a, b] = [await look(fA), await look(fB)];
    ok(a.time === b.time, `and both show the same time left (${a.time} / ${b.time})`);
    // Started again in the first copy; the activity ends 1.5 s from now.
    await fA.locator('#btn-playpause').click();
    const ends = (page, ms) => page.evaluate(ms => { const s = window.__board21.state; s.wins.get('task-timer:1').post('data', { data: Object.assign({}, s.data.get('task-timer:1'), { running: true, endsAt: Date.now() + ms }), reason: 'remote' }); }, ms);
    await ends(A, 1500); await ends(B, 1500);
    ok(await eventually(async () => (await look(fA)).alarm && (await look(fB)).alarm), 'when the activity ends, both copies show time’s up');
    a = await look(fA);
    ok(/^Time’s up\. Next: .*Snack$/.test(a.pie) && a.time === '2:00' && a.btn.includes('Start'), `it says so, with what’s next (${a.pie}; ${a.time}; ${a.btn})`);
    await A.waitForTimeout(1500);   // (the other copy, if it rang too, would start in this time)
    au = await audio(fA);
    const auB = await audio(fB), soon = au.length ? au[0].ahead.filter(s => s < 3) : [];
    ok(au.length === 1 && au[0].state === 'running' && soon.length === 2 && soon[0] > 0.5 && soon[0] <= 1.5, `the sound had been set ahead for that moment in the copy where Start was tapped, and is ringing (${au.map(r => r.state).join(', ')}: its first notes ${soon.join(', ')} s ahead)`);
    ok(auB.length === 0, 'the other copy leaves the ringing to it (one alarm per board)');
    // Start in the other copy: the sound stops, and both go on to the next activity.
    await fB.locator('#btn-playpause').click();
    ok(await eventually(async () => (await audio(fA))[0].state === 'closed'), 'Start in one copy silences the copy that rang');
    // (The tap's stop silences the first copy before Board Sync brings it the change: wait for it.)
    ok(await eventually(async () => { [a, b] = [await look(fA), await look(fB)]; return /Snack$/.test(a.name) && /Snack$/.test(b.name) && !a.alarm && !b.alarm && a.btn.includes('Pause'); }),
      `both go on to the next activity (${a.name} ${a.time} / ${b.name} ${b.time})`);
    await B.close();

    // A file made on purpose: whatever it says the Task Timer saved, nothing becomes markup or runs as script.
    const evil = '"><img src=x onerror="top.document.title=\'PWNED\';document.title=\'PWNED\'"><svg onload="top.document.title=\'PWNED\'">';
    const js = 'javascript:top.document.title=\'PWNED\'';
    const crafted = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Schedule' }, instances: [
      { widgetId: 'task-timer', instance: 1, open: true, z: 1, rect: { x: 20, y: 20, w: 420, h: 520 }, config: { color: evil },
        data: { totalMode: evil, totalMinutes: evil, activeIndex: evil, secondsLeft: evil, running: evil, endsAt: evil, alarm: evil, view: 'edit',
          tasks: [{ emoji: evil, name: evil, minutes: evil, color: evil }, { emoji: js, name: js, minutes: 1e9, color: 'red;background:url(' + js + ')' },
            { emoji: '<b>⭐</b>', name: ['x'], minutes: -5, color: '#12345g' }, 'not a task', null, 7].concat(Array(100).fill({ name: 'x', minutes: 1, color: '#000000' })) } }
    ] };
    fs.writeFileSync(OUT + 'crafted-task-timer.21board', JSON.stringify(crafted));
    await A.setInputFiles('#import-input', OUT + 'crafted-task-timer.21board'); await A.waitForTimeout(300);
    await A.click('#modal .btn:has-text("Replace this page")');   // Replace this page
    ok(await eventually(() => fA.locator('html').evaluate(() => typeof lastTickSecs !== 'undefined' && lastTickSecs !== null && state.tasks.length > 2)), 'a crafted file opens: the Task Timer starts');
    // (The face draws with SVG of its own: a file's <svg> would come with its onload.)
    const marks = () => fA.locator('html').evaluate(() => document.querySelectorAll('img, b, [onerror], [onload], [src^="javascript"], [href^="javascript"]').length + (document.title === 'PWNED' ? 100 : 0));
    a = await look(fA);
    ok(await A.title() !== 'PWNED' && await marks() === 0, `nothing in the file runs as script or becomes markup (page title: ${await A.title()})`);
    ok(a.name === evil.slice(0, 100) && a.time === '5:00' && a.btn.includes('Start') && !a.alarm, `names are shown as plain text (100 characters at most), and the rest falls back to the usual values (${a.time})`);
    ok(await fA.locator('html').evaluate(() => state.tasks.length === 50 && state.tasks.every(t => /^#[0-9a-f]{6}$/i.test(t.color) && Number.isInteger(t.minutes) && t.minutes >= 1 && t.minutes <= 720) && state.view === 'timer'), 'at most 50 activities are kept, each with a #hex colour and 1 to 720 minutes');
    await ttChoose(A, 'task-timer:1', 'open_edit'); await fA.locator('#view-edit:not(.hidden)').waitFor();   // the editor builds a card for each activity
    ok(await marks() === 0 && await A.title() !== 'PWNED', 'the editor shows them without making markup either');
    ok(await fA.locator('.task-name').first().inputValue() === evil.slice(0, 100) && (await fA.locator('.task-card').evaluateAll(els => els.every(e => /^#[0-9a-f]{6}$/.test(e.style.getPropertyValue('--c'))))) && await fA.locator('.btn-emoji-picker').first().textContent() === '⭐',
      'the editor shows the name as typed text, and ordinary colours and emoji');
    await fA.locator('#view-edit .edit-header button').click();

    // ---- A new window: its big button whole in the smallest window, a new or emptied name saved as its emoji alone, and
    // an editor left open kept when the window closes. Then in Русский and Español, every word from the table.
    const ik = await A.evaluate(() => window.__board21.openWidget('task-timer'));
    const f2 = A.frameLocator(`.win[data-ikey="${ik}"] iframe`), names2 = async () => (((await A.evaluate(ik => window.__board21.state.data.get(ik) || null, ik)) || {}).tasks || []).map(t => t.name).join(' | ');
    const ends2 = (page, ik, ms) => page.evaluate(([ik, ms]) => { const s = window.__board21.state; s.wins.get(ik).post('data', { data: Object.assign({}, s.data.get(ik), { running: true, endsAt: Date.now() + ms }), reason: 'remote' }); }, [ik, ms]);
    // (Clear of the first window, and in front: a tap goes to the window on top.)
    const sizeTo = async (w, h) => { await A.evaluate(([k, w, h]) => { window.__board21.setRect(k, { x: 480, y: 40, w, h: h + 40 }); window.__board21.focusWin(k); }, [ik, w, h]); await A.waitForTimeout(600); };
    // An element's words, and whether they are whole and inside the window.
    const shows = sel => f2.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(); return { text: e.textContent, icon: !!e.querySelector('svg'), whole: e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1,
      inside: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, size: innerWidth + ' × ' + innerHeight }; });
    const editor = async () => { await ttChoose(A, ik, 'open_edit'); await A.waitForTimeout(300); }, done = async () => { await f2.locator('#view-edit .edit-header button').click(); await A.waitForTimeout(300); };
    ok(await eventually(() => started(f2)), `a new Task Timer opens (${ik})`);
    await sizeTo(300, 350);
    let big = await shows('#btn-playpause');
    ok(big.text === 'Add activity' && big.icon && big.whole && big.inside, `${big.size}: the big button reads “${big.text}” after a + icon, whole and inside the window (${JSON.stringify(big)})`);
    await sizeTo(420, 480);
    await editor();
    await ttTyped(f2);
    const box = await f2.locator('.task-name').first().evaluate(e => ({ value: e.value, hint: e.placeholder }));
    await done();
    ok(box.value === '' && box.hint === 'Activity name' && await eventually(async () => await names2() === '✨'), `a new activity's name box starts empty, with its hint, and is saved as its emoji alone (${JSON.stringify(box)}; ${await names2()})`);
    await editor();
    await f2.locator('.task-name').first().fill('Reading');
    await A.evaluate(ik => window.__board21.closeWin(ik), ik); await A.waitForTimeout(500);
    await A.evaluate(() => window.__board21.openWidget('task-timer'));
    ok(await eventually(() => started(f2)) && await eventually(async () => await names2() === '✨ Reading'), `closed with its editor open, it keeps what was typed (${await names2()})`);
    // Русский, at 300 × 350: an emptied name and a new one are saved as their emoji alone, and Add activity is whole.
    const RU = wordsOf('task-timer', 'ru');
    ok(await setLanguage(A, ik, 'ru') && await eventually(() => started(f2)), 'it switches to Русский from its menu');
    await sizeTo(300, 350);
    await editor();
    await f2.locator('.task-name').first().fill('');
    await ttTyped(f2);
    const box2 = await f2.locator('.task-name').nth(1).evaluate(e => ({ value: e.value, hint: e.placeholder }));
    for (const i of [0, 1]) await f2.locator('.task-mins').nth(i).fill('1');
    await done();
    ok(box2.value === '' && box2.hint === RU.t('card.name') && await eventually(async () => await names2() === '✨ | ✨'), `Русский: the new box starts empty with “${box2.hint}”, and both names are saved as their emoji (${await names2()})`);
    await editor();
    const add = await shows('.editor-footer button.primary');
    ok(add.text.includes(RU.t('add')) && add.whole && add.inside, `${add.size}: “${add.text}” is whole and inside the window (${JSON.stringify(add)})`);
    await done();
    // The sweep: the editor with Fixed time. Then an activity's picture opens the board's emoji sheet, in Русский.
    const swept = [], sweep = async (what, allow = []) => swept.push(...(await leftovers(A, ik, { allow, cut: true })).map(x => `${what}: ${x}`));
    await sizeTo(420, 480);
    await editor();
    await f2.locator('#btn-mode-custom').click(); await A.waitForTimeout(200);
    await sweep('the editor, Fixed time');
    const COMMON = require(path.join(ROOT, 'tools', 'words.js')).loadRegion(fs.readFileSync(path.join(ROOT, 'sdk', 'board21.js'), 'utf8')).COMMON_WORDS.window;
    await f2.locator('.btn-emoji-picker').first().click(); await A.locator('#emoji-sheet .b21ep').waitFor({ timeout: 5000 }).catch(() => {}); await A.waitForTimeout(300);
    const ruTabs = (await A.locator('#emoji-sheet .b21ep-tab').allTextContents()).map(t => t.trim()), ruHint = await A.locator('#emoji-sheet .b21ep-search input').getAttribute('placeholder').catch(() => null);
    await A.keyboard.press('Escape'); await A.waitForTimeout(300);
    ok(ruTabs.join() === ['recent', 'mine', 'school', 'faces', 'nature', 'food', 'places', 'play', 'objects', 'symbols'].map(k => COMMON['b21.emoji.tab.' + k].ru).join() && ruHint === COMMON['b21.emoji.search'].ru && !(await A.locator('#emoji-sheet').count()),
      `Русский: an activity’s picture opens the board’s emoji sheet in the window’s language, and Escape closes it (${ruTabs.join(', ')}; ${ruHint})`);
    await f2.locator('#btn-mode-sum').click();
    await done();
    // Time's up, at 300 × 350 and 420 × 480: every word whole, the name left empty shown in Russian. (Keep going off: it
    // waits for Start.)
    await ttStop(A, ik);
    await sizeTo(300, 350);
    await f2.locator('#btn-playpause').click();
    await ends2(A, ik, 1500);
    ok(await eventually(() => f2.locator('html').evaluate(() => !!document.querySelector('#times-up:not(.hidden)'))), 'Русский: time’s up');
    big = await shows('#btn-playpause');
    const cutTT = await f2.locator('html').evaluate(() => Board21.__audit().cut);
    ok(big.text.replace(/\s+/g, ' ').trim() === RU.t('b21.start') && big.whole && big.inside && !cutTT.length, `${big.size}: the big button reads “${big.text}”, whole and inside the window, and nothing is cut off (${JSON.stringify({ big, cut: cutTT })})`);
    await sizeTo(420, 480);
    big = await shows('#btn-playpause');
    ok(big.icon && big.text.replace(/\s+/g, ' ').trim() === RU.t('b21.start') && big.whole, `${big.size}: the big button keeps its icon, whole (${JSON.stringify(big)})`);
    await editor();
    await ttDelete(f2, 1);
    await done();
    await sweep('one activity, paused');
    await f2.locator('#btn-playpause').click(); await A.waitForTimeout(300);
    await sweep('one activity, running');
    ok(!swept.length, `Русский, the editor, and one activity paused and running: no English left, no word missing, nothing cut off (${swept.join(' | ') || 'clean'})`);
    // Español: the word for a name left empty is never cut.
    const ES = wordsOf('task-timer', 'es');
    ok(await setLanguage(A, ik, 'es') && await eventually(() => started(f2)), 'it switches to Español from its menu');
    await sizeTo(300, 350);
    await ends2(A, ik, 60000);
    ok(await eventually(() => f2.locator('html').evaluate(() => state.running)), 'Español: it runs');
    const word = await f2.locator('#names .name-tile.now .name').evaluate(e => ({ text: e.textContent, translate: e.getAttribute('translate'), whole: [e, ...e.children].every(x => x.scrollWidth <= x.clientWidth + 1) && e.scrollHeight <= e.clientHeight + 1 }));
    const tile = await shows('#names .name-tile.now');
    ok(word.text === ES.t('card.fallback') && word.translate === null && word.whole && tile.inside, `${tile.size}: “${word.text}”, its word for a name left empty, whole on the current name, inside the window (${JSON.stringify({ word, tile })})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer: a longer activity gets its full time, and edits save as you type while it runs', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const ik = await addWin(page, 'task-timer');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 60, w: 420, h: 520 }), ik);
    const f = ttFrame(page, ik), saved = () => ttSaved(page, ik), put = d => ttPut(page, ik, d), up = () => ttUp(page, ik);
    const editor = async () => { await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor(); };
    const done = async () => { await f.locator('#view-edit .edit-header button').click(); await f.locator('#view-timer:not(.hidden)').waitFor(); };
    const left = d => (d.running ? (d.endsAt - Date.now()) / 1000 : d.secondsLeft);   // seconds left in saved content
    const RWC30 = [['📚', 'Reading', 30, '#ff5e57']].concat(TT_RWC.slice(1));
    let d;
    ok(await up(), '(the Task Timer starts)');

    // 1. A new activity set to 30 minutes gets 30:00, saved before Done.
    await editor();
    await ttTyped(f);
    await f.locator('.task-mins').first().fill('30');
    ok(await eventually(async () => { d = await saved(); return !!d && d.tasks.length === 1 && d.tasks[0].minutes === 30 && d.secondsLeft === 1800; }, 2000),
      `a new activity set to 30 minutes is saved with 30:00 left, with no Done (${JSON.stringify(d && { minutes: d.tasks.map(t => t.minutes), secondsLeft: d.secondsLeft })})`);
    await done();
    const face = await ttIn(page, ik, () => document.getElementById('clock-task-time').textContent);
    ok(face === '30:00', `after Done it shows 30:00 (${face})`);

    // 2. Opening the editor keeps it running.
    await f.locator('#btn-playpause').click();
    ok(await eventually(async () => (d = await saved()).running === true), '(Start)');
    const ends2 = d.endsAt;
    await editor(); await page.waitForTimeout(500);
    d = await saved();
    ok(d.running === true && d.endsAt === ends2, `opening the editor keeps it running, with the same end time saved (${d.running}, ${d.endsAt - ends2} ms)`);
    await done();

    // 3. Reading 30, 5 minutes used, set to 35: 30 minutes left.
    await put(ttRun(25 * 60000, 0, RWC30));
    await editor();
    await f.locator('.task-mins').first().fill('35');
    ok(await eventually(async () => { d = await saved(); return d.tasks.length === 3 && d.tasks[0].minutes === 35 && d.running && Math.abs(left(d) - 1800) <= 2; }, 2000),
      `Reading 30 with 5 minutes used, set to 35: 30:00 left, still running (${d && Math.round(left(d))} s, ${d && d.running})`);

    // 4. "1" on the way to "10": it never ends, and the time used stays used.
    await ttIn(page, ik, () => { window.__rang = false; clearInterval(window.__watch); window.__watch = setInterval(() => { if (state.alarm) window.__rang = true; }, 50); });
    await f.locator('.task-mins').first().fill('1');
    ok(await eventually(async () => { d = await saved(); return d.tasks[0].minutes === 1 && d.running && Math.abs(left(d) - 60) <= 2; }, 2000), `typed “1”: 1:00 left, still running (${d && Math.round(left(d))} s)`);
    await page.waitForTimeout(600);
    await f.locator('.task-mins').first().fill('10');
    ok(await eventually(async () => { d = await saved(); return d.tasks[0].minutes === 10 && d.running && Math.abs(left(d) - 300) <= 2; }, 2000), `then “10”: 5:00 left, the 5 minutes used kept (${d && Math.round(left(d))} s)`);
    ok(!await ttIn(page, ik, () => window.__rang) && !d.alarm, 'no alarm at any point');

    // 5. A name is saved with no Done: the board reloaded right after it keeps it.
    await f.locator('.task-name').first().fill('Reading aloud');
    await page.waitForTimeout(100);
    await page.reload(); await boardUp(page);
    const nowName = () => ttIn(page, ik, () => { const n = document.querySelector('#names .name-tile.now .name'); return n ? n.textContent : ''; });
    ok(await up() && await eventually(async () => /Reading aloud$/.test(await nowName())), `a name typed, and the board reloaded 100 ms later: it shows the name (${await nowName()})`);

    // 6. Time left typed is saved once: a name typed after it keeps the same end time.
    await editor();
    await f.locator('.task-left-mins').fill('8');
    ok(await eventually(async () => { d = await saved(); return d.running && Math.abs(left(d) - 480) <= 2; }, 2000), `Time left typed “8”: 8:00 left, saved (${d && Math.round(left(d))} s)`);
    const ends6 = d.endsAt;
    await f.locator('.task-name').first().fill('Reading');
    ok(await eventually(async () => (d = await saved()).tasks[0].name === '📚 Reading', 1000) && d.endsAt === ends6, `a name typed while it runs saves the same end time (${d.endsAt - ends6} ms)`);

    // 7. An empty Time and Time left 0 save nothing. Done keeps the saved values.
    await f.locator('.task-mins').first().fill('');
    await page.waitForTimeout(600);
    ok((d = await saved()).tasks[0].minutes === 10, `Time emptied: its 10 minutes stay saved (${d.tasks[0].minutes})`);
    await f.locator('.task-left-mins').fill('0');
    await page.waitForTimeout(600);
    d = await saved();
    ok(d.endsAt === ends6 && d.running && !d.alarm && !await ttIn(page, ik, () => state.alarm), `Time left “0”: the same end time, and no alarm (${d.endsAt - ends6} ms)`);
    await done();
    d = await saved();
    await editor();
    const box = await f.locator('.task-mins').first().inputValue();
    ok(d.tasks[0].minutes === 10 && d.endsAt === ends6 && d.running && box === '10', `Done keeps the saved values: 10 minutes, the same end time, and the box shows 10 again (${d.tasks[0].minutes}, ${d.endsAt - ends6} ms, “${box}”)`);
    await done();

    // 8. Fixed time 60: "100" on the way to "10" never raises it.
    await put(ttPlan(TT_RWC, { totalMode: 'custom', totalMinutes: 60 }));
    await editor();
    await f.locator('.task-mins').nth(1).fill('100'); await page.waitForTimeout(600);
    await f.locator('.task-mins').nth(1).fill('10');
    ok(await eventually(async () => (d = await saved()).tasks[1].minutes === 10, 2000) && d.totalMode === 'custom' && d.totalMinutes === 60, `Fixed time 60, Writing typed “100” then “10”: Fixed time stays 60 (${d.totalMinutes})`);

    // 9. Another tab renames Writing while Reading's name is typed: both are kept.
    await f.locator('.task-name').first().fill('Story');
    await page.evaluate(ik => { const w = window.__board21.state.wins.get(ik), d = JSON.parse(JSON.stringify(window.__board21.state.data.get(ik))); d.tasks[1].name = '✏️ Journal'; w.post('data', { data: d, reason: 'remote' }); }, ik);
    const kept = await ttIn(page, ik, () => { const n = document.querySelectorAll('.task-name'); return { focus: document.activeElement === n[0], first: n[0].value, caret: n[0].selectionStart, second: n[1].value }; });
    ok(kept.focus && kept.first === 'Story' && kept.caret === 5 && kept.second === 'Journal', `another tab renames Writing while a name is typed: the box keeps its text, caret, and focus, and Writing shows Journal (${JSON.stringify(kept)})`);
    ok(await eventually(async () => { d = await saved(); return d.tasks[0].name === '📚 Story' && d.tasks[1].name === '✏️ Journal'; }, 2000), `then both are saved (${d.tasks.map(t => t.name).join(', ')})`);
    await done();
    // Another tab deletes Reading while Clean up's name is typed: the name goes to Clean up, wherever it is now.
    const RWCA = TT_RWC.concat([['🎨', 'Art', 10, '#4bcffa']]);
    await put(ttPlan(RWCA));
    await editor();
    await f.locator('.task-name').nth(2).fill('Tidy');
    await put(ttPlan(RWCA.slice(1)));
    const focused = () => ttIn(page, ik, () => { const a = document.activeElement; return { box: a.classList.contains('task-name') && a.closest('.task-card').dataset.index, value: a.value, caret: a.selectionStart }; });
    let moved;
    ok(await eventually(async () => { moved = await focused(); d = await saved(); return d.tasks.map(t => t.name).join() === '✏️ Writing,🧹 Tidy,🎨 Art' && moved.box === '1' && moved.value === 'Tidy' && moved.caret === 4; }, 2000),
      `another tab deletes Reading while Clean up's name is typed: Clean up is renamed, Art keeps its name, and the box keeps its text, caret, and focus (${d.tasks.map(t => t.name).join(', ')}; ${JSON.stringify(moved)})`);
    await done();

    // 10. ✕ on Clean up while Reading runs: Reading keeps its time.
    await put(ttRun(12 * 60000));
    await editor();
    const ends10 = await ttIn(page, ik, () => state.endsAt);
    await ttDelete(f, 2);
    ok(await eventually(async () => (d = await saved()).tasks.length === 2, 2000) && d.activeIndex === 0 && d.running && Math.abs(d.endsAt - ends10) <= 1000,
      `✕ on Clean up while Reading runs: Reading stays, with the same time left (${d.activeIndex}, ${d.endsAt - ends10} ms)`);

    // 11. An activity ends while the editor is open: its menu stays Done, and Done shows time's up. (Keep going off, from
    // the editor's checkbox: time's up waits for Start.)
    await ttStop(page, ik);
    await put(ttRun(1500, 0, TT_RWC.slice(0, 2)));
    ok(await eventually(async () => (await saved()).alarm === true) && await ttMenu(page, ik) === 'Done', `an activity ends with the editor open: its menu stays Done (${await ttMenu(page, ik)})`);
    await done();
    ok(await eventually(async () => { d = await saved(); return d.alarm && d.activeIndex === 0 && !d.running; }) && await f.locator('#times-up').isVisible(), `then Done shows time’s up, waiting for Start (${JSON.stringify({ alarm: d.alarm, i: d.activeIndex })})`);

    // 12. The alarm rings with the editor closed: opening it acts as Stop alarm.
    await put(ttRun(1500));
    ok(await eventually(() => ttIn(page, ik, () => state.alarm)), '(Reading ends: the alarm rings)');
    await editor(); await done();
    d = await saved();
    ok(d.activeIndex === 1 && d.secondsLeft === 900 && !d.running && !d.alarm, `opening the editor stops the alarm: Writing at 15:00, paused (${JSON.stringify({ i: d.activeIndex, left: d.secondsLeft, running: d.running, alarm: d.alarm })})`);

    // 13. The saved content: today's keys, and Undo.
    ok(Object.keys(d).sort().join() === 'activeIndex,alarm,endsAt,running,secondsLeft,tasks,totalMinutes,totalMode,undo' && d.tasks.every(t => Object.keys(t).sort().join() === 'color,emoji,minutes,name'),
      `the saved content keeps its keys and adds undo, and each activity keeps its four (${Object.keys(d).sort().join()})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer: All done at the end, no slice jumps while it runs, the title bar, and what screen readers hear', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const ik = await addWin(page, 'task-timer');
    const size = async (w, h) => { await page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 300, y: 60, w, h: h + 40 }), [ik, w, h]); await page.waitForTimeout(400); };
    await size(420, 480);
    const f = ttFrame(page, ik), saved = () => ttSaved(page, ik), put = d => ttPut(page, ik, d), up = () => ttUp(page, ik), title = () => ttTitle(page, ik);
    const store = async d => { await ttIn(page, ik, d => Board21.save(d), d); await eventually(async () => JSON.stringify(await saved()) === JSON.stringify(d)); };
    const st = () => ttIn(page, ik, () => ({ i: state.activeIndex, running: state.running, alarm: state.alarm, left: secsLeft() }));
    const listen = (k = ik) => ttIn(page, k, () => { const el = document.getElementById('said'); if (!el) return false; window.__said = []; new MutationObserver(() => { if (el.textContent) window.__said.push(el.textContent); }).observe(el, { childList: true, subtree: true, characterData: true }); return true; });
    const said = (k = ik) => ttIn(page, k, () => window.__said || []);
    const last = async () => (await said()).slice(-1)[0];
    let s;
    ok(await up(), '(the Task Timer starts)');
    await ttStop(page, ik);   // (time's up here waits for Start)

    // 1. A slice tap does nothing while it runs, and picks the activity while paused.
    await put(ttRun(20 * 60000));
    await page.waitForTimeout(300);
    const pt = await ttSlice(page, ik, 1);
    await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(400);
    s = await st();
    ok(s.i === 0 && s.running, `while it runs, a tap on Writing’s slice does nothing (${JSON.stringify(s)})`);
    await f.locator('#btn-playpause').click();
    await page.mouse.click(pt.x, pt.y);
    ok(await eventually(async () => (s = await st()).i === 1 && !s.running), `paused, the same tap picks Writing (${JSON.stringify(s)})`);

    // 2. The title bar.
    await put(ttRun(19 * 60000 + 30000));
    ok(await eventually(async () => /^[1-9]?\d:\d\d · 📚 Reading$/.test(await title())), `running, the time first: “${await title()}”`);
    const t0 = await title();
    ok(await eventually(async () => (await title()) !== t0 && /^[1-9]?\d:\d\d · 📚 Reading$/.test(await title()), 3000), `and a second later another time (“${t0}”, then “${await title()}”)`);
    await f.locator('#btn-playpause').click();
    ok(await eventually(async () => await title() === 'Paused · 📚 Reading'), `paused partway: “${await title()}”`);
    await put(ttPlan());
    ok(await eventually(async () => await title() === ''), `paused at its full time: nothing (“${await title()}”)`);
    await put(ttRun(1200));
    ok(await eventually(async () => await title() === 'Time’s up'), `the alarm: “${await title()}”`);
    await put(ttRun(10 * 60000, 0, [['📚', 'abcdefghij'.repeat(6), 20, '#ff5e57']]));
    ok(await eventually(async () => /^[1-9]?\d:\d\d · 📚 abcdefghijabcdef…$/.test(await title())), `a 60-letter name: the time, then its first 16 letters and “…” (“${await title()}”)`);
    // Long or wide names in the smallest window and the usual one: the time first, and nothing in the title bar is cut.
    const bar = () => page.evaluate(ik => { const l = document.querySelector(`.win[data-ikey="${ik}"] .win-label`), whole = e => e.scrollWidth <= e.clientWidth + 1;
      return { sub: l.querySelector('.sub').textContent, whole: whole(l.querySelector('.sub')) && whole(l.querySelector('.name')) }; }, ik);
    for (const [w, h] of [[300, 350], [420, 480]]) {
      await size(w, h);
      for (const name of ['abcdefghij'.repeat(6), 'W'.repeat(20)]) {
        await put(ttRun(10 * 60000, 0, [['📚', name, 20, '#ff5e57']]));
        let b;
        ok(await eventually(async () => { b = await bar(); return /^[1-9]?\d:\d\d · 📚 /.test(b.sub) && b.sub.startsWith('📚 ' + name[0], 8) && b.whole; }, 2000), `${w} wide, “${name.slice(0, 10)}…” running: the time first, at least a letter of the name, and nothing cut (“${b.sub}”, ${b.whole ? 'whole' : 'cut'})`);
      }
    }
    await put(ttPlan([]));
    ok(await eventually(async () => await title() === ''), `no activities: nothing (“${await title()}”)`);

    // 3. What screen readers hear.
    await put(ttPlan());
    ok(await listen(), 'a live region (#said)');
    await f.locator('#btn-playpause').click();
    ok(await eventually(async () => (await said()).join(' | ') === 'Now: 📚 Reading'), `Start: “${(await said()).join(' | ')}”`);
    await put(ttPlan(TT_RWC, { secondsLeft: 1199 }));   // (paused a second in)
    await put(ttRun(1199000));
    await put(ttRun(1200000, 0, TT_RWC.concat([['🎨', 'Art', 10, '#4bcffa']])));
    await page.waitForTimeout(500);
    ok((await said()).length === 1, `resumed a second in, then an activity added while Reading runs at its full time: nothing more (${(await said()).join(' | ')})`);
    await put(ttRun(15 * 60000, 1));
    ok(await eventually(async () => (await said()).join(' | ') === 'Now: 📚 Reading | Now: ✏️ Writing'), `another tab starts Writing from its full time: “${await last()}”`);
    await ttChoose(page, ik, 'reset_task'); await page.waitForTimeout(500);
    ok((await said()).length === 2, `Reset activity while it runs: nothing more (${(await said()).join(' | ')})`);
    await put(ttRun(1200));
    ok(await eventually(async () => (await said()).length === 3 && await last() === 'Time’s up. Next: ✏️ Writing'), `Reading ends: “${await last()}”`);
    await f.locator('#btn-playpause').click();   // (Start: Writing)
    await eventually(async () => (await said()).length === 4);
    await ttChoose(page, ik, 'open_edit');
    await put(ttRun(1200));
    ok(await eventually(async () => (await said()).length === 5 && await last() === 'Time’s up. Next: ✏️ Writing'), `with the editor open too (${(await said()).join(' | ')})`);
    await f.locator('#view-edit .edit-header button').click();
    await store(ttRun(15 * 60000, 1));
    await page.reload(); await boardUp(page); await up(); await page.waitForTimeout(600);
    ok(await ttIn(page, ik, () => { const el = document.getElementById('said'); return !el || el.textContent === ''; }), 'a reload says nothing');
    // Two windows of one pinned Task Timer: one of them says it.
    const wid = (await page.evaluate(d => window.__board21.pins.make([{ widgetId: 'task-timer', name: 'Our day', data: d, config: null }]), ttPlan()))[0];
    const two = [];
    for (const side of ['left', 'right']) two.push(await page.evaluate(([w, side]) => window.__board21.pins.open(w, { side }), [wid, side]));
    for (const k of two) ok(await ttUp(page, k) && await listen(k), '(a window of the pin)');
    await page.evaluate(k => window.__board21.focusWin(k), two[0]);   // (in front of the other windows)
    await ttFrame(page, two[0]).locator('#btn-playpause').click();
    await eventually(async () => (await said(two[0])).length + (await said(two[1])).length > 0, 2000); await page.waitForTimeout(800);
    const both = [await said(two[0]), await said(two[1])];
    ok(both.flat().join(' | ') === 'Now: 📚 Reading', `two windows of one pinned Task Timer, Start in one: one of them says “Now: 📚 Reading” (${JSON.stringify(both)})`);
    for (const k of two) await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), k);

    // 4. The last activity ends: All done.
    await listen();
    await put(ttRun(1200, 2));
    ok(await eventually(async () => (await said()).join(' | ') === 'All done!'), `the last activity ends: “${(await said()).join(' | ')}”`);
    const end = () => ttIn(page, ik, () => {
      const b = document.getElementById('btn-playpause'), probe = document.createElement('i');
      probe.style.color = getComputedStyle(document.body).getPropertyValue('--b21-accent'); document.body.append(probe);
      const accent = getComputedStyle(probe).color; probe.remove();
      const vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      return { name: vis(document.getElementById('all-done')) ? document.getElementById('all-done').textContent.trim() : '', btn: b.textContent.trim(), bg: getComputedStyle(b).backgroundColor, accent,
        next: vis(document.getElementById('btn-next')) };
    });
    let e;
    ok(await eventually(async () => (e = await end()).name === 'All done!' && e.bg === e.accent) && e.btn === 'Start over' && e.bg === e.accent && !e.next,
      `the last activity ends on “All done!”, the big button Start over in the accent color, and no Next (${JSON.stringify(e)})`);
    ok(await eventually(async () => (await ttMenu(page, ik)).startsWith('Undo (off) | Start over | Reset activity | Edit schedule…') && await title() === 'All done'), `its menu: ${await ttMenu(page, ik)}; the title bar: “${await title()}”`);
    ok((await said()).length === 1, `then nothing more is said (${(await said()).join(' | ')})`);
    await f.locator('#btn-playpause').click();   // (Start over)
    ok(await eventually(async () => { s = await st(); return s.i === 0 && s.left === 1200 && !s.running; }) && await f.locator('#btn-next').isVisible(), `Start over: Reading at 20:00, paused, Next shown again (${JSON.stringify(s)})`);
    await put(ttRun(4 * 60000, 2));
    await page.waitForTimeout(300);
    await f.locator('#btn-next').click();
    ok(await eventually(async () => { s = await st(); return s.i === 2 && s.left === 0 && !s.running && !s.alarm && (await said()).length === 2 && await last() === 'All done!'; }),
      `Next on the last activity while it runs: All done, and “All done!” is said (${JSON.stringify(s)}, ${(await said()).join(' | ')})`);

    // 5. Content saved as the last activity at 0 with no alarm, as an older 21Board saves it, opens on All done.
    await store(ttPlan(TT_RWC, { activeIndex: 2, secondsLeft: 0 }));
    await page.reload(); await boardUp(page); await up();
    ok(await eventually(async () => (await f.locator('#all-done').textContent()) === 'All done!'), `saved after the last activity, it opens on All done (${await f.locator('#all-done').textContent()})`);

    // 6. Each ⋯ says which activity it's for, and the pie is an image with a name.
    await put(ttPlan());
    const pie = () => ttIn(page, ik, () => { const c = document.getElementById('pie'); return c.getAttribute('role') + ': ' + c.getAttribute('aria-label'); });
    ok(await eventually(async () => await pie() === 'img: 📚 Reading, 20 minutes'), `the pie is an image named “${await pie()}”`);
    await put(ttPlan(TT_RWC, { secondsLeft: 60 }));
    ok(await eventually(async () => await pie() === 'img: 📚 Reading, 1 minute'), `with a minute left, “minute” (“${await pie()}”)`);
    await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor();
    const dels = () => ttIn(page, ik, () => Array.from(document.querySelectorAll('.btn-more'), b => b.getAttribute('aria-label')).join(' | '));
    ok(await dels() === 'More: Reading | More: Writing | More: Clean up', `each ⋯ names its activity (${await dels()})`);
    await f.locator('.task-name').first().fill('Story');
    ok(await eventually(async () => (await dels()).startsWith('More: Story |'), 250), `typing a name renames its ⋯ right away (${await dels()})`);
    await f.locator('#view-edit .edit-header button').click();

    // 7. All done whole and inside the window: 420 × 480 in English, the smallest window in Español.
    await store(ttPlan(TT_RWC, { activeIndex: 2, secondsLeft: 0 }));
    for (const [lang, w, h] of [['en', 420, 480], ['es', 300, 350]]) {
      if (lang !== 'en') ok(await setLanguage(page, ik, lang) && await up(), `${lang} from its menu`);
      await size(w, h);
      await put(ttPlan(TT_RWC, { activeIndex: 2, secondsLeft: 0 }));
      const W = wordsOf('task-timer', lang);
      const a = await ttIn(page, ik, () => {
        const one = sel => { const el = document.querySelector(sel), r = el.getBoundingClientRect(); return { text: el.textContent.trim(), whole: el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1, inside: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; };
        return { size: innerWidth + ' × ' + innerHeight, name: one('#all-done'), btn: one('#btn-playpause'), cut: Board21.__audit().cut };
      });
      ok(a.name.text === W.t('allDone') && a.btn.text.replace(/\s+/g, ' ') === W.t('controls.startOver') && a.name.whole && a.name.inside && a.btn.whole && a.btn.inside && !a.cut.length,
        `${a.size}, ${lang}: “${a.name.text}” and “${a.btn.text}”, whole and inside the window, nothing cut off (${JSON.stringify(a)})`);
      // The editor in the same window: each box and its words inside its card.
      await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor();
      const out = await ttIn(page, ik, () => Array.from(document.querySelectorAll('.task-card'), c => { const cr = c.getBoundingClientRect(); return Array.from(c.querySelectorAll('.task-row-details *'), e => [e.textContent || e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.left < cr.left - 0.5 || r.right > cr.right + 0.5)).map(([t]) => t); }).flat());
      ok(!out.length, `${a.size}, ${lang}: the editor’s boxes and their words inside each card (${out.length ? 'outside: ' + out.join(', ') : 'all inside'})`);
      await f.locator('#view-edit .edit-header button').click();
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer filling the board: clear of the corner buttons and padlocks, and moved by its face', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);   // (the board's default shape and Size)
    const ik = await addWin(page, 'task-timer');
    const f = ttFrame(page, ik), put = d => ttPut(page, ik, d), up = () => ttUp(page, ik);
    const fill = async on => { await page.evaluate(([ik, on]) => window.__board21.setMaximized(ik, on), [ik, on]); await page.waitForTimeout(600); };
    // The board's own buttons in the bottom corners, and which of the window's elements (sel) sit under them.
    const corners = sel => page.evaluate(sel => Array.from(document.querySelectorAll(sel), e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x: r.left, y: r.top, w: r.width, h: r.height })), sel);
    const under = async (sel, of = '.picker-btn:not([hidden]), .corner-clock:not([hidden])') => { const c = await corners(of), m = await ttRects(page, ik, sel); return { n: m.length, c: c.length, hits: m.filter(x => c.some(y => meets(x, y))).length }; };
    const editor = async () => { await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor(); };
    const done = async () => { await f.locator('#view-edit .edit-header button').click(); await f.locator('#view-timer:not(.hidden)').waitFor(); };
    ok(await up(), '(the Task Timer starts)');
    await put(ttRun(10 * 60000, 1));

    // 1. Filling the board: the buttons, the names, Total left, the countdown, and the current picture clear of ▦ and the clock. The editor's too.
    for (const [vw, vh, sc, clock, label] of [[1366, 768, null, null, '1366 × 768, default Size'], [1920, 1080, 2, 'on', '1920 × 1080, Size 200%, the corner clock On']]) {
      await page.setViewportSize({ width: vw, height: vh });
      if (sc) await page.evaluate(sc => window.__board21.setBoardScale(sc), sc);
      if (clock) await setCornerClock(page, clock);
      await fill(true);
      const face = await under('#btn-playpause, #btn-next, #btn-plus, #names .name-tile, #names .name-dots, #clock-total-left, #clock-task-time, #now-pic');
      ok(face.n >= 8 && face.c >= (clock ? 3 : 2) && !face.hits, `${label}, filling the board: the buttons, the names, Total left, the countdown, and the current picture clear of ▦${clock ? ' and the clock' : ''} (${face.hits} of ${face.n} under ${face.c})`);
      await editor();
      const ed = await under('.editor-footer button');
      ok(ed.n > 0 && !ed.hits, `and the editor’s Add activity (${ed.hits} of ${ed.n} under ${ed.c})`);
      await done();
    }
    // A window that doesn't fill the board, under ▦: as it was.
    await fill(false);
    await page.evaluate(ik => { const B = window.__board21, v = B.boundsRect(); B.setRect(ik, { x: v.x, y: v.y + v.h - 520, w: 420, h: 520 }); }, ik);
    await page.waitForTimeout(600);
    const plain = await ttIn(page, ik, () => ({ told: !!(Board21.context.window && Board21.context.window.corners), pad: Array.from(document.querySelectorAll('.view'), v => getComputedStyle(v).paddingBottom + ' ' + getComputedStyle(v).paddingTop).join() }));
    ok(plain.told && plain.pad === '0px 0px,0px 0px', `a window under ▦ that doesn’t fill the board stays as it was (${JSON.stringify(plain)})`);

    // 2. Locked, Widgets still work: the editor's Done and Keep going clear of the padlocks. (Locked, it opens only with no
    // activities.)
    await fill(true); await put(ttPlan([]));
    await lockBoard(page, 'widgets');
    await editor();
    const top = await under('.edit-header button, .edit-header-title', '.lock-pad:not([hidden])');
    ok(top.n > 0 && top.c >= 2 && !top.hits, `locked, filling the board: the editor’s Done and Keep going clear of both padlocks (${top.hits} of ${top.n} under ${top.c})`);
    await f.locator('#view-edit .edit-header button').dispatchEvent('click');
    await unlockBoard(page);

    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(() => window.__board21.setBoardScale(0.8)); await setCornerClock(page, 'auto');

    // 5. Moved by its face: a drag from a slice moves the window and picks nothing; a click picks; the editor's header doesn't drag.
    await fill(false);
    await page.evaluate(ik => { const B = window.__board21, v = B.boundsRect(); B.setRect(ik, { x: v.x + 200, y: v.y + 60, w: 420, h: 520 }); B.focusWin(ik); }, ik);
    await put(ttPlan()); await page.waitForTimeout(400);
    const where = () => page.evaluate(ik => { const r = document.querySelector(`.win[data-ikey="${ik}"]`).getBoundingClientRect(); return { x: r.left, y: r.top }; }, ik);
    const drag = async (x, y, dx, dy) => {
      await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(16); }
      await page.mouse.up(); await page.waitForTimeout(400);
    };
    const current = () => ttIn(page, ik, () => state.activeIndex);
    let r0 = await where(), p = await ttSlice(page, ik, 1);
    await drag(p.x, p.y, 80, 60);
    let r1 = await where();
    ok(Math.abs(r1.x - r0.x - 80) <= 14 && Math.abs(r1.y - r0.y - 60) <= 14 && await current() === 0, `paused, a drag from Writing’s slice moves the window (${Math.round(r1.x - r0.x)}, ${Math.round(r1.y - r0.y)}) and Reading stays current`);
    p = await ttSlice(page, ik, 1);
    await page.mouse.click(p.x, p.y);
    ok(await eventually(async () => await current() === 1), 'a click on Writing’s slice picks it');
    await editor();
    // (the widget tells the board by message; under load a press can arrive first)
    ok(await eventually(() => page.evaluate(ik => !window.__board21.state.wins.get(ik).canDragFromContent(), ik)), 'in the editor, the board no longer moves the window from inside');
    const [h] = await ttRects(page, ik, '.edit-header-title');
    r0 = await where();
    await drag(h.x + h.w / 2, h.y + h.h / 2, 80, 60);
    r1 = await where();
    ok(r1.x === r0.x && r1.y === r0.y, `in the editor, a drag from its header doesn’t move the window (${Math.round(r1.x - r0.x)}, ${Math.round(r1.y - r0.y)})`);
    await done();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer: the pie, its pictures centered in their slices, and the names under it', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);   // (the board's default shape and Size)
    await setCornerClock(page, 'on');
    const ik = await addWin(page, 'task-timer');
    const f = ttFrame(page, ik), put = d => ttPut(page, ik, d), up = () => ttUp(page, ik);
    ok(await up(), '(the Task Timer starts)');
    const EN = wordsOf('task-timer', 'en');
    // The Chromebook board at its default Size: the smallest window, a new one, and one filling the board, corner clock on.
    const SIZES = [[300, 350], [560, 420], ['fill']];
    const size = async ([w, h]) => {
      if (w === 'fill') await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik);
      else await page.evaluate(([ik, w, h]) => { const B = window.__board21; B.setMaximized(ik, false); B.setRect(ik, { x: 300, y: 60, w, h: h + 40 }); B.focusWin(ik); }, [ik, w, h]);
      await page.waitForTimeout(600);
    };
    const label = s => s[0] === 'fill' ? 'filling the board' : `${s[0]} × ${s[1]}`;
    // What the face shows, in CSS px: each part's box (the countdown and Total left by their words), every word's size, the
    // names and dots under the pie, and the buttons.
    const look = () => ttIn(page, ik, () => {
      const $ = id => document.getElementById(id), vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      const box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const ink = e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: q.left, y: r.top, w: q.width, h: r.height }; };
      const tiles = Array.from(document.querySelectorAll('#names .name-tile')).filter(vis), dots = Array.from(document.querySelectorAll('#names .name-dots i[data-i]'));
      const parts = [['pie', $('pie')], ['picture', $('now-pic')], ['countdown', $('clock-task-time')], ['big button', $('btn-playpause')], ['Next', $('btn-next')], ['+1:00', $('btn-plus')], ['Total left', $('clock-total-left')],
        ...tiles.map(t => ['name ' + t.dataset.i, t]), ...Array.from(document.querySelectorAll('#names .name-dots')).filter(vis).map((e, i) => ['dots ' + i, e])]
        .filter(([, e]) => vis(e)).map(([n, e]) => [n, n === 'countdown' || n === 'Total left' ? ink(e) : box(e)]);
      const texts = [];
      const walk = document.createTreeWalker($('view-timer'), NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) { const e = n.parentElement; if (n.textContent.trim() && vis(e) && !e.closest('svg') && !e.closest('#now-pic')) texts.push({ text: n.textContent.trim(), px: parseFloat(getComputedStyle(e).fontSize), id: e.id || e.className }); }
      // (Whole: each line's own box, where "…" would be drawn, and the name's.)
      const names = tiles.map(t => { const n = t.querySelector('.name'), m = t.querySelector('.mins'); return { i: +t.dataset.i, text: n.textContent, px: parseFloat(getComputedStyle(n).fontSize), whole: [n, ...n.children].every(e => e.scrollWidth <= e.clientWidth + 1) && n.scrollHeight <= n.clientHeight + 1, now: t.classList.contains('now'), done: t.classList.contains('done'), mins: m && vis(m) ? m.textContent : '' }; });
      const cd = $('clock-task-time'), pie = $('pie'), pb = pie ? pie.getBoundingClientRect() : { left: 0, top: 0 };
      return { W: innerWidth, H: innerHeight, zoom: (Board21.context.window || {}).zoom || 1, parts, texts, names, dots: dots.map(d => +d.dataset.i), scroll: document.documentElement.scrollWidth,
        cd: vis(cd) ? { text: cd.textContent, px: parseFloat(getComputedStyle(cd).fontSize), box: ink(cd) } : null, cut: Board21.__audit().cut,
        center: pie ? { x: pb.left + +pie.getAttribute('data-cx'), y: pb.top + +pie.getAttribute('data-cy') } : { x: 0, y: 0 }, nowPic: vis($('now-pic')) ? { text: $('now-pic').textContent, px: parseFloat(getComputedStyle($('now-pic')).fontSize) } : null,
        total: vis($('clock-total-left')) };
    });
    const near = (a, b, g = 4) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
    // The 12-minute pictures' floors, in screen px, from the spec's rule (calc/final.py on the bigpie mock's pies, margin
    // max(3, 3% of R)), and the 3-minute picture's, which may reach past its slice's edges and move 5 px along its middle
    // line to grow. THIN: Clean up's ✓ at All done was this big, in CSS px, when it had to stay inside its slice.
    const FLOOR = { '300 × 350': [23, 15], '560 × 420': [37, 19], 'filling the board': [115, 53] };
    const THIN = { '300 × 350': 10, '560 × 420': 14, 'filling the board': 45 };
    // The size a slice's rule gives its picture: the largest box at the middle of its largest inside circle, m inside it,
    // no more than that circle's width less m on each side, and 0.6 R.
    const ruleBox = (R, H, a0, a1, m) => {
      const c = inCircle(R, H, a0, a1);
      let lo = 0, hi = Math.min(2 * (c.rho - m), 0.6 * R);
      for (let k = 0; k < 30; k++) { const b = (lo + hi) / 2; if (boxRoom({ x: c.x, y: c.y, b }, R, H, a0, a1) >= m) lo = b; else hi = b; }
      return lo;
    };
    // The ✓ a slice's rule gives it: the largest square m inside it and 2m from its picture, up to half the picture and at
    // least 8 px, by a grid, then a closer look.
    const ruleTick = (sl, R, H, m) => {
      const most = Math.max(8, sl.pic ? sl.pic.b / 2 : 0), fit = (x, y) => {
        let lo = 0, hi = most;
        for (let k = 0; k < 20; k++) { const b = (lo + hi) / 2, bx = { x, y, b }; if (boxRoom(bx, R, H, sl.a0, sl.a1) >= m && (!sl.pic || boxGap(bx, sl.pic) >= 2 * m)) lo = b; else hi = b; }
        return lo;
      };
      let best = { b: 0 };
      for (let i = 0; i <= 30; i++) for (let j = 1; j < 24; j++) { const t = H + (R - H) * i / 30, a = sl.a0 + (sl.a1 - sl.a0) * j / 24, x = t * Math.sin(a), y = -t * Math.cos(a), b = fit(x, y); if (b > best.b) best = { x, y, b }; }
      for (let st = (R - H) / 60; st > 0.1; st /= 2) for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) { const b = fit(best.x + dx, best.y + dy); if (b > best.b) best = { x: best.x + dx, y: best.y + dy, b }; }
      return best.b;
    };
    const edges = sd => sd >= 0 ? `${sd.toFixed(1)} px inside its edges` : `${(-sd).toFixed(1)} px past its edges`;
    // Done in a longer routine: 3 minutes of warm-up; and three 1-minute slices before 30 minutes of reading.
    const G7 = [3, 1, 15, 12, 8, 12, 2].map((n, i) => [['⚡', '🧘', '📖', '✏️', '🔢', '🎨', '🧹'][i], 'A' + i, n, TT_SIX[i % 6][3]]);
    const ONES = [['🎒', 'Unpack', 1, '#4f8ef7'], ['📋', 'Attendance', 1, '#f472b6'], ['🍎', 'Snack', 1, '#38bdf8'], ['📖', 'Reading', 30, '#a78bfa']];
    const TWELVE = [5, 3, 8, 1, 10, 4, 6, 2, 9, 5, 7, 2].map((n, i) => [TT_SIX[i % 6][0], 'A' + i, n, TT_SIX[i % 6][3]]);
    for (const s of SIZES) {
      await size(s);
      await put(ttSix());
      await page.waitForTimeout(400);
      const L = label(s), pie = await ttPie(page, ik), a = await look(), m = Math.max(3, 0.03 * pie.R), z = pie.zoom;
      // 1. Stacked or side by side.
      const stacked = s[0] === 300;
      const inHole = b => [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(([x, y]) => Math.hypot(x - a.center.x, y - a.center.y) <= pie.H);
      ok(stacked ? pie.H > 0 && a.cd && inHole(a.cd.box) : pie.H === 0 && pie.R > 0 && !!a.nowPic,
        `${L}: ${stacked ? 'stacked, the countdown inside the middle circle' : 'side by side, the current picture beside the pie'} (middle circle ${pie.H.toFixed(1)}, countdown ${JSON.stringify(a.cd && a.cd.box)})`);
      ok(pie.drawn, `${L}: #pie's middle and R match the slices as drawn (${pie.box.join(', ')} for R ${pie.R.toFixed(1)})`);
      // 2. Every slice has its picture. The 12-minute ones m inside their slice, centered on its largest inside circle. Clean
      // up's, in a short slice, on its middle line, m inside the pie's edge and the middle circle, and past its straight edges
      // by at most a third of its width.
      const bad = [];
      for (const sl of pie.slices) {
        if (!sl.pic) { bad.push(`${sl.i}: no picture`); continue; }
        if (!sl.placed) bad.push(`${sl.i}: drawn away from its data`);
        if (sl.minutes === 3) {
          const e = edgeRoom(sl.pic, pie.R, pie.H), sd = sideRoom(sl.pic, sl.a0, sl.a1), off = offLine(sl.pic, sl.a0, sl.a1);
          if (e < m - 0.5 || sd < -sl.pic.b / 3 - 0.5 || off > 0.5) bad.push(`${sl.i}: ${e.toFixed(1)} px inside the pie, ${edges(sd)}, ${off.toFixed(1)} px off its middle line`);
          continue;
        }
        if (!boxIn(sl.pic, pie.R, pie.H, sl.a0, sl.a1, m)) bad.push(`${sl.i}: ${boxRoom(sl.pic, pie.R, pie.H, sl.a0, sl.a1).toFixed(1)} px inside, under ${m.toFixed(1)}`);
        const c = inCircle(pie.R, pie.H, sl.a0, sl.a1);
        if (Math.hypot(c.x - sl.pic.x, c.y - sl.pic.y) > 2) bad.push(`${sl.i}: ${Math.hypot(c.x - sl.pic.x, c.y - sl.pic.y).toFixed(1)} px from its inside circle's middle`);
      }
      ok(pie.slices.length === 6 && !bad.length, `${L}: every slice has its picture, the 12-minute ones at least ${m.toFixed(1)} px inside it and centered in its largest inside circle, Clean up's on its middle line, ${m.toFixed(1)} px inside the pie, and past its edges by at most a third of its width (${bad.join(' | ') || 'all six'})`);
      // 3. Equal minutes, equal size, the 12-minute ones the size their slices give them (1 px); 2m between any two, as drawn.
      const twelve = pie.slices.filter(sl => sl.minutes === 12 && sl.pic).map(sl => sl.pic.b), drawnAt = sl => ({ x: sl.pic.x + sl.pop[0], y: sl.pic.y + sl.pop[1], b: sl.pic.b });
      const rule = Math.min(...pie.slices.filter(sl => sl.minutes === 12).map(sl => ruleBox(pie.R, pie.H, sl.a0, sl.a1, m)));
      let gap = Infinity;
      for (const p1 of pie.slices) for (const p2 of pie.slices) if (p1.i < p2.i && p1.pic && p2.pic) gap = Math.min(gap, boxGap(drawnAt(p1), drawnAt(p2)));
      ok(twelve.length === 5 && Math.max(...twelve) - Math.min(...twelve) <= 0.5 && Math.abs(Math.min(...twelve) - rule) <= 1 && gap >= 2 * m - 0.5,
        `${L}: the five 12-minute pictures are one size (${twelve.map(b => b.toFixed(1)).join(', ')}), the size their slices give them (${rule.toFixed(1)}), and no two pictures are closer than ${(2 * m).toFixed(1)} px (${gap.toFixed(1)})`);
      // 4. As big as the rule allows: the floors, in screen px (the font size is the box / 1.15).
      const big = Math.min(...twelve) / 1.15 * z, three = pie.slices[5] && pie.slices[5].pic ? pie.slices[5].pic.b / 1.15 * z : 0;
      ok(big >= FLOOR[L][0] && three >= FLOOR[L][1], `${L}: the 12-minute pictures ${big.toFixed(1)} screen px (at least ${FLOOR[L][0]}), and Clean up's ${three.toFixed(1)} (at least ${FLOOR[L][1]})`);
      // 5. A ✓ on each done slice: 8 px or more, m inside it, 2m from every picture.
      const ticks = pie.slices.filter(sl => sl.tick), tickBad = [];
      for (const sl of ticks) {
        if (sl.tick.b < 8) tickBad.push(`${sl.i}: ${sl.tick.b.toFixed(1)} px`);
        if (!boxIn(sl.tick, pie.R, pie.H, sl.a0, sl.a1, m)) tickBad.push(`${sl.i}: outside its slice`);
        for (const o of pie.slices) if (o.pic && boxGap(sl.tick, o.pic) < 2 * m - 0.5) tickBad.push(`${sl.i}: ${boxGap(sl.tick, o.pic).toFixed(1)} px from picture ${o.i}`);
      }
      ok(ticks.map(sl => sl.i).join() === '0,1' && !tickBad.length, `${L}: Reading and Small group each have a ✓ of 8 px or more, inside their slice and clear of every picture, and no other slice has one (${ticks.map(sl => `${sl.i}: ${sl.tick.b.toFixed(1)}`).join(', ')}${tickBad.length ? '; ' + tickBad.join(' | ') : ''})`);
      // 6. The current slice and name.
      const now = pie.slices.filter(sl => sl.now), nowName = a.names.filter(n => n.now);
      const picOk = stacked || (a.nowPic && a.nowPic.text === '✏️' && a.nowPic.px * 1.15 >= Math.max(...pie.slices.map(sl => sl.pic ? sl.pic.b : 0)) - 0.5);
      ok(now.length === 1 && now[0].i === 2 && now[0].outline && nowName.length === 1 && nowName[0].i === 2 && picOk, `${L}: Writing's slice is current, with an outline, and its name too${stacked ? '' : ', and its picture beside the pie is the biggest'} (${JSON.stringify({ now: now.map(sl => sl.i), name: nowName.map(n => n.i), pic: a.nowPic })})`);
      // 7. The countdown: 9:12, the biggest words in the window.
      await put(ttSix()); await page.waitForTimeout(300);
      const cd = (await look()).cd, bigger = a.texts.filter(t => t.id !== 'clock-task-time' && a.cd && t.px > a.cd.px);
      const cdOk = s[0] === 300 ? cd.px >= 28 : s[0] === 560 ? cd.px >= 63 : cd.px * z >= 55;
      ok(cd && cd.text === '9:12' && cdOk && !bigger.length, `${L}: the countdown reads ${cd && cd.text}, ${cd && cd.px.toFixed(1)} CSS px (${cd && (cd.px * z).toFixed(1)} screen px), and nothing is bigger (${bigger.map(t => t.text).join(', ') || 'none'})`);
      // 8. The names under the pie: whole, readable, and dots for the hidden ones.
      const shown = a.names.map(n => n.i), small = a.names.filter(n => n.px < 11 - 0.01 || (s[0] === 'fill' && n.px * z < 24 - 0.01));
      const nameOk = s[0] === 300 ? shown.includes(2) && shown.includes(3) && shown.length + a.dots.length === 6 && !(a.dots.some(i => i > 2) && shown.some(i => i < 2)) : shown.length === 6 && !a.dots.length;
      ok(nameOk && a.names.every(n => n.whole && !/…/.test(n.text)) && !a.cut.length && !small.length,
        `${L}: ${s[0] === 300 ? 'the current and next names, a dot for each hidden one, upcoming names before done ones' : 'all six names'}, each whole, at least 11 CSS px${s[0] === 'fill' ? ' and 24 screen px' : ''} (${a.names.map(n => `${n.text} ${n.px}`).join(', ')}; dots ${a.dots.join()}; cut ${a.cut.join(', ') || 'none'})`);
      // 9. Minutes under upcoming names, and Total left, only filling the board.
      const mins = a.names.filter(n => n.mins), fill = s[0] === 'fill';
      ok(fill ? mins.length && mins.every(n => n.i > 2 && n.mins === EN.t('edit.minutes', { n: n.i === 5 ? 3 : 12 })) && mins.length === a.names.filter(n => n.i > 2).length && a.total : !mins.length && !a.total,
        `${L}: ${fill ? 'minutes under each upcoming name, and Total left' : 'no minutes under the names, and no Total left'} (${mins.map(n => n.mins).join(', ') || 'no minutes'}; Total left ${a.total ? 'shown' : 'hidden'})`);
      // 10. Inside the window, nothing overlapping or within 4 px, no sideways scroll.
      const clash = [];
      for (const [n, b] of a.parts) if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > a.W + 0.5 || b.y + b.h > a.H + 0.5) clash.push(`${n} outside`);
      for (let i = 0; i < a.parts.length; i++) for (let j = i + 1; j < a.parts.length; j++) {
        const [n1, b1] = a.parts[i], [n2, b2] = a.parts[j];
        if (stacked && n1 === 'pie' && n2 === 'countdown') continue;
        if (near(b1, b2)) clash.push(`${n1} / ${n2}`);
      }
      ok(!clash.length && a.scroll <= a.W + 1, `${L}: every part inside the window, none overlapping or within 4 px, no sideways scroll (${clash.join(', ') || 'clear'})`);
      // 5. A thin done slice's ✓, as big as before or bigger: on its middle line, m inside the pie's edge and the middle circle,
      // past its straight edges by at most a third of its width, and 2m from every picture and ✓. Clean up at All done, a
      // minute of warm-up beside 59 of reading, 3 minutes of warm-up done in a longer routine (its picture kept, at least its
      // rule's size, and its ✓ at least half that), and three 1-minute slices done (their pictures alike: one size, or none).
      const thinBad = [], thinSaw = [];
      for (const [d, is, least, kept] of [[ttPlan(TT_SIX, { activeIndex: 5, secondsLeft: 0 }), [5], () => THIN[L]], [ttRun(600000, 1, [['⚡', 'Warm-up', 1, '#4f8ef7'], ['📖', 'Reading', 59, '#14b8a6']]), [0], () => 8],
        [ttRun(30000, 1, G7), [0], r => r / 2, true], [ttRun(600000, 3, ONES), [0, 1, 2], () => 8]]) {
        await put(d); await page.waitForTimeout(400);
        const p = await ttPie(page, ik), tm = Math.max(3, 0.03 * p.R);
        for (const i of is) {
          const sl = p.slices[i], tk = sl && sl.tick, rule = ruleBox(p.R, p.H, sl.a0, sl.a1, tm), most = least(rule);
          if (!tk) { thinBad.push(`${d.tasks[i].name}: no ✓`); continue; }
          const e = edgeRoom(tk, p.R, p.H), sd = sideRoom(tk, sl.a0, sl.a1), off = offLine(tk, sl.a0, sl.a1);
          thinSaw.push(`${d.tasks[i].name}: ${tk.b.toFixed(1)} px, ${off.toFixed(1)} px off its middle line, ${e.toFixed(1)} px inside the pie, ${edges(sd)}${sl.pic ? `, picture ${sl.pic.b.toFixed(1)}` : ''}`);
          if (tk.b < most - 0.01 || off > 0.5 || e < tm - 0.5 || sd < -tk.b / 3 - 0.5) thinBad.push(`${d.tasks[i].name}: not ${most.toFixed(1)} px or not in place`);
          if (kept && !(sl.pic && sl.pic.b >= rule - 0.5)) thinBad.push(`${d.tasks[i].name}: its picture under ${rule.toFixed(1)} px`);
          for (const o of p.slices) {
            if (o.pic && boxGap(tk, drawnAt(o)) < 2 * tm - 0.5) thinBad.push(`${d.tasks[i].name}: ${boxGap(tk, drawnAt(o)).toFixed(1)} px from picture ${o.i}`);
            if (o !== sl && o.tick && boxGap(tk, o.tick) < 2 * tm - 0.5) thinBad.push(`${d.tasks[i].name}: ${boxGap(tk, o.tick).toFixed(1)} px from ✓ ${o.i}`);
          }
        }
        const pics = is.map(i => p.slices[i].pic ? p.slices[i].pic.b.toFixed(1) : 'none');
        if (new Set(pics).size > 1) thinBad.push(`pictures ${pics.join(', ')}`);
      }
      ok(!thinBad.length, `${L}: a thin done slice's ✓, Clean up's at All done (${THIN[L]} px or more), a 1-minute warm-up's (8 px or more), a 3-minute warm-up's (half its picture's rule size or more, its picture kept), and three 1-minute slices' (8 px or more, their pictures alike), on its middle line, inside the pie, past its edges by at most a third of its width, and clear of every picture and ✓ (${thinSaw.join(' | ')}${thinBad.length ? '; ' + thinBad.join(' | ') : ''})`);
      // 5. A bigger done slice's ✓ is as big as its own rule gives it (1 px), whatever its short neighbors do: twelve
      // activities, All done.
      await put(ttPlan(TWELVE, { activeIndex: 11, secondsLeft: 0 })); await page.waitForTimeout(400);
      const tw = await ttPie(page, ik), twm = Math.max(3, 0.03 * tw.R), twBad = [], twSaw = [];
      for (const sl of tw.slices.filter(sl => ruleBox(tw.R, tw.H, sl.a0, sl.a1, twm) >= 0.2 * tw.R)) {
        const want = ruleTick(sl, tw.R, tw.H, twm);
        twSaw.push(`${sl.i}: ${sl.tick ? sl.tick.b.toFixed(1) : 'none'} for ${want.toFixed(1)}`);
        if (!sl.tick || sl.tick.b < want - 1) twBad.push(sl.i);
      }
      ok(twSaw.length && !twBad.length, `${L}: twelve activities, All done: each bigger slice's ✓ as big as its rule gives it, m inside its slice and 2m from its picture (${twSaw.join(', ')})`);
    }
    // 10. No sideways scroll at the sizes in between either, as a teacher resizes the window.
    const wide = [];
    for (const s of [[760, 500], [800, 600], [900, 500]]) {
      await size(s); await put(ttSix()); await page.waitForTimeout(400);
      const w = await ttIn(page, ik, () => ({ W: innerWidth, scroll: document.documentElement.scrollWidth }));
      if (w.scroll > w.W + 1) wide.push(`${label(s)}: ${w.scroll} wide for ${w.W}`);
    }
    ok(!wide.length, `760 × 500, 800 × 600, and 900 × 500: no sideways scroll (${wide.join(', ') || 'none'})`);
    // 11. Українська, with Ukrainian names: every name whole, and a one-letter word kept with the next.
    const UK = [['📖', 'Читання'], ['👥', 'Робота в малій групі'], ['✏️', 'Письмо'], ['👫', 'Робота в парах'], ['🔢', 'Математика'], ['🧹', 'Прибирання']].map(([e, n], i) => [e, n, TT_SIX[i][2], TT_SIX[i][3]]);
    ok(await setLanguage(page, ik, 'uk') && await up(), 'Українська from its menu');
    for (const s of SIZES.slice(1)) {
      await size(s);
      await put(ttRun(552000, 2, UK)); await page.waitForTimeout(400);
      const a = await look(), glued = a.names.filter(n => / в |в /.test(n.text.replace(/ /g, ' ')));
      ok(a.names.length + a.dots.length === 6 && a.names.every(n => n.whole && !/…/.test(n.text)) && !a.cut.length && glued.every(n => /в /.test(n.text) && !/в /.test(n.text)) && (s[0] !== 'fill' || a.total),
        `${label(s)}, Українська: every name whole, “в” kept with the next word${s[0] === 'fill' ? ', and Total left' : ''} (${a.names.map(n => n.text.replace(/ /g, '⍽')).join(', ')}; cut ${a.cut.join(', ') || 'none'})`);
    }
    ok(await setLanguage(page, ik, 'en') && await up(), 'English again');
    // 12. Paused on Partner work: the countdown muted, a ⏸ badge half its picture's size or more, and ▶ Start.
    for (const s of [[560, 420], [300, 350]]) {
      await size(s);
      await put(ttPlan(TT_SIX, { activeIndex: 3, secondsLeft: 460 })); await page.waitForTimeout(400);
      const p = await ttIn(page, ik, () => {
        const $ = id => document.getElementById(id), probe = document.createElement('i'); probe.style.color = 'var(--b21-muted)'; document.body.append(probe);
        const muted = getComputedStyle(probe).color; probe.remove();
        const badge = document.querySelector('.pause-badge'), bb = badge && badge.getBoundingClientRect(), pie = $('pie'), pb = pie ? pie.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
        const np = $('now-pic'), side = np && !np.closest('.hidden') && np.getBoundingClientRect().width > 0;
        const t = document.querySelector('#pie .now text.pic'), pic = side ? parseFloat(getComputedStyle(np).fontSize) * 1.15 : t ? parseFloat(t.getAttribute('data-box')) : 0;
        const c = bb && { x: bb.left + bb.width / 2, y: bb.top + bb.height / 2 };
        return { color: getComputedStyle($('clock-task-time')).color, muted, d: bb ? bb.width : 0, pic, side, inPie: !!c && Math.hypot(c.x - pb.left - pb.width / 2, c.y - pb.top - pb.height / 2) + bb.width / 2 <= pb.width / 2 + 0.5,
          btn: $('btn-playpause').textContent.trim(), icon: !!$('btn-playpause').querySelector('svg'), text: $('clock-task-time').textContent };
      });
      ok(p.color === p.muted && p.d >= p.pic / 2 - 0.5 && (p.side || p.inPie) && p.btn === 'Start' && p.icon && p.text === '7:40',
        `${label(s)}, paused on Partner work at 07:40: the countdown muted, a ⏸ badge ${p.d.toFixed(1)} px on a ${p.pic.toFixed(1)} px picture${p.side ? '' : ', inside the pie'}, and ▶ ${p.btn} (${JSON.stringify(p)})`);
    }
    // 12. Paused, a tap on a short slice's picture picks its activity, even 0.4 of its width either side of its middle line,
    // where it reaches past its edges: a minute of stretching between 30 of reading and 30 of writing.
    const STRETCH = [['📖', 'Reading', 30, '#4f8ef7'], ['🤸', 'Stretch', 1, '#f472b6'], ['✏️', 'Writing', 30, '#a78bfa']];
    for (const s of [[560, 420], [300, 350]]) {
      await size(s);
      const got = [];
      for (const side of [-0.4, 0.4]) {
        await put(ttPlan(STRETCH, { secondsLeft: 1500 })); await page.waitForTimeout(400);
        const p = await ttPie(page, ik), sl = p.slices[1];
        if (!sl.pic) { got.push('no picture'); continue; }
        const mid = (sl.a0 + sl.a1) / 2, x = sl.pic.x + side * sl.pic.b * Math.cos(mid), y = sl.pic.y + side * sl.pic.b * Math.sin(mid);
        const pt = await page.evaluate(([ik, x, y]) => {
          const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth, svg = f.contentDocument.getElementById('pie'), b = svg.getBoundingClientRect();
          return { x: r.left + (b.left + +svg.getAttribute('data-cx') + x) * k, y: r.top + (b.top + +svg.getAttribute('data-cy') + y) * k };
        }, [ik, x, y]);
        await page.mouse.click(pt.x, pt.y);
        got.push(await eventually(() => ttIn(page, ik, () => state.activeIndex === 1), 1500) ? 'Stretch' : (['Reading', 'Stretch', 'Writing'])[await ttIn(page, ik, () => state.activeIndex)]);
      }
      ok(got.join() === 'Stretch,Stretch', `${label(s)}, paused: taps on Stretch's picture, 0.4 of its width either side of its middle line, pick Stretch (${got.join(', ')})`);
    }
    // 13. No red on the face, light and dark, running, paused, ringing, and All done; names and the countdown 4.5:1, each ✓ 3:1.
    await size([560, 420]);
    const colors = () => ttIn(page, ik, () => {
      const rgb = s => { const m = String(s).match(/[\d.]+/g); return m && m.length >= 3 && !/^none|url/.test(s) && (m.length < 4 || +m[3] > 0) ? m.slice(0, 3).map(Number) : null; };
      const hs = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; if (!d) return { h: 0, s: 0 }; const s = d / (1 - Math.abs(2 * l - 1)); const h = 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4); return { h, s }; };
      const red = c => { const q = c && hs(c); return !!q && q.s > 0.4 && (q.h <= 15 || q.h >= 345); };
      const lum = c => c.reduce((s, v, i) => { v /= 255; return s + [0.2126, 0.7152, 0.0722][i] * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); }, 0);
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const behind = e => { for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x).backgroundColor, v = rgb(c); if (v && !/rgba\(.*, 0\)$/.test(c)) return v; } return rgb(getComputedStyle(document.body).backgroundColor); };
      const vis = e => !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      const reds = [];
      for (const e of document.querySelectorAll('#view-timer, #view-timer *')) {
        if (!vis(e)) continue;
        const cs = getComputedStyle(e), own = Array.from(e.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
        for (const [k, on] of [['fill', e instanceof SVGElement], ['stroke', e instanceof SVGElement], ['color', own], ['backgroundColor', true]]) if (on && red(rgb(cs[k]))) reds.push(`${e.id || e.getAttribute('class') || e.tagName} ${k} ${cs[k]}`);
      }
      const low = [];
      for (const e of document.querySelectorAll('#names .name, #clock-task-time, #all-done, #clock-total-left')) if (vis(e)) { const q = ratio(rgb(getComputedStyle(e).color), behind(e)); if (q < 4.5) low.push(`${e.textContent.trim()} ${q.toFixed(2)}`); }
      for (const t of document.querySelectorAll('#pie path.tick')) { const i = t.closest('[data-i]').dataset.i, w = document.querySelector(`g.slice[data-i="${i}"] path:not(.tick):not(.outline)`), q = ratio(rgb(getComputedStyle(t).stroke), rgb(getComputedStyle(w).fill)); if (q < 3) low.push(`✓ ${i} ${q.toFixed(2)}`); }
      return { reds, low, ticks: document.querySelectorAll('#pie path.tick').length };
    });
    const STATES = [['running', ttSix()], ['paused', ttPlan(TT_SIX, { activeIndex: 3, secondsLeft: 460 })], ['ringing', ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 0, alarm: true })], ['All done', ttPlan(TT_SIX, { activeIndex: 5, secondsLeft: 0 })]];
    const off = [];
    for (const theme of ['light', 'dark']) {
      await setTheme(page, theme);
      for (const [what, d] of STATES) {
        await put(d); await page.waitForTimeout(400);
        const c = await colors();
        if (c.reds.length || c.low.length || !c.ticks) off.push(`${theme} ${what}: ${[...c.reds, ...c.low].join(', ') || 'no ✓'}`);
      }
    }
    ok(!off.length, `light and dark, running, paused, ringing, and All done: no red on the face, names and the countdown 4.5:1 or more, each ✓ 3:1 on its gray (${off.join(' | ') || 'all clear'})`);
    await setTheme(page, 'light');
    // 14. All done: every slice gray with its ✓, All done!, and one button, Start over. In Español, whole.
    const done = () => ttIn(page, ik, () => {
      const $ = id => document.getElementById(id), vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0, b = $('btn-playpause'), r = b.getBoundingClientRect();
      const fills = new Set(Array.from(document.querySelectorAll('g.slice'), g => getComputedStyle(g.querySelector('path:not(.tick):not(.outline)')).fill));
      return { ticks: document.querySelectorAll('#pie path.tick').length, slices: document.querySelectorAll('g.slice').length, fills: fills.size, fin: vis($('all-done')) ? $('all-done').textContent.trim() : '',
        buttons: ['btn-playpause', 'btn-next', 'btn-plus'].filter(id => vis($(id))).length, btn: b.textContent.replace(/\s+/g, ' ').trim(), icon: !!b.querySelector('svg'),
        whole: b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, cut: Board21.__audit().cut };
    });
    await put(ttPlan(TT_SIX, { activeIndex: 5, secondsLeft: 0 })); await page.waitForTimeout(400);
    let e = await done();
    ok(e.ticks === 6 && e.slices === 6 && e.fills === 1 && e.fin === 'All done!' && e.buttons === 1 && e.btn === 'Start over' && !e.icon, `All done: every slice gray with its ✓, “${e.fin}”, and one button, “${e.btn}”, with no icon (${JSON.stringify(e)})`);
    const ES = wordsOf('task-timer', 'es');
    ok(await setLanguage(page, ik, 'es') && await up(), 'Español from its menu');
    for (const s of [[560, 420], [300, 350]]) {
      await size(s);
      await put(ttPlan(TT_SIX, { activeIndex: 5, secondsLeft: 0 })); await page.waitForTimeout(400);
      e = await done();
      ok(e.btn === ES.t('controls.startOver') && e.whole && !e.cut.length && e.fin === ES.t('allDone'), `${label(s)}, Español: “${e.btn}” and “${e.fin}”, whole (${JSON.stringify(e)})`);
    }
    // 8. Long names, at 300 × 350: the current and next names whole, on more lines when they need them.
    const LONG_ES = ['Lectura independiente en silencio', 'Trabajo en grupos pequeños con la maestra', 'Escritura de párrafos y oraciones', 'Matemáticas con compañeros y compañeras', 'Problemas de matemáticas a resolver', 'Limpieza y organización del salón'].map((n, i) => [TT_SIX[i][0], n, TT_SIX[i][2], TT_SIX[i][3]]);
    for (const at of [0, 3]) {
      await put(ttRun(300000, at, LONG_ES)); await page.waitForTimeout(400);
      const a = await look(), shown = a.names.map(n => n.i);
      ok(shown.includes(at) && shown.includes(at + 1) && shown.length + a.dots.length === 6 && a.names.every(n => n.whole) && !a.cut.length,
        `300 × 350, Español, long names, ${LONG_ES[at][1]} current: it and the next show whole (${a.names.map(n => `${n.text}${n.whole ? '' : ' (cut)'}`).join(' | ')}; dots ${a.dots.join()})`);
    }
    ok(await setLanguage(page, ik, 'en') && await up(), 'English again');
    // 15. No activities: a dashed circle and + Add activity; a tap on the circle opens the editor.
    await size([560, 420]);
    await put(ttPlan([])); await page.waitForTimeout(400);
    const empty = await ttIn(page, ik, () => {
      const $ = id => document.getElementById(id), vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      return { dashed: !!document.querySelector('#pie circle[stroke-dasharray]'), buttons: ['btn-playpause', 'btn-next', 'btn-plus'].filter(id => vis($(id))).length, btn: $('btn-playpause').textContent.trim(), icon: !!$('btn-playpause').querySelector('svg') };
    });
    ok(empty.dashed && empty.buttons === 1 && empty.btn === 'Add activity' && empty.icon, `no activities: a dashed circle and one button, + ${empty.btn} (${JSON.stringify(empty)})`);
    const [pb] = await ttRects(page, ik, '#pie');
    if (pb) await page.mouse.click(pb.x + pb.w / 2, pb.y + pb.h / 2);
    ok(await eventually(() => ttIn(page, ik, () => !document.getElementById('view-edit').classList.contains('hidden'))), 'a tap on the circle opens the editor');
    await f.locator('#sheet-done').click();
    await f.locator('#view-edit .edit-header button').click(); await f.locator('#view-timer:not(.hidden)').waitFor();
    await size(['fill']);
    const lone = await ttIn(page, ik, () => { const b = document.getElementById('btn-playpause'); return { text: b.textContent.trim(), two: !!b.querySelector('.two'), whole: b.scrollWidth <= b.clientWidth + 1 }; });
    ok(lone.text === 'Add activity' && !lone.two && lone.whole, `no activities, filling the board with the corner clock on: Add activity on one line (${JSON.stringify(lone)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer: picture cards, typed activities, and the editor’s rows', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const ik = await addWin(page, 'task-timer');
    const f = ttFrame(page, ik), saved = async () => (await ttSaved(page, ik)) || { tasks: [] }, put = d => ttPut(page, ik, d), up = () => ttUp(page, ik);
    const size = async (w, h) => {
      if (w === 'fill') await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik);
      else await page.evaluate(([ik, w, h]) => { const B = window.__board21; B.setMaximized(ik, false); B.setRect(ik, { x: 300, y: 40, w, h: h + 40 }); B.focusWin(ik); }, [ik, w, h]);
      await page.waitForTimeout(500);
    };
    const editor = async () => { await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor(); };
    const done = async () => { await f.locator('#view-edit .edit-header button').click(); await f.locator('#view-timer:not(.hidden)').waitFor(); };
    const sheet = async () => { await f.locator('.editor-footer button.primary').click(); await f.locator('#sheet:not(.hidden)').waitFor(); };
    const list = async () => (await saved()).tasks.map(t => `${t.card || '-'} ${t.emoji} ${t.name} ${t.minutes}`).join(' | ');
    const row = i => f.locator('#tasks-list .task-card').nth(i);
    const menu = async i => { await row(i).locator('.btn-more').click(); await f.locator('#row-menu:not(.hidden)').waitFor(); };
    const act = async (i, what) => { await menu(i); await f.locator(`#row-menu [data-act="${what}"]`).click(); await page.waitForTimeout(250); };
    // A view (sel) as it shows: words cut off or outside the window, names wider than their box, and buttons under 48 px.
    const fit = sel => ttIn(page, ik, sel => {
      const root = document.querySelector(sel), vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.hidden');
      const small = [...root.querySelectorAll('button')].filter(vis).filter(b => { const r = b.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5; }).map(b => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 24));
      const boxes = [...root.querySelectorAll('input[type="text"]')].filter(vis).filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.value);
      return { size: innerWidth + ' × ' + innerHeight, small, boxes, cut: Board21.__audit().cut };
    }, sel);
    const whole = a => !a.small.length && !a.boxes.length && !a.cut.length;
    ok(await up(), '(the Task Timer starts)');

    // 1. Add activity opens the sheet: 22 class activities, each with its card's picture and minutes, and Type a name
    // first, in the accent.
    const EN = wordsOf('task-timer', 'en'), CARD = new Map(pictureCards().map(c => [c.key, c]));
    await f.locator('#btn-playpause').click();
    await f.locator('#sheet:not(.hidden)').waitFor();
    const tiles = await ttIn(page, ik, () => {
      const probe = document.createElement('i'); probe.style.color = 'var(--b21-accent)'; document.body.append(probe); const accent = getComputedStyle(probe).color; probe.remove();
      const t = document.getElementById('sheet-type');
      return { all: [...document.querySelectorAll('#sheet .sheet-card')].map(c => c === t ? ['type'] : [c.dataset.card, c.querySelector('.pic').textContent, c.querySelector('.min').textContent]),
        accent: getComputedStyle(t).borderTopColor === accent };
    });
    const unlike = tiles.all.slice(1).filter(([k, pic, min]) => !CARD.has(k) || pic !== CARD.get(k).pic || min !== EN.t('edit.minutes', { n: CARD.get(k).min }));
    ok(tiles.all.length === 23 && tiles.all[0][0] === 'type' && tiles.accent && !unlike.length,
      `Add activity opens a sheet of 22 activities, each with its card’s picture and minutes, and Type a name first, in the accent (${tiles.all.map(t => t.join(' ')).join(', ')}; unlike their card: ${unlike.map(t => t.join(' ')).join(', ') || 'none'})`);
    // Type a name's words read well on its tint with each of the six accents, in light theme.
    const setAccent = async a => { await openSettings(page, ['bg']); await page.click(`#settings [data-act="accent"][data-val="${a}"]`); await page.keyboard.press('Escape'); await page.waitForTimeout(400); };
    await setTheme(page, 'light');
    const low = [];
    for (const accent of ['blue', 'purple', 'red', 'orange', 'green', 'slate']) {
      await setAccent(accent);
      const [fg, bg] = await ttIn(page, ik, () => {
        const rgb = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`; };
        const t = document.getElementById('sheet-type');
        return [rgb(getComputedStyle(t.querySelector('.word')).color), rgb(getComputedStyle(t).backgroundColor)];
      });
      low.push(`${accent} ${contrast(fg, bg).toFixed(2)}:1 (${fg} on ${bg})`);
    }
    await setAccent('blue');
    ok(low.every(l => parseFloat(l.split(' ')[1]) >= 4.5), `Type a name’s words 4.5:1 or more on its tint with every accent, in light theme (${low.join(', ')})`);
    for (const [w, h] of [[560, 420], ['fill']]) {
      await size(w, h);
      const a = await fit('#sheet');
      ok(whole(a), `${a.size}: the sheet’s words whole, and every button 48 px or more (${JSON.stringify(a)})`);
    }
    await size(560, 420);
    // Tap several, then Done: each in its turn, with its card, its picture, its English name, and its minutes.
    for (const k of ['reading', 'writing', 'clean-up']) await f.locator(`#sheet .sheet-card[data-card="${k}"]`).click();
    const turns = await ttIn(page, ik, () => [...document.querySelectorAll('#sheet .sheet-card.on')].map(c => c.dataset.card + ' ' + c.querySelector('.turn').textContent).join(', '));
    ok(turns === 'reading 1, writing 2, clean-up 3', `each card tapped shows its turn (${turns})`);
    await f.locator('#sheet-done').click();
    ok(await eventually(async () => await list() === 'reading 📖 📖 Reading 20 | writing ✏️ ✏️ Writing 20 | clean-up 🧹 🧹 Clean up 5'), `Done adds them in that order (${await list()})`);

    // 2. The rows: the window grows while editing, and every word and button fits.
    const grown = await ttIn(page, ik, () => innerHeight);
    let a = await fit('#view-edit');
    ok(grown > 420 && whole(a), `${a.size}: the window grows while editing, and the rows’ words and buttons fit (${JSON.stringify(a)})`);
    // − and +, the number typed, and + held.
    await row(1).locator('.task-row-details .step-up').click(); await row(1).locator('.task-row-details .step-up').click(); await row(1).locator('.task-row-details .step-down').click();
    ok(await eventually(async () => (await saved()).tasks[1].minutes === 21), `+ twice and − once: Writing at 21 minutes (${await list()})`);
    await row(1).locator('.task-mins').fill('25');
    ok(await eventually(async () => (await saved()).tasks[1].minutes === 25), `the number typed: 25 minutes (${await list()})`);
    const plus = await row(1).locator('.task-row-details .step-up').boundingBox();
    await page.mouse.move(plus.x + plus.width / 2, plus.y + plus.height / 2); await page.mouse.down(); await page.waitForTimeout(1600); await page.mouse.up();
    ok(await eventually(async () => (await saved()).tasks[1].minutes >= 32), `+ held goes faster: 25 to ${(await saved()).tasks[1].minutes} in 1.6 s`);
    // The current activity's own time-left stepper.
    await row(0).locator('.task-left-row .step-down').click();
    ok(await eventually(async () => (await saved()).secondsLeft === 19 * 60), `its time-left − takes a minute off Reading’s time left (${(await saved()).secondsLeft} s)`);

    // 3. ⋯: six colors, Duplicate, Move up, Move down, and Delete: its name.
    await menu(1);
    const m = await ttIn(page, ik, () => { const el = document.getElementById('row-menu'); return { swatches: el.querySelectorAll('.swatch').length, items: [...el.querySelectorAll('[data-act]')].map(b => b.textContent.trim() + (b.disabled ? ' (off)' : '')).join(' | ') }; });
    a = await fit('#row-menu');
    ok(m.swatches === 6 && m.items === 'Duplicate | Move up | Move down | Delete: Writing' && whole(a), `⋯ has ${m.swatches} colors, ${m.items}, every button 48 px or more (${JSON.stringify(a)})`);
    await f.locator('#row-menu .swatch').nth(2).click();
    ok(await eventually(async () => (await saved()).tasks[1].color === '#a78bfa') && await f.locator('#row-menu').isHidden(), `a color picked: Writing turns purple, and ⋯ closes (${(await saved()).tasks[1].color})`);
    await act(1, 'copy');
    ok(await eventually(async () => (await saved()).tasks.map(t => t.card).join() === 'reading,writing,writing,clean-up'), `Duplicate: a second Writing after it (${await list()})`);
    await act(3, 'up');
    ok(await eventually(async () => (await saved()).tasks.map(t => t.card).join() === 'reading,writing,clean-up,writing'), `Move up: Clean up goes up one (${await list()})`);
    await act(0, 'down');
    let d;
    ok(await eventually(async () => { d = await saved(); return d.tasks.map(t => t.card).join() === 'writing,reading,clean-up,writing' && d.activeIndex === 1 && d.secondsLeft === 19 * 60; }),
      `Move down: Reading goes down one and stays the current activity, with its time left (${await list()}; ${d.activeIndex})`);
    await menu(0);
    const ends = await ttIn(page, ik, () => [...document.querySelectorAll('#row-menu [data-act]')].filter(b => b.disabled).map(b => b.dataset.act).join());
    await page.keyboard.press('Escape');
    await act(3, 'delete');
    ok(ends === 'up' && await eventually(async () => (await saved()).tasks.map(t => t.card).join() === 'writing,reading,clean-up'), `Move up is off on the top row, and Delete: Writing deletes it (${await list()})`);
    await done();
    ok(await ttIn(page, ik, () => innerHeight) === 420, 'Done: the window goes back to its size');

    // 4. Undo takes back a visit to the editor.
    const was = await list();
    await editor(); await act(0, 'down'); await done();
    ok(await eventually(async () => await list() !== was), `(Move down: ${await list()})`);
    await ttChoose(page, ik, 'undo');
    ok(await eventually(async () => await list() === was), `Undo after an editor change brings the order back (${await list()})`);

    // 5. Type a name asks for a name, then an emoji, on the board's emoji sheet: eight tabs and 48 px emoji.
    await editor(); await sheet();
    await f.locator('#sheet-type').click();
    ok(await eventually(() => ttIn(page, ik, pics => { const a = document.activeElement, rows = document.querySelectorAll('#tasks-list .task-card'), r = rows[rows.length - 1]; return !!a && a.classList.contains('task-name') && a.closest('.task-card') === r && a.value === '' && !pics.includes(r.querySelector('.btn-emoji-picker').textContent); }, [...CARD.values()].map(c => c.pic))),
      'Type a name adds a row with its name box ready, and a picture no card has');
    await page.keyboard.type('Spelling'); await page.keyboard.press('Enter');
    const picker = page.locator('#emoji-sheet .b21ep'), emo = page.locator('#emoji-sheet .b21ep-cell');
    const school = () => ttSchool(page);
    ok(await eventually(() => picker.isVisible()), 'Enter opens the board’s emoji sheet');
    const kb = { tabs: (await page.locator('#emoji-sheet .b21ep-tab').allTextContents()).map(t => t.trim()), small: (await emo.evaluateAll(els => els.slice(0, 40).filter(b => { const r = b.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5; }).length)) };
    ok(kb.tabs.length === 10 && kb.tabs.every(t => /\p{L}{3,}/u.test(t)) && !kb.small, `each tab has a word (${kb.tabs.join(', ')}), and the emoji are big (${kb.small} small)`);
    // (Its search starts with Spelling. ✕ clears it, so the tab's emoji show.)
    await school();
    const pick = await emo.nth(3).getAttribute('data-ch');
    await emo.nth(3).click();
    ok(await eventually(async () => { const t = (await saved()).tasks.slice(-1)[0]; return !!t && t.name === `${pick} Spelling` && t.emoji === pick && !('card' in t); }) && !(await page.locator('#emoji-sheet').count()),
      `the emoji picked: “${pick} Spelling”, saved with no card (${await list()})`);
    // A card's name typed over becomes the teacher's own, with no card.
    await row(0).locator('.task-name').fill('Writing workshop');
    ok(await eventually(async () => { const t = (await saved()).tasks[0]; return t.name === '✏️ Writing workshop' && !('card' in t); }), `a card’s name typed over drops the card (${await list()})`);
    // A name typed, with its emoji not picked yet: Done asks for it, even after a row above moved. Once it's picked, the
    // editor closes.
    await sheet(); await f.locator('#sheet-type').click();
    await page.keyboard.type('Recorder');
    await ttDelete(f, 0);
    await f.locator('#view-edit .edit-header button').click();
    const asked = await eventually(() => picker.isVisible(), 3000) && await f.locator('#view-edit').isVisible();
    if (asked) await school();   // (its search starts with Recorder)
    const pick2 = asked ? await emo.nth(5).getAttribute('data-ch') : '?';
    if (asked) await emo.nth(5).click();
    ok(asked && await eventually(() => f.locator('#view-timer').isVisible()) && await eventually(async () => (await saved()).tasks.slice(-1)[0].name === `${pick2} Recorder`),
      `Done asks for the emoji first, then closes the editor (${asked ? 'asked' : 'not asked'}; ${await list()})`);
    if (await f.locator('#view-edit').isVisible()) await done();

    // 6. In Українська: a card's name in the window's language, a typed name as typed, and the title bar in English.
    const CARDS = [{ card: 'reading', emoji: '📖', name: '📖 Reading', minutes: 20, color: '#4f8ef7' }, { emoji: '🔤', name: '🔤 Spelling', minutes: 10, color: '#14b8a6' }, { card: 'clean-up', emoji: '🧹', name: '🧹 Clean up', minutes: 5, color: '#a78bfa' }];
    const plan = (tasks, o = {}) => Object.assign({ totalMode: 'sum', totalMinutes: 60, tasks, activeIndex: 0, secondsLeft: tasks[0].minutes * 60, running: false, endsAt: null, alarm: false }, o);
    ok(await setLanguage(page, ik, 'uk') && await up(), 'Українська from its menu');
    const UK = wordsOf('task-timer', 'uk');
    await put(plan(CARDS, { running: true, endsAt: Date.now() + 600000, secondsLeft: 600 })); await page.waitForTimeout(500);
    const names = () => ttIn(page, ik, () => [...document.querySelectorAll('#names .name-tile .name')].map(e => e.textContent.trim()).join(' | '));
    const want = [UK.t('card.reading'), 'Spelling', UK.t('card.cleanUp')].join(' | ');
    ok(await eventually(async () => await names() === want) && /Reading$/.test(await ttTitle(page, ik)), `the names: ${await names()}; the title bar, in English: ${await ttTitle(page, ik)}`);
    await editor();
    const boxes = await ttIn(page, ik, () => [...document.querySelectorAll('#tasks-list .task-name')].map(i => i.value).join(' | '));
    ok(boxes === want, `the rows: ${boxes}`);
    await done();
    // Time's up in Українська: the next card's name in the window's language. Only a typed name is kept from a browser's
    // translation (translate="no"): over the face, under the pie, and in what screen readers hear.
    await ttIn(page, ik, () => { window.__said = []; const el = document.getElementById('said'); new MutationObserver(() => { if (el.textContent) window.__said.push(el.innerHTML); }).observe(el, { childList: true, subtree: true, characterData: true }); });
    const ended = async () => { const e0 = (await saved()).endedAt; return () => eventually(async () => { const x = await saved(); return x.alarm === true && x.endedAt !== e0; }, 5000); };
    await ttStop(page, ik);   // (time's up here waits for Start)
    let upNow = await ended();
    await put(plan(CARDS, { activeIndex: 1, running: true, endsAt: Date.now() + 1000, secondsLeft: 1 }));
    await upNow(); await page.waitForTimeout(400);
    const kept = await ttIn(page, ik, () => {
      const marked = el => [...el.childNodes].map(n => (n.nodeType === 1 && n.getAttribute('translate') === 'no' ? `[${n.textContent}]` : n.textContent)).join('');
      const next = document.getElementById('up-next');
      return { next: next.textContent.replace(/\s+/g, ' ').trim() + (next.getAttribute('translate') === 'no' ? ' (kept)' : ''),
        names: [...document.querySelectorAll('#names .name-tile .name')].map(e => e.textContent.trim() + (e.getAttribute('translate') === 'no' ? ' (kept)' : '')).join(' | '),
        said: window.__said.map(h => { const d = document.createElement('div'); d.innerHTML = h; return marked(d); }).join(' / ') };
    });
    ok(kept.next.endsWith(UK.t('card.cleanUp')) && kept.names === `${UK.t('card.reading')} | Spelling (kept) | ${UK.t('card.cleanUp')}` && kept.said.includes(UK.t('card.cleanUp')) && !kept.said.includes('['),
      `time’s up: the next card’s name in Українська, and only the typed name kept from translation (${JSON.stringify(kept)})`);
    // An activity that ends while the editor is open: + on its time left gives it that time, paused, and time's up goes.
    // Moved to the end, it ends the schedule: All done, as a reload shows it. Undo brings back the order and time's up.
    const local = () => ttIn(page, ik, () => ({ alarm: state.alarm, left: state.secondsLeft, running: state.running, i: state.activeIndex }));
    upNow = await ended();
    await put(plan(CARDS, { running: true, endsAt: Date.now() + 2500, secondsLeft: 3 }));
    await editor(); await upNow(); await page.waitForTimeout(300);
    await row(0).locator('.task-left-row .step-up').click();
    let mine2;
    ok(await eventually(async () => { d = await saved(); mine2 = await local(); return !d.alarm && !d.running && d.activeIndex === 0 && d.secondsLeft === 60 && !('endedAt' in d) && !mine2.alarm && mine2.left === 60; }),
      `at time’s up in the editor, + on its time left: Reading gets 1 minute, paused, and time’s up goes (${JSON.stringify({ i: d.activeIndex, alarm: d.alarm, running: d.running, left: d.secondsLeft, endedAt: d.endedAt, here: mine2 })})`);
    await done();
    const TWO = [CARDS[0], CARDS[2]];
    upNow = await ended();
    await put(plan(TWO, { running: true, endsAt: Date.now() + 2500, secondsLeft: 3 }));
    await editor(); await upNow(); await page.waitForTimeout(300);
    await act(0, 'down'); await done();
    const fin = await ttIn(page, ik, () => ({ done: !!document.getElementById('all-done') && !document.getElementById('all-done').closest('.hidden') && document.getElementById('all-done').getBoundingClientRect().width > 0,
      up: !!document.getElementById('times-up') && !document.getElementById('times-up').closest('.hidden') && document.getElementById('times-up').getBoundingClientRect().width > 0 }));
    d = await saved(); mine2 = await local();
    ok(d.tasks.map(t => t.card).join() === 'clean-up,reading' && d.activeIndex === 1 && !d.alarm && d.secondsLeft === 0 && !mine2.alarm && mine2.left === 0 && fin.done && !fin.up,
      `at time’s up in the editor, Move down on Reading, the last but one: All done here, as a reload shows it (${JSON.stringify({ tasks: d.tasks.map(t => t.card), i: d.activeIndex, alarm: d.alarm, left: d.secondsLeft, here: mine2, fin })})`);
    await ttChoose(page, ik, 'undo');
    ok(await eventually(async () => { d = await saved(); return d.tasks.map(t => t.card).join() === 'reading,clean-up' && d.alarm === true && d.activeIndex === 0; }),
      `Undo brings back the order and time’s up (${JSON.stringify({ tasks: d.tasks.map(t => t.card), i: d.activeIndex, alarm: d.alarm })})`);
    // An older release's activity (no card) shows as typed.
    await put(plan([{ emoji: '📖', name: '📖 Reading', minutes: 20, color: '#4f8ef7' }]));
    ok(await eventually(async () => await names() === 'Reading'), `an older release’s activity shows as typed (${await names()})`);
    // The sheet and the rows at the smallest window, every word whole.
    await size(300, 350);
    await editor(); await sheet();
    a = await fit('#sheet');
    ok(whole(a), `${a.size}, Українська: the sheet’s words whole, and every button 48 px or more (${JSON.stringify(a)})`);
    for (const k of ['social-studies', 'morning-meeting', 'small-group', 'read-aloud', 'science', 'library', 'recess', 'center']) await f.locator(`#sheet .sheet-card[data-card="${k}"]`).click();
    await f.locator('#sheet-done').click();
    // (opened again from its menu: the window grows after the rows are drawn)
    await done(); await editor();
    await eventually(() => ttIn(page, ik, () => innerWidth >= 420 && innerHeight >= 480)); await page.waitForTimeout(300);
    a = await fit('#view-edit');
    ok(whole(a), `${a.size}, Українська, opened from its menu: the rows’ words whole, and every button 48 px or more (${JSON.stringify(a)})`);
    // A finger scroll of the list that starts on a − scrolls it, and leaves the minutes as they were.
    const mins = async () => (await saved()).tasks.map(t => t.minutes).join();
    const was2 = await mins(), cdp = await ctx.newCDPSession(page);
    const at = await ttIn(page, ik, () => {
      const l = document.getElementById('tasks-list'), lr = l.getBoundingClientRect();
      l.scrollTop = 0;
      const b = [...l.querySelectorAll('.task-row-details .step-down')].map(e => e.getBoundingClientRect()).find((r, i) => i > 0 && r.top > lr.top && r.bottom < lr.bottom - 10);
      return b && { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    });
    const pt = at && await page.evaluate(([ik, at]) => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth; return { x: r.left + at.x * k, y: r.top + at.y * k }; }, [ik, at]);
    if (pt) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
      for (let i = 1; i <= 12; i++) { await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pt.x, y: pt.y - 12 * i }] }); }
      await page.waitForTimeout(16); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(900);
    }
    const scrolled = await ttIn(page, ik, () => Math.round(document.getElementById('tasks-list').scrollTop));
    ok(!!pt && scrolled > 0 && await mins() === was2, `a finger scroll from a − scrolls the list (${scrolled} px) and leaves the minutes as they were (${was2}, now ${await mins()})`);
    await cdp.detach();
    await done();
    // The emoji sheet in Русский beside the smallest window: every tab's word whole.
    ok(await setLanguage(page, ik, 'ru') && await up(), 'Русский from its menu');
    await editor();
    await row(0).locator('.btn-emoji-picker').click(); await page.locator('#emoji-sheet .b21ep').waitFor(); await page.waitForTimeout(300);
    const cutKb = await page.locator('#emoji-sheet').evaluate(h => {
      const sh = h.shadowRoot, rr = sh.querySelector('.b21ep-tabs').getBoundingClientRect();
      return [...sh.querySelectorAll('.b21ep-tab')].filter(t => { const w = t.querySelector('span'), r = w.getBoundingClientRect(); return t.getBoundingClientRect().right > rr.right + 0.5 || (r.width > 2 && w.scrollWidth > w.clientWidth + 1); }).map(t => t.textContent.trim());
    });
    ok(!cutKb.length, `Русский, ${await ttIn(page, ik, () => innerWidth + ' × ' + innerHeight)}: the board’s emoji sheet, every tab’s word whole (${cutKb.join(' | ') || 'whole'})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await done();
    // A new schedule in Русский: the face's Add activity opens the sheet as the window grows. Its words are whole from the
    // first look, and at another size.
    await put({ totalMode: 'sum', totalMinutes: 60, tasks: [], activeIndex: 0, secondsLeft: 0, running: false, endsAt: null, alarm: false }); await page.waitForTimeout(400);
    await f.locator('#btn-playpause').click(); await f.locator('#sheet:not(.hidden)').waitFor();
    await eventually(() => ttIn(page, ik, () => innerWidth >= 420 && innerHeight >= 480)); await page.waitForTimeout(300);
    a = await fit('#sheet');
    await size(638, 480);
    const b2 = await fit('#sheet');
    ok(whole(a) && whole(b2), `Русский, a new schedule: the sheet’s words whole at ${a.size} and ${b2.size}, and every button 48 px or more (${JSON.stringify([a, b2])})`);
    await f.locator('#sheet-done').click(); await done();

    // 7. Board history's line uses the activities' English names.
    const line = await page.evaluate(d => window.__board21.history.lines['task-timer'](d), plan(CARDS));
    ok(line === 'Reading, Spelling, Clean up', `Board history’s line names them in English (“${line}”)`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // The emoji picker the board draws for every widget (Board21.pickEmoji), from the Task Timer's editor: a typed
  // activity's emoji, Done asking for it, and a row's picture. Each opens the board's sheet beside the window.
  ['Task Timer: the emoji picker (a typed activity’s emoji from the board’s sheet beside its window, the emoji following its name, Done asking once through the sheet, a row’s picture keeping its card, Undo after a pick, a keycap after a reload, and Lock)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const ik = await addWin(page, 'task-timer');
    const f = ttFrame(page, ik), saved = async () => (await ttSaved(page, ik)) || { tasks: [] }, up = () => ttUp(page, ik);
    ok(await up(), '(the Task Timer starts)');
    await page.evaluate(ik => { const B = window.__board21; B.setRect(ik, { x: 120, y: 60, w: 420, h: 520 }); B.focusWin(ik); }, ik); await page.waitForTimeout(400);
    const EN = wordsOf('task-timer', 'en');
    const editor = async () => { await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor(); };
    const done = async () => { await f.locator('#view-edit .edit-header button').click(); await page.waitForTimeout(400); };
    const typed = async () => { await f.locator('.editor-footer button.primary').click(); await f.locator('#sheet-type').click(); };
    const row = i => f.locator('#tasks-list .task-card').nth(i);
    const pic = i => row(i).locator('.btn-emoji-picker').textContent();
    const list = async () => (await saved()).tasks.map(t => `${t.card || '-'} ${t.emoji} ${t.name}`).join(' | ');
    const sheet = page.locator('#emoji-sheet .b21ep');
    const opened = () => sheet.waitFor({ timeout: 5000 }).then(() => page.waitForTimeout(300)).then(() => true, () => false);
    const shut = async () => { await page.waitForTimeout(300); return !(await page.locator('#emoji-sheet').count()); };
    const cell = ch => page.locator(`#emoji-sheet .b21ep-cell[data-ch="${ch}"]`).first();
    const school = () => ttSchool(page);
    const current = () => page.locator('#emoji-sheet .b21ep-cell[aria-current="true"]').first().getAttribute('data-ch').catch(() => null);
    const box = async loc => { const b = await loc.boundingBox(); return b ? { l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height, w: b.width, h: b.height } : null; };
    const suggest = text => ttIn(page, ik, t => Board21.suggestEmoji(t), text);
    const view = () => ttIn(page, ik, () => state.view);

    // 1. Type a name: the emoji follows the name once typing pauses, from 3 letters, whole words only; with no match, ✨.
    await editor(); await f.locator('#sheet:not(.hidden)').waitFor();
    await f.locator('#sheet .sheet-card[data-card="reading"]').click(); await f.locator('#sheet-done').click();
    await typed();
    const story = await suggest('Story time'), spell = await suggest('Spelling');
    await page.keyboard.type('St'); await page.waitForTimeout(900);
    const two = await pic(1);
    await page.keyboard.type('ory time');
    const right = await pic(1);
    await page.waitForTimeout(900);
    const after = [await pic(1), (await saved()).tasks[1].name];
    await f.locator('.task-name').nth(1).fill('Xyzzq'); await page.waitForTimeout(900);
    const none = await pic(1);
    await f.locator('.task-name').nth(1).fill('Story time'); await page.waitForTimeout(900);
    ok(story && story !== '✨' && two === '✨' && right === '✨' && after[0] === story && after[1] === `${story} Story time` && none === '✨' && await pic(1) === story,
      `the emoji follows a typed name once typing pauses, from 3 letters, and a name with no match keeps ✨ (St: ${two}; at once: ${right}; then ${after.join(', ')}; Xyzzq: ${none})`);

    // A tap on the board, outside the window, asks nothing. Back in the name box, Enter asks for its emoji (2).
    await page.mouse.click(1250, 720); await page.waitForTimeout(700);
    const boardTap = await page.locator('#emoji-sheet').count();
    ok(!boardTap && await view() === 'edit', `a tap on the board while a name is typed doesn’t open the sheet (${boardTap})`);
    await f.locator('.task-name').nth(1).click();

    // 2. Enter asks for its emoji: the board's sheet beside the window, at its own size, the emoji it has now chosen.
    await f.locator('.task-name').nth(1).press('Enter');
    const up1 = await opened();
    const wr = await box(page.locator(`.win[data-ikey="${ik}"]`)), sr = up1 ? await box(sheet) : null, c0 = up1 ? await box(page.locator('#emoji-sheet .b21ep-cell').first()) : null;
    const name = up1 ? await sheet.getAttribute('aria-label') : '', now = up1 ? await current() : null;
    const inFrame = await ttIn(page, ik, () => document.querySelectorAll('#emoji-keyboard-modal, .gboard-emoji-btn, .gboard-tab-btn').length);
    ok(up1 && sr.l >= wr.r && Math.abs(sr.t - Math.max(8, wr.t)) < 2 && sr.r <= 1366 && sr.b <= 768 && sr.w > 400 && c0.w >= 47.5 && c0.h >= 47.5 && name === EN.t('card.emoji') && now === story && !inFrame,
      `Enter in a typed name opens the board’s sheet beside the window, level with its top, named “${name}”, with ${now} chosen, and no keyboard of its own (window ${wr && Math.round(wr.l)}–${wr && Math.round(wr.r)} × ${wr && Math.round(wr.t)}, sheet ${sr && Math.round(sr.l)}–${sr && Math.round(sr.r)} × ${sr && Math.round(sr.t)}, emoji ${c0 && Math.round(c0.w)} px; ${inFrame} old keys)`);
    // A pick: the row has it, saved with no card, and the keyboard is back in the window. The emoji stops following.
    // (Its search starts with Story time. ✕ clears it, so the tab's emoji show.)
    if (up1) { await school(); await cell('📚').click(); }
    await page.waitForTimeout(400);
    const picked = [await shut(), await pic(1), (await saved()).tasks[1], await page.evaluate(ik => document.activeElement === window.__board21.state.wins.get(ik).iframe, ik) && await ttIn(page, ik, () => document.activeElement.classList.contains('btn-emoji-picker') && document.activeElement.closest('.task-card').dataset.index === '1')];
    await f.locator('.task-name').nth(1).fill('Spelling'); await page.waitForTimeout(900);
    ok(picked[0] && picked[1] === '📚' && picked[2].name === '📚 Story time' && picked[2].emoji === '📚' && !('card' in picked[2]) && picked[3] && await pic(1) === '📚' && spell !== '📚',
      `a pick closes the sheet, the row shows it and saves it with no card, the keyboard is back on the row’s picture, and the emoji no longer follows the name (${await list()})`);

    // 3. A row's picture: a card's row keeps its card when only its picture changes.
    await row(0).locator('.btn-emoji-picker').click();
    const up2 = await opened(), was0 = up2 ? await current() : null;
    if (up2) { await school(); await cell('🎨').click(); }   // (its search starts with Reading)
    await page.waitForTimeout(400);
    let t0 = (await saved()).tasks[0];
    ok(up2 && was0 === '📖' && await shut() && await pic(0) === '🎨' && t0.card === 'reading' && t0.emoji === '🎨' && t0.name === '🎨 Reading',
      `a card row’s picture opens the sheet with ${was0} chosen, and a pick keeps its card (${await list()})`);
    // ✕ and a tap outside close it with nothing changed.
    await row(0).locator('.btn-emoji-picker').click(); await opened();
    await page.locator('#emoji-sheet .b21ep-close').click();
    const x1 = [await shut(), await pic(0)];
    await row(0).locator('.btn-emoji-picker').click(); await opened();
    await page.mouse.click(1250, 720);
    const x2 = [await shut(), await pic(0), await view()];
    ok(x1[0] && x1[1] === '🎨' && x2[0] && x2[1] === '🎨' && x2[2] === 'edit', `✕ and a tap outside close the sheet with nothing picked, and the editor stays open (${x1.join(', ')}; ${x2.join(', ')})`);
    await done();
    ok(await view() === 'timer', 'Done, with the typed name’s emoji picked already, closes the editor at once');

    // 4. Undo after a pick: the picture as it was.
    const before = await list();
    await editor();
    await row(1).locator('.btn-emoji-picker').click(); await opened();
    await page.locator('#emoji-sheet .b21ep-search input').fill('rainbow'); await page.waitForTimeout(300);
    if (await cell('🌈').count()) await cell('🌈').click();
    await page.waitForTimeout(300);
    await done();
    const changed = await list();
    await ttChoose(page, ik, 'undo');
    ok(/🌈 🌈 Spelling/.test(changed) && await eventually(async () => await list() === before), `Undo after a pick brings the picture back (${changed}; then ${await list()})`);

    // 5. Done asks once for a typed name's emoji, through the sheet. ✕ closes the editor without one, and so does a tap
    // outside; the next Done closes it at once.
    await editor(); await typed();
    await page.keyboard.type('Recorder');
    await f.locator('#view-edit .edit-header button').click();
    const up3 = await opened(), stillEdit = await view();
    if (up3) await page.locator('#emoji-sheet .b21ep-close').click();
    await page.waitForTimeout(400);
    const rec = (await saved()).tasks.slice(-1)[0];
    const recEmoji = (await suggest('Recorder')) || '✨';
    ok(up3 && stillEdit === 'edit' && await shut() && await view() === 'timer' && rec.name === `${recEmoji} Recorder`,
      `Done asks for the typed name’s emoji on the sheet, the editor open behind it; ✕ closes both, with the emoji that followed the name (${rec.name})`);
    await editor(); await done();
    ok(await page.locator('#emoji-sheet').count() === 0 && await view() === 'timer', 'the next Done asks nothing and closes the editor');
    await editor(); await typed();
    await page.keyboard.type('Lunch bunch');
    await f.locator('#view-edit .edit-header button').click();
    const up4 = await opened();
    await page.mouse.click(1250, 720);
    ok(up4 && await shut() && await eventually(async () => await view() === 'timer'), 'a tap outside the sheet Done opened closes it, and the editor too');

    // 6. A keycap picked stays after a reload.
    await editor();
    await row(0).locator('.btn-emoji-picker').click(); await opened();
    await page.locator('#emoji-sheet .b21ep-tab[data-tab="symbols"]').click(); await page.waitForTimeout(200);
    if (await cell('1️⃣').count()) await cell('1️⃣').click();
    await page.waitForTimeout(300);
    await done();
    await page.reload(); await boardUp(page); await up();
    t0 = (await saved()).tasks[0];
    const shown0 = await ttIn(page, ik, () => state.tasks[0].emoji + ' ' + state.tasks[0].card);
    ok(t0.emoji === '1️⃣' && t0.name === '1️⃣ Reading' && shown0 === '1️⃣ reading', `a keycap picked is kept after a reload (${t0.name}; ${shown0})`);

    // 7. Locked: the sheet never opens. An editor that's open closes, and one with no activities still takes them.
    await editor(); await typed(); await page.keyboard.type('Spelling');
    await lockBoard(page, 'widgets'); await page.waitForTimeout(700);
    const l1 = [await page.locator('#emoji-sheet').count(), await view(), (await saved()).tasks.some(t => t.name.includes('Spelling'))];
    await unlockBoard(page);
    await ttPut(page, ik, ttPlan([]));
    await lockBoard(page, 'widgets');
    await editor(); await ttTyped(f); await page.keyboard.type('Spelling'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
    const l2 = [await page.locator('#emoji-sheet').count(), await view()];
    await row(0).locator('.btn-emoji-picker').click(); await page.waitForTimeout(700);
    const l3 = await page.locator('#emoji-sheet').count();
    await f.locator('#view-edit .edit-header button').click(); await page.waitForTimeout(500);
    ok(l1.join() === '0,timer,true' && l2.join() === '0,edit' && !l3 && await page.locator('#emoji-sheet').count() === 0 && await view() === 'timer',
      `on a locked board an open editor closes with what was typed, and with no activities, Enter, a row’s picture, and Done never open the sheet (${l1.join(', ')}; ${l2.join(', ')}; ${l3}; ${await list()})`);
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Task Timer: Start, Next, and +1:00 on the face, the rest in its menu, and Undo', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // Every oscillator the widget starts, counted: an alarm set or rung starts two.
    await ctx.addInitScript(() => {
      const Real = window.AudioContext; window.__starts = 0;
      window.AudioContext = function () { const c = new Real(), mk = c.createOscillator.bind(c); c.createOscillator = () => { const o = mk(), s = o.start.bind(o); o.start = at => { window.__starts++; return s(at); }; return o; }; return c; };
    });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);   // (the board's default shape and Size)
    const ik = await addWin(page, 'task-timer');
    const f = ttFrame(page, ik), saved = async () => (await ttSaved(page, ik)) || { tasks: [] }, put = d => ttPut(page, ik, d), up = () => ttUp(page, ik);
    ok(await up(), '(the Task Timer starts)');
    // 10. A new window opens at 560 × 420.
    const first = await contentOf(page, ik);
    ok(first.w === 560 && first.h === 420, `a new window opens at 560 × 420 (${first.w} × ${first.h})`);
    const size = async (w, h) => {
      if (w === 'fill') await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik);
      else await page.evaluate(([ik, w, h]) => { const B = window.__board21; B.setMaximized(ik, false); B.setRect(ik, { x: 300, y: 60, w, h: h + 40 }); B.focusWin(ik); }, [ik, w, h]);
      await page.waitForTimeout(500);
    };
    const st = () => ttIn(page, ik, () => ({ i: state.activeIndex, running: state.running, alarm: state.alarm, left: secsLeft(), endsAt: state.endsAt, undo: (state.undo || []).length }));
    // (A tap on something the face doesn't have taps nothing.)
    const click = async sel => { const l = f.locator(sel); if (await l.count()) await l.first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(150); };
    const tap = id => click('#' + id);
    const undo = async () => { await ttChoose(page, ik, 'undo'); await page.waitForTimeout(400); };   // (more than 350 ms apart)
    const face = () => ttIn(page, ik, () => {
      const $ = id => document.getElementById(id), vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      const bs = ['btn-playpause', 'btn-next', 'btn-plus'].filter(id => vis($(id))).map(id => { const r = $(id).getBoundingClientRect(); return { id, x: r.left, y: r.top, w: r.width, h: r.height, text: $(id).textContent.trim(), aria: $(id).getAttribute('aria-label'), off: $(id).disabled }; });
      return { bs, time: $('clock-task-time').textContent };
    });
    const btnRules = (a, wide) => {
      const [big, nx, pl] = a.bs, apart = (p, q) => Math.max(p.x - q.x - q.w, q.x - p.x - p.w, p.y - q.y - q.h, q.y - p.y - p.h);
      return a.bs.length === 3 && big.id === 'btn-playpause' && big.h >= 48 - 0.01 && nx.w >= 48 - 0.01 && nx.h >= 48 - 0.01 && pl.w >= (wide ? 56 : 48) - 0.01 && pl.h >= 48 - 0.01 &&
        apart(big, nx) >= 4 - 0.01 && apart(nx, pl) >= 4 - 0.01 && apart(big, pl) >= 4 - 0.01 && nx.aria === 'Next' && pl.text === '+1:00' && pl.aria === 'Add one minute';
    };
    // 1. Running, paused, and ringing: three buttons, 48 px or more, 4 px apart. Next by its icon alone in a narrow window.
    for (const [what, d] of [['running', ttSix()], ['paused', ttPlan(TT_SIX, { activeIndex: 3, secondsLeft: 460 })], ['ringing', ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 0, alarm: true })]]) {
      await put(d); await page.waitForTimeout(300);
      const a = await face();
      ok(btnRules(a, true), `560 × 420, ${what}: the big button, Next, and +1:00, 48 px or more and 4 px or more apart (${JSON.stringify(a.bs)})`);
    }
    await put(ttSix());
    await size(300, 350);
    let a = await face();
    ok(btnRules(a, false) && a.bs[1].text === '', `300 × 350: Next is its icon alone, named Next (${JSON.stringify(a.bs)})`);
    await size('fill');
    a = await face();
    ok(btnRules(a, true) && a.bs[1].text === 'Next', `filling the board: Next shows its word (${JSON.stringify(a.bs)})`);
    await size(560, 420);
    // 2. Next.
    let s, d;
    await put(ttSix()); await tap('btn-next');
    ok(await eventually(async () => { s = await st(); return s.i === 3 && s.running && Math.abs(s.left - 720) <= 1; }), `Next while running: Partner work at 12:00, running (${JSON.stringify(s)})`);
    await put(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 })); await tap('btn-next');
    ok(await eventually(async () => { s = await st(); return s.i === 3 && !s.running && s.left === 720; }), `Next while paused: Partner work at 12:00, paused (${JSON.stringify(s)})`);
    await put(ttRun(60000, 5, TT_SIX)); await tap('btn-next');
    ok(await eventually(async () => { s = await st(); return s.i === 5 && !s.running && !s.alarm && s.left === 0; }) && await f.locator('#all-done').isVisible(), `Next on the last: All done (${JSON.stringify(s)})`);
    // 3. +1:00.
    await put(ttSix()); await page.waitForTimeout(200);
    const e0 = (await st()).endsAt;
    await tap('btn-plus');
    ok(await eventually(async () => Math.abs((d = await saved()).endsAt - e0 - 60000) <= 1000), `+1:00 while running: it ends 60 s later (${d.endsAt - e0} ms)`);
    await put(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 720 })); await tap('btn-plus');
    const used = () => ttIn(page, ik, () => { const done = getComputedStyle(document.querySelector('g.slice[data-i="0"] path')).fill; return Array.from(document.querySelectorAll('g.slice.now path:not(.tick):not(.outline)')).some(p => getComputedStyle(p).fill === done); });
    ok(await eventually(async () => (await face()).time === '13:00') && !await used(), `+1:00 paused at 12:00: 13:00, and no gray in its slice (${(await face()).time})`);
    await put(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 720 + 3600 })); await page.waitForTimeout(300);
    a = await face();
    ok(a.bs[2] && a.bs[2].off && a.time === '1:12:00', `at 60 added minutes, +1:00 is greyed out (${a.time}, ${a.bs[2] && a.bs[2].off ? 'off' : 'on'})`);
    // 4. Time's up: Start, with the next activity's time; Next skips the one shown; +1:00 runs the ended activity for 1:00.
    const RING = ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 0, alarm: true });
    await put(RING); await page.waitForTimeout(300);
    a = await face();
    ok(a.bs[0].text === 'Start' && a.time === '12:00', `time’s up: the big button reads “${a.bs[0].text}”, with Partner work’s time (${a.time})`);
    await tap('btn-next');
    ok(await eventually(async () => { s = await st(); return !s.alarm && s.i === 4 && !s.running && s.left === 720; }), `time’s up, Next skips Partner work: Math at 12:00, paused (${JSON.stringify(s)})`);
    await put(RING); await page.waitForTimeout(300); await tap('btn-plus');
    ok(await eventually(async () => { d = await saved(); return !d.alarm && d.activeIndex === 2 && d.running && Math.abs(d.endsAt - Date.now() - 60000) <= 1500; }), `time’s up, +1:00 runs Writing with 01:00 left (${JSON.stringify({ i: d.activeIndex, running: d.running, left: d.endsAt && d.endsAt - Date.now() })})`);
    // 5. Taps on the face.
    await put(ttSix()); await page.waitForTimeout(300);
    const [pb = { x: 0, y: 0, w: 0, h: 0 }] = await ttRects(page, ik, '#pie');
    const mid = await ttIn(page, ik, () => { const p = document.getElementById('pie'), b = p && p.getBoundingClientRect(); return p ? { x: +p.getAttribute('data-cx') / b.width, y: +p.getAttribute('data-cy') / b.height } : { x: 0.5, y: 0.5 }; });
    await page.mouse.click(pb.x + pb.w * mid.x, pb.y + pb.h * mid.y); await page.waitForTimeout(300);
    s = await st();
    ok(s.running && s.i === 2, `running, a tap in the middle of the pie doesn't pause (${JSON.stringify(s)})`);
    const p4 = await ttSlice(page, ik, 4);
    await page.mouse.click(p4.x, p4.y); await click('#names .name-tile[data-i="4"]'); await page.waitForTimeout(300);
    s = await st();
    const dis = await ttIn(page, ik, () => { const t = document.querySelector('#names .name-tile[data-i="4"]'); return t && t.getAttribute('aria-disabled'); });
    ok(s.running && s.i === 2 && dis === 'true', `running, a tap on Math's slice or name does nothing, and names are aria-disabled (${JSON.stringify(s)}, ${dis})`);
    await put(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 })); await page.waitForTimeout(300);
    await page.mouse.click(pb.x + pb.w * mid.x, pb.y + pb.h * mid.y); await page.waitForTimeout(300);
    ok(!(await st()).running, 'paused, a tap in the middle of the pie doesn\'t start it');
    await put(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 })); await page.waitForTimeout(300);
    await click('#names .name-tile[data-i="4"]');
    ok(await eventually(async () => { s = await st(); return s.i === 4 && !s.running && s.left === 720; }), `paused, a tap on Math's name picks it, at 12:00 (${JSON.stringify(s)})`);
    await put(RING); await page.waitForTimeout(300);
    const p1 = await ttSlice(page, ik, 1);
    await page.mouse.click(p1.x, p1.y); await page.waitForTimeout(400);
    ok((await st()).alarm, 'time’s up, a tap on the pie leaves it waiting for Start');
    // 6. The menu.
    await put(ttPlan(TT_SIX)); await page.waitForTimeout(300);
    let menu = await ttMenu(page, ik);
    ok(menu.startsWith('Undo (off) | Start over (off) | Reset activity (off) | Edit schedule… |'), `at the first activity's full time: ${menu}`);
    await put(ttSix()); await tap('btn-next');
    await eventually(async () => (await saved()).activeIndex === 3);
    await put(Object.assign({}, await saved(), { endsAt: Date.now() + 600000 })); await page.waitForTimeout(300);
    menu = await ttMenu(page, ik);
    ok(menu.startsWith('Undo | Start over | Reset activity | Edit schedule… |'), `running partway, after a Next: ${menu}`);
    const e6 = (await st()).endsAt;
    await ttChoose(page, ik, 'open_edit'); await page.waitForTimeout(400);
    s = await st();
    ok(await f.locator('#view-edit').isVisible() && s.running && s.endsAt === e6 && await ttMenu(page, ik) === 'Done', `Edit schedule… opens the editor, it keeps running, and its menu is Done (${await ttMenu(page, ik)})`);
    await put(Object.assign({}, await saved(), { running: false, endsAt: null, secondsLeft: 0, alarm: true }));
    ok(await eventually(() => ttIn(page, ik, () => state.alarm === true)) && await ttMenu(page, ik) === 'Done', `time’s up in the editor: ${await ttMenu(page, ik)}`);
    await ttChoose(page, ik, 'done_edit'); await page.waitForTimeout(300);
    // 7. Undo.
    const fresh = o => Object.assign(o, { undo: [] });
    await put(fresh(ttSix())); await page.waitForTimeout(200);
    const e7 = (await st()).endsAt;
    await tap('btn-next');
    const moved = (await st()).i === 3;
    await undo();
    ok(moved && await eventually(async () => { s = await st(); return s.i === 2 && s.running && s.endsAt === e7; }), `Next, then Undo: Writing again, running, with its old end time (${moved ? 'moved on' : 'Next did nothing'}, then ${s.endsAt - e7} ms)`);
    await tap('btn-plus'); await tap('btn-plus');
    const later = (await st()).endsAt - e7;
    await undo(); await undo();
    ok(later === 120000 && await eventually(async () => (await st()).endsAt === e7), `+1:00 twice, then Undo twice: back to the first end time (${later} ms later, then ${(await st()).endsAt - e7} ms)`);
    const back = [];
    for (const [what, act] of [['Start over', () => ttChoose(page, ik, 'start_over')], ['Reset activity', () => ttChoose(page, ik, 'reset_task')], ['a name picked', () => click('#names .name-tile[data-i="4"]')]]) {
      await put(fresh(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 }))); await page.waitForTimeout(300);
      await act(); await page.waitForTimeout(300);
      const mid7 = await st();
      await undo();
      s = await st();
      if (!(mid7.i !== 2 || mid7.left !== 300) || s.i !== 2 || s.left !== 300 || s.running) back.push(`${what}: ${JSON.stringify(mid7)} then ${JSON.stringify(s)}`);
    }
    ok(!back.length, `Start over, Reset activity, and a name picked: each taken back by Undo (${back.join(' | ') || 'all three'})`);
    await put(fresh(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 }))); await page.waitForTimeout(300);
    const before = JSON.stringify(ttPlan(TT_SIX).tasks);
    await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor();
    await f.locator('.task-name').first().fill('Story'); await page.waitForTimeout(500);
    await ttDelete(f, 4); await page.waitForTimeout(300);
    await ttChoose(page, ik, 'done_edit'); await page.waitForTimeout(400);
    d = await saved();
    const mid7 = d.tasks.map(t => t.name).join(', ');
    await undo();
    d = await saved();
    ok(mid7.startsWith('📖 Story') && !mid7.includes('Math') && JSON.stringify(d.tasks) === before && d.activeIndex === 2 && d.secondsLeft === 300, `an editor visit that renames one activity and deletes another, then one Undo: the whole schedule back (${mid7} → ${d.tasks.map(t => t.name).join(', ')})`);
    // A restored end that has passed: time's up, with what's next, and no new sound.
    await put(fresh(ttPlan(TT_SIX, { activeIndex: 3, secondsLeft: 600 }))); await page.waitForTimeout(300);
    await tap('btn-playpause');   // (Start: the sound gets ready)
    await eventually(async () => (await saved()).running);
    await put(Object.assign({}, await saved(), { undo: [{ activeIndex: 2, secondsLeft: 100, running: true, endsAt: Date.now() - 5000, alarm: false }] })); await page.waitForTimeout(300);
    const n0 = await ttIn(page, ik, () => window.__starts);
    await undo(); await page.waitForTimeout(800);
    s = await st();
    const n1 = await ttIn(page, ik, () => window.__starts);
    ok(s.alarm && s.i === 2 && (await face()).time === '12:00' && n1 === n0, `an end that has passed comes back as time’s up, with Partner work’s time, and no new sound (${JSON.stringify(s)}, ${n1 - n0} oscillators started)`);
    // Two Undos within 350 ms are one tap. After 21 changes, 20 are kept.
    await put(fresh(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 }))); await page.waitForTimeout(300);
    for (let i = 0; i < 21; i++) await click('#btn-plus');
    ok(await eventually(async () => { d = await saved(); return d.secondsLeft === 300 + 21 * 60 && (d.undo || []).length === 20; }), `after 21 changes, 20 are kept (${(d.undo || []).length})`);
    await page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); w.post('menu', { id: 'undo' }); w.post('menu', { id: 'undo' }); }, ik);
    ok(await eventually(async () => { d = await saved(); return d.secondsLeft === 300 + 20 * 60 && (d.undo || []).length === 19; }), `two Undos within 350 ms take back one change (${d.secondsLeft} s left, ${(d.undo || []).length} kept)`);
    ok(Array.isArray(d.undo) && d.undo.length && d.undo.every(u => !('tasks' in u)), 'a step that didn\'t edit the schedule saves no activities');
    // A reload keeps Undo. A second tab's Undo takes back a change made in the first, and one copy keeps the alarm.
    await page.reload(); await boardUp(page); await up();
    await undo();
    ok(await eventually(async () => (await saved()).secondsLeft === 300 + 19 * 60), `after a reload, Undo still works (${(await saved()).secondsLeft} s left)`);
    await tap('btn-playpause');   // (Start, here: the alarm is set in this tab)
    await eventually(async () => (await saved()).running);
    await tap('btn-next');
    await eventually(async () => (await saved()).activeIndex === 3);
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push(e.message));
    await B.goto(BASE); await boardUp(B); await ttUp(B, ik);
    await ttChoose(B, ik, 'undo');
    ok(await eventually(async () => { d = await saved(); return d.activeIndex === 2 && d.running; }), `a second tab's Undo takes back the Next made in the first (${d.activeIndex}, ${d.running ? 'running' : 'stopped'})`);
    const held = async () => [await ttIn(page, ik, () => !!alarm), await ttIn(B, ik, () => !!alarm)];
    await page.waitForTimeout(400);
    let h = await held();
    ok(h[0] && !h[1], `and only the first tab keeps the alarm set, so one copy rings (${h.join(', ')})`);
    // Ringing in the first tab, the second tab's Undo back to an end that has passed: time's up, and no copy rings.
    const ringing = p => ttIn(p, ik, () => !!(typeof ring !== 'undefined' && ring && audio && audio.state === 'running' && audio.currentTime < ring.end));
    const stepGone = { activeIndex: 1, secondsLeft: 0, running: true, endsAt: Date.now() - 120000, alarm: false };
    await put(Object.assign(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 1 }), { undo: [stepGone] })); await page.waitForTimeout(300);
    await tap('btn-playpause');   // (Start, here, with a second left: it rings here)
    const rang = await eventually(() => ringing(page), 5000);
    await ttChoose(B, ik, 'undo');
    let r = {};
    ok(rang && await eventually(async () => { s = await st(); r = { here: await ringing(page), there: await ringing(B) }; return s.alarm && s.i === 1 && !r.here && !r.there; }),
      `ringing here, the second tab's Undo back to an end that has passed: Small group's time's up, and neither copy rings (${rang ? 'rang' : 'never rang'}, ${JSON.stringify(s)}, ${JSON.stringify(r)})`);
    // The second tab's Undo just before the end here, before this copy's tick has seen it: time's up, and no copy rings.
    const sounds = p => ttIn(p, ik, () => !!(audio && audio.state === 'running' && ((typeof ring !== 'undefined' && ring && audio.currentTime < ring.end) || (alarm && alarm.at <= audio.currentTime))));
    await put(Object.assign(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 2 }), { undo: [Object.assign({}, stepGone, { endsAt: Date.now() - 120000 })] })); await page.waitForTimeout(300);
    await tap('btn-playpause');   // (Start, here: its sound is set for 2 s from now)
    const endHere = (await st()).endsAt;
    // (600 ms before the end, the Undo chosen in the second tab, as its menu sends it)
    await B.evaluate(([ik, at]) => setTimeout(() => window.__board21.state.wins.get(ik).post('menu', { id: 'undo' }), at - Date.now()), [ik, endHere - 600]);
    await page.waitForTimeout(Math.max(0, endHere + 1500 - Date.now()));   // (past the end: a sound set for it would be playing)
    ok(await eventually(async () => { s = await st(); r = { here: await sounds(page), there: await sounds(B) }; return s.alarm && s.i === 1 && !r.here && !r.there; }),
      `the second tab's Undo just before the end here: Small group's time's up, and neither copy rings (${JSON.stringify(s)}, ${JSON.stringify(r)})`);
    await B.close();
    // 8. New activities take the calm colors; a saved red stays.
    await put(fresh(ttPlan([]))); await page.waitForTimeout(300);
    await ttChoose(page, ik, 'open_edit'); await f.locator('#view-edit:not(.hidden)').waitFor();
    for (let i = 0; i < 7; i++) await ttTyped(f);
    await ttChoose(page, ik, 'done_edit');
    const CALM = ['#4f8ef7', '#14b8a6', '#a78bfa', '#34d399', '#38bdf8', '#f472b6', '#4f8ef7'];
    ok(await eventually(async () => (await saved()).tasks.map(t => t.color).join() === CALM.join()), `new activities take the calm colors, then blue again (${(await saved()).tasks.map(t => t.color).join(', ')})`);
    await put(fresh(ttPlan())); await page.waitForTimeout(300);
    await tap('btn-next');
    ok(await eventually(async () => (await saved()).activeIndex === 1) && (await saved()).tasks[0].color === '#ff5e57', `a saved #ff5e57 stays (${(await saved()).tasks[0].color})`);
    // 9. An hour or more: 1:15:00, in the countdown, the title bar, and Total left filling the board.
    const LONG = [['📚', 'Reading', 75, '#4f8ef7']];
    // (its format: running, it reads 1:15:00 for only a second)
    await put(fresh(ttRun(4500000, 0, LONG)));
    ok(await eventually(async () => /^1:1[45]:\d\d$/.test((await face()).time) && /^1:1[45]:\d\d · 📚 Reading$/.test(await ttTitle(page, ik))), `75 minutes: ${(await face()).time}, and the title bar “${await ttTitle(page, ik)}”`);
    // The countdown's room is the widest it gets in its activity: past an hour with added minutes, then under, the same size.
    const HOUR = [['📖', 'Reading', 59, '#4f8ef7'], ['✏️', 'Writing', 10, '#14b8a6']];
    const cdOf = () => ttIn(page, ik, () => { const e = document.getElementById('clock-task-time'); return { text: e.textContent, px: parseFloat(getComputedStyle(e).fontSize) }; });
    await put(fresh(ttRun(3602500, 0, HOUR))); await page.waitForTimeout(300);
    const over = await cdOf();
    await put(fresh(ttRun(3598500, 0, HOUR))); await page.waitForTimeout(300);
    const under = await cdOf();
    ok(/^1:00:0\d$/.test(over.text) && /^59:5\d$/.test(under.text) && over.px === under.px, `a 59-minute activity with added minutes: ${over.text} at ${over.px} px, then ${under.text} at ${under.px} px, the same size`);
    // Under 10 minutes, no leading zero (9:58), and the countdown keeps its size.
    const TEN = [['📖', 'Reading', 15, '#4f8ef7'], ['✏️', 'Writing', 10, '#14b8a6']];
    await put(fresh(ttRun(602500, 0, TEN))); await page.waitForTimeout(300);
    const ten = await cdOf();
    await put(fresh(ttRun(598500, 0, TEN))); await page.waitForTimeout(300);
    const nine = await cdOf();
    ok(/^10:0\d$/.test(ten.text) && /^9:5\d$/.test(nine.text) && ten.px === nine.px, `a 15-minute activity: ${ten.text} at ${ten.px} px, then ${nine.text} at ${nine.px} px, the same size`);
    await size('fill');
    await put(fresh(ttPlan(LONG))); await page.waitForTimeout(300);
    const tl = await f.locator('#clock-total-left').textContent();
    ok(tl === 'Total left: 1:15:00', `filling the board: “${tl}”`);
    await size(560, 420);
    // 10. A saved 420 × 480 window keeps its size.
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 60, w: 420, h: 520 }), ik); await page.waitForTimeout(600);
    await page.reload(); await boardUp(page); await up();
    const kept = await contentOf(page, ik);
    ok(kept.w === 420 && kept.h === 480, `a saved 420 × 480 window opens at ${kept.w} × ${kept.h}`);
    await size(560, 420);
    // 11. Crafted undo: safe values, and nothing shown as markup.
    await put(Object.assign(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 }), { undo: 'not a list' })); await page.waitForTimeout(300);
    const u1 = await ttIn(page, ik, () => (state.undo || []).length);
    await put(Object.assign(ttPlan(TT_SIX, { activeIndex: 2, secondsLeft: 300 }), { undo: ['x', 7, null, [1], { tasks: [{ emoji: '<b>⭐</b>', name: '<b>bold</b>', minutes: 1e9, color: 'red' }], totalMode: '<b>', totalMinutes: 1e9, activeIndex: 9, secondsLeft: 1e9, running: 'yes', endsAt: '<b>', alarm: 'yes' }] }));
    await page.waitForTimeout(300);
    const u2 = await ttIn(page, ik, () => (state.undo || []).length);
    await undo();
    const safe = await ttIn(page, ik, () => ({ marks: document.querySelectorAll('#view-timer b, #view-timer img').length, tasks: state.tasks.map(t => [t.name, t.minutes, t.color].join(' ')), i: state.activeIndex, left: secsLeft(), running: state.running, alarm: state.alarm, mode: state.totalMode, names: Array.from(document.querySelectorAll('#names .name'), n => n.textContent) }));
    ok(u1 === 0 && u2 === 1 && !safe.marks && safe.tasks.length === 1 && /^<b>bold<\/b> 5 #[0-9a-f]{6}$/i.test(safe.tasks[0]) && safe.i === 0 && safe.left <= 300 && !safe.running && !safe.alarm && safe.mode === 'sum',
      `crafted Undo steps: a string and steps that aren't objects go, and the rest reads as safe values, shown as text (${u1}, ${u2}, ${JSON.stringify(safe)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- The Task Timer's end, as the Timer's: its sound for 10 seconds at first, one ring at a time, and one ring with Board Sync.
  ['Task Timer: its sound for 10 seconds at first, any tap stops it, one ring at a time, and one ring with Board Sync', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(RING_SPY);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const place = (ik, x, y, w, h) => page.evaluate(([k, x, y, w, h]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + x, y: v.y + y, w, h: h + 40 }); }, [ik, x, y, w, h]);
    const notesSince = (p, ik, t0) => ttIn(p, ik, t0 => (window.__audio || []).flatMap(r => r.notes).filter(n => n.wall >= t0), t0);
    // Ringing now, and whether it rings on past its first time through (more). A Timer's alarm, or a Task Timer's ring.
    const ringing = ik => ttIn(page, ik, () => { const r = typeof ring !== 'undefined' ? ring : typeof phase === 'function' && phase() === 'up' ? alarm : null; return r && audio && audio.state === 'running' && audio.currentTime < r.end ? { more: !!r.more } : null; });
    const tap = async ik => { await ttFrame(page, ik).locator(ik.startsWith('timer') ? '#display' : '#clock-task-time').click({ force: true }); await page.waitForTimeout(150); };   // (a window can make sound once tapped)
    const up = ik => eventually(() => ttIn(page, ik, () => state.alarm === true), 6000);
    const TT = await addWin(page, 'task-timer'); await ttUp(page, TT); await place(TT, 40, 40, 560, 420);
    await ttStop(page, TT);   // (one end at a time: time's up here waits for Start)
    const T1 = await addWin(page, 'timer'); await place(T1, 700, 40, 520, 360);

    await part('10 seconds of sound at first', async () => {
      await ttPut(page, TT, ttPlan()); await tap(TT);
      const t0 = Date.now(), end = t0 + 1500;
      await ttPut(page, TT, ttRun(0, 0, TT_RWC, { endsAt: end }));   // (as another tab starts it)
      await up(TT); await page.waitForTimeout(800);
      const n = (await notesSince(page, TT, t0)).map(x => ({ s: (x.wall - end) / 1000 + x.s, e: (x.wall - end) / 1000 + x.e }));
      const first = Math.min(...n.map(x => x.s)), last = Math.max(...n.map(x => x.e)), late = Math.max(...n.map(x => x.s));
      ok(n.length > 3 && Math.abs(first) < 0.8 && late > 7 && last <= 10.5, `at an activity’s end, with no ring length saved, its sound rings again and again for 10 seconds, then stops (${n.length} notes from ${first.toFixed(1)} s to ${last.toFixed(1)} s)`);
    });

    await part('Any tap stops it', async () => {
      const got = [];
      for (const [where, act] of [['a tap on the board, locked', async () => { await lockBoard(page, 'all'); await page.mouse.click(683, 740); }],
        ['a tap in another window', () => tap(T1)], ['a tap in the Task Timer', () => tap(TT)]]) {
        await ttPut(page, TT, ttPlan()); await page.waitForTimeout(200);
        await ttPut(page, TT, ttRun(1000));
        const rang = await eventually(async () => !!(await ringing(TT)), 5000);
        await act();
        const stopped = await eventually(async () => !(await ringing(TT)), 2000);
        if (where.endsWith('locked')) await unlockBoard(page);
        got.push(`${where}: ${rang ? (stopped ? 'stopped' : 'rang on') : 'never rang'}`);
      }
      ok(got.every(g => g.endsWith('stopped')), `any tap stops it: on the board, locked too, in another window, or in the Task Timer (${got.join('; ')})`);
    });

    await part('One ring at a time with a Timer', async () => {
      const both = [];
      for (const first of [T1, TT]) {
        await ttPut(page, TT, ttPlan()); await ttPut(page, T1, { duration: 300000, remaining: 300000, endsAt: null });
        await tap(TT); await tap(T1);
        const t0 = Date.now(), [a, b] = first === T1 ? [1000, 2400] : [2400, 1000];
        await ttPut(page, T1, { duration: 300000, remaining: 300000, endsAt: Date.now() + a });
        await ttPut(page, TT, ttRun(b));
        // (the newer rings on from its end. Within 0.7 s of that, the other has rung and rings on no more.)
        const older = first === T1 ? T1 : TT, newer = first === T1 ? TT : T1;
        let x = {};
        const turn = await eventually(async () => !!((await ringing(newer)) || {}).more, 6000) && await eventually(async () => { x = { older: await ringing(older), newer: await ringing(newer), rang: (await notesSince(page, older, t0)).length }; return x.rang > 0 && (!x.older || !x.older.more) && !!x.newer && x.newer.more; }, 700);
        both.push(Object.assign(x, { turn }));
        await page.mouse.click(683, 740);
        await page.waitForTimeout(300);
      }
      ok(both.every(x => x.turn && x.rang > 0 && (!x.older || !x.older.more) && x.newer && x.newer.more), `a Timer and a Task Timer end together, either first: the newer rings on, and the other rang once (${JSON.stringify(both)})`);
    });
    await ctx.close();

    await part('Board Sync rings on the smartboard', async () => {
      const { syncDev, linkFolder, deliver, exchange, winList, ikOf, saveData } = T;
      const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
      for (const d of [A, B]) await d.c.addInitScript(RING_SPY);
      await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
      const tA = await addWin(A.p, 'task-timer');
      await ttStop(A.p, tA);   // (Keep going off until it's turned on below)
      await saveData(A.p, tA, ttPlan()); await ttPut(A.p, tA, ttPlan());
      await exchange(A, B);
      const wid = (await winList(A.p)).find(x => x.ikey === tA).wid, tB = await ikOf(B.p, wid), devB = await B.p.evaluate(() => window.__board21.link.dev());
      const told = await Promise.all([[A.p, tA], [B.p, tB]].map(([p, ik]) => !!ik && eventually(() => ttIn(p, ik, sb => { const r = Board21.context.ring; return !!r && !!r.device && r.smartboard === sb; }, devB), 15000)));
      // Start on the laptop, then its end 12 s away on both devices.
      await A.p.frameLocator(`.win[data-ikey="${tA}"] iframe`).locator('#btn-playpause').click(); await A.p.waitForTimeout(400);
      await B.p.mouse.click(640, 690);   // (someone has tapped the smartboard today)
      const t0 = Date.now(), ends = Object.assign({}, await ttSaved(A.p, tA), { endsAt: Date.now() + 12000 });
      await saveData(A.p, tA, ends); await ttPut(A.p, tA, ends);   // (as the laptop's Task Timer saves it)
      await exchange(A, B);
      const upB = await eventually(() => ttIn(B.p, tB, () => state.alarm === true), 20000);
      await B.p.waitForTimeout(1500);   // (the laptop, if it rang too, would start in this time)
      const notes = [(await notesSince(A.p, tA, t0)).length, (await notesSince(B.p, tB, t0)).length];
      ok(upB && told.every(Boolean) && notes[0] === 0 && notes[1] > 0, `with Board Sync, a Task Timer started on the laptop rings on the smartboard only (${JSON.stringify({ up: upB, told, laptop: notes[0], smartboard: notes[1] })})`);
      // The smartboard on another page: its board rings the next end once, and says so.
      await B.p.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await B.p.waitForTimeout(800);
      await hear(B.p); await B.p.evaluate(RING_SPY);   // (the board's own notes too)
      const t1 = Date.now(), again = ttRun(12000, 0, TT_RWC, { startedOn: (await ttSaved(A.p, tA)).startedOn });
      await saveData(A.p, tA, again); await ttPut(A.p, tA, again);
      await exchange(A, B);
      const says = await eventually(async () => (await heard(B.p)).includes('Task Timer · Time’s up'), 25000);
      const boardSince = () => B.p.evaluate(t1 => (window.__audio || []).flatMap(r => r.notes).filter(n => n.wall >= t1).length, t1);
      if (await eventually(async () => await boardSince() >= 2, 4000)) await B.p.waitForTimeout(1500);   // (a second ring, or the laptop's, would come in this time)
      const board = await boardSince(), laptop = (await notesSince(A.p, tA, t1)).length;
      ok(says && board === 2 && laptop === 0, `the smartboard on another page still rings it, once, and says “Task Timer · Time’s up” (${JSON.stringify({ heard: await heard(B.p), smartboard: board, laptop })})`);
      // With Keep going, and both devices on page 2: the smartboard rings each end once, and the laptop none. Writing's end
      // 40 s ago when the laptop saves it, then Clean up's.
      await A.p.evaluate(k => window.__board21.state.wins.get(k).post('menu', { id: 'autoNext' }), tA); await A.p.waitForTimeout(500);   // (Keep going, as its menu sends it)
      const b1 = await A.p.evaluate(() => window.__board21.state.boardId), two = await B.p.evaluate(() => window.__board21.state.board.uid);
      await A.p.evaluate(u => { const P = window.__board21.pages; for (const [b, i] of P.info) if (i.uid === u) P.go(b); }, two); await A.p.waitForTimeout(800);   // (the same page by its uid: its id differs on each device)
      const t2 = Date.now(), wEnd = t2 - 40000, boardNotes = p => p.evaluate(t => (window.__audio || []).flatMap(r => r.notes).filter(n => n.wall >= t).length, t2);
      const chain = ttPlan([['📚', 'Reading', 20, '#4f8ef7'], ['✏️', 'Writing', 1, '#14b8a6'], ['🧹', 'Clean up', 1, '#a78bfa']], { activeIndex: 1, running: true, endsAt: wEnd, secondsLeft: 0, startedOn: again.startedOn });
      await A.p.evaluate(([k, v]) => window.__board21.writer.put(k, 'data', v), [`data:${b1}:${tA}`, chain]); await A.p.waitForTimeout(500);
      await hear(B.p); await exchange(A, B);
      // Clean up's end, a minute after Writing's, says All done. Up to then, and a little more for a slow ring.
      const allDone = await eventually(async () => (await heard(B.p)).includes('Task Timer · All done') && await boardNotes(B.p) >= 4, Math.max(0, wEnd + 60000 - Date.now()) + 8000);
      if (allDone) await B.p.waitForTimeout(1500);   // (a second ring, or the laptop's, would come in this time)
      const sb = await boardNotes(B.p), lap = await boardNotes(A.p), shown = [await A.p.evaluate(() => window.__board21.state.board.uid), await B.p.evaluate(() => window.__board21.state.board.uid)];
      ok(allDone && shown.every(u => u === two) && sb === 4 && lap === 0, `with Keep going, and both devices on another page: the smartboard rings each end once, and the laptop none (${JSON.stringify({ smartboard: sb, laptop: lap, bothOnPage2: shown.every(u => u === two), heard: await heard(B.p) })})`);
      await A.c.close(); await B.c.close();
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // ---- The warning in its last 2 minutes, a Traffic Light that follows it, and time's up showing what's next.
  ['Task Timer: the warning the Traffic Light follows, time’s up with what’s next, Keep going, and All done', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const ik = await addWin(page, 'task-timer'), f = ttFrame(page, ik), put = d => ttPut(page, ik, d), saved = async () => (await ttSaved(page, ik)) || {};
    ok(await ttUp(page, ik), '(the Task Timer starts)');
    const size = async s => {
      await page.evaluate(([k, s]) => { const B = window.__board21; if (s === 'fill') B.setMaximized(k, true); else { B.setMaximized(k, false); const v = B.boundsRect(); B.setRect(k, { x: v.x + 40, y: v.y + 40, w: s[0], h: s[1] + 40 }); } B.focusWin(k); }, [ik, s]);
      await page.waitForTimeout(500);
    };
    const named = s => (s === 'fill' ? 'filling the board' : s.join(' × '));
    const SIZES = [[300, 350], [560, 420], 'fill'];
    // What the face shows: each part's words and color, whether it is inside the window, and anything cut.
    const face = () => ttIn(page, ik, () => {
      const vis = e => !!e && !e.closest('.hidden') && e.getBoundingClientRect().width > 0;
      const part = id => { const e = document.getElementById(id); if (!vis(e)) return null; const r = e.getBoundingClientRect(); return { text: e.textContent.replace(/\s+/g, ' ').trim(), color: getComputedStyle(e).color, px: parseFloat(getComputedStyle(e).fontSize), box: { x: r.left, y: r.top, w: r.width, h: r.height }, inside: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 }; };
      const edge = document.querySelector('#pie .edge'), probe = document.createElement('i'); probe.style.color = 'var(--b21-bg)'; document.body.append(probe);
      const bg = getComputedStyle(probe).color; probe.remove();
      // (oneW: Almost done's words on one line at the size shown)
      const al = document.getElementById('almost'), oneW = vis(al) ? (() => { const s = document.createElement('span'); s.style.cssText = `position:absolute;white-space:nowrap;visibility:hidden;font-weight:750;font-size:${getComputedStyle(al).fontSize}`; s.textContent = al.textContent.replace(/\s+/g, ' ').trim(); document.body.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w; })() : 0;
      return { up: part('times-up'), next: part('up-next'), pic: part('now-pic'), almost: part('almost'), oneW, cheer: part('cheer'), done: part('all-done'), time: part('clock-task-time'), btn: part('btn-playpause'), btns: ['btn-next', 'btn-plus'].map(part).filter(Boolean), bg,
        edge: edge && vis(document.getElementById('pie')) ? getComputedStyle(edge).stroke : null, ticks: Array.from(document.querySelectorAll('#pie path.tick'), t => +t.closest('[data-i]').dataset.i).sort(),
        flashing: document.getAnimations().filter(a => a.playState === 'running').length, cut: Board21.__audit().cut, wide: !!(L && L.wide), pie: part('pie'),
        clipped: Array.from(document.querySelectorAll('#times-up span, #up-next span, #almost'), e => (vis(e) && e.scrollWidth > e.clientWidth + 1 ? e.textContent : '')).filter(Boolean) };
    });
    const amber = c => { const h = hslOf(c); return h.s > 0.5 && h.h >= 20 && h.h <= 50; };
    let a, d;

    // 1. The warning: in the last 2 minutes, the time and the pie's edge amber, and Almost done. None for 4 minutes of 2.
    const warned = [];
    for (const s of SIZES) {
      await size(s);
      await put(ttRun(90000)); await page.waitForTimeout(300);
      a = await face();
      if (!a.almost || a.almost.text !== 'Almost done' || !a.almost.inside || !amber(a.time.color) || !a.edge || !amber(a.edge) || a.cut.length) warned.push(`${named(s)}: ${JSON.stringify(a)}`);
      await put(ttRun(150000)); await page.waitForTimeout(300);
      a = await face();
      if (a.almost || amber(a.time.color) || a.edge) warned.push(`${named(s)}, 2:30 left: ${JSON.stringify(a)}`);
    }
    ok(!warned.length, `at 300 × 350, 560 × 420, and filling the board: in the last 2 minutes the time and the pie’s edge turn amber, and Almost done shows, whole. Not before (${warned.join(' | ') || 'all three'})`);
    await size([560, 420]);
    await put(ttRun(60000, 0, [['🧹', 'Clean up', 4, '#a78bfa'], ['📚', 'Reading', 20, '#4f8ef7']])); await page.waitForTimeout(300);
    a = await face();
    ok(!a.almost && !amber(a.time.color) && !a.edge, `a 4-minute activity, no longer than twice the warning, gets none (${JSON.stringify({ almost: a.almost, time: a.time.color, edge: a.edge })})`);
    // Warning 5m picked with 4:00 left: the warning shows, and screen readers hear nothing of it (it didn't start as time passed).
    await put(ttRun(240000)); await page.waitForTimeout(300);
    await ttIn(page, ik, () => { window.__said = []; const el = document.getElementById('said'); new MutationObserver(() => { if (el.textContent) window.__said.push(el.textContent); }).observe(el, { childList: true, subtree: true, characterData: true }); });
    await ttChoose(page, ik, 'warn:5'); await page.waitForTimeout(800);
    a = await face();
    const saidNow = await ttIn(page, ik, () => window.__said);
    ok(!!a.almost && !saidNow.length, `Warning 5m picked with 4:00 left shows the warning and says nothing (${JSON.stringify({ almost: a.almost, said: saidNow })})`);
    // Warning 10m: a 25-minute activity turns amber with 10:00 left, and screen readers hear 10 minutes left as it starts.
    // A 20-minute one, no longer than twice the warning, gets none.
    const T25 = [['📚', 'Reading', 25, '#4f8ef7'], ['✏️', 'Writing', 15, '#ffc048']];
    await ttChoose(page, ik, 'warn:10');
    await put(ttRun(660000, 0, T25)); await page.waitForTimeout(300);
    const a11 = await face();
    await ttIn(page, ik, () => { window.__said = []; });
    await put(ttRun(601500, 0, T25));
    const heard10 = await eventually(async () => (await ttIn(page, ik, () => window.__said)).some(t => t.includes('10 minutes left')), 4000);
    const a9 = await face(), said10 = await ttIn(page, ik, () => window.__said);
    await put(ttRun(540000)); await page.waitForTimeout(300);   // (Reading, 20 minutes)
    const a20 = await face(), warn10 = ((await page.evaluate(k => window.__board21.state.conf.get(k), ik)) || {}).warn;
    ok(warn10 === 10 && !a11.almost && !amber(a11.time.color) && !a11.edge && heard10 && !!a9.almost && amber(a9.time.color) && !!a9.edge && amber(a9.edge) && !a20.almost && !amber(a20.time.color) && !a20.edge,
      `Warning 10m is saved. A 25-minute activity: not amber at 11:00 left; under 10:00 the time and the pie’s edge turn amber, Almost done shows, and screen readers hear “10 minutes left”. A 20-minute one gets none (${JSON.stringify({ warn10, a11: [a11.almost, a11.time.color, a11.edge], a9: [a9.almost, a9.time.color, a9.edge], said10, a20: [a20.almost, a20.time.color, a20.edge] })})`);
    await ttChoose(page, ik, 'warn:2');
    // Almost done in Español, Русский, and Українська on two lines at 560 × 420, English on one. At every size, two lines
    // only where one line wouldn't fit at that size, and side by side only while the picture over the time still shows
    // (420 × 350 has room for it on one line). Whole, apart from the time and the buttons, and the time as big as without it.
    const almosts = [];
    for (const [lang, sizes] of [['es', [[300, 350], [420, 350], [560, 420], 'fill']], ['ru', SIZES], ['uk', SIZES], ['en', [[560, 420]]]]) {
      ok(await setLanguage(page, ik, lang) && await ttUp(page, ik), `(the window in ${lang})`);
      for (const s of sizes) {
        await size(s);
        await put(ttRun(150000)); await page.waitForTimeout(300);
        const was = (await face()).time.px;
        await put(ttRun(90000)); await page.waitForTimeout(300);
        a = await face();
        const m = a.almost, lines = m ? Math.round(m.box.h / (m.px * 1.15)) : 0, parts = [m, a.time, a.btn, ...a.btns];
        const want = named(s) === '560 × 420' ? (lang === 'en' ? 1 : 2) : lines, apart = parts.every((x, i) => parts.every((y, j) => j <= i || !x || !y || !meets(x.box, y.box)));
        if (!m || lines !== want || (lines === 2 && (a.oneW <= m.box.w || (a.wide && !a.pic))) || !parts.every(x => x && x.inside) || a.cut.length || a.clipped.length || !apart || a.time.px < was)
          almosts.push(`${lang} ${named(s)}: ${JSON.stringify({ lines, almost: m, oneW: a.oneW, wide: a.wide, pic: a.pic, time: a.time.px, was, cut: a.cut, clipped: a.clipped, apart })}`);
      }
    }
    ok(!almosts.length, `Almost done in Español, Русский, and Українська on two lines at 560 × 420, and English on one. At 300 × 350, filling the board, and 420 × 350 in Español, two lines only where one wouldn’t fit and the picture over the time still shows. Whole, apart from the time and the buttons, and the time as big as without it (${almosts.join(' | ') || 'all eleven'})`);

    // 2. A Traffic Light on Follow timers follows the activity: green, yellow in its warning, red at time's up.
    const L = await addWin(page, 'traffic-light');
    await page.evaluate(k => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + 700, y: v.y + 40, w: 300, h: 640 }); }, L);
    await ttChoose(page, L, 'follow');
    const lamp = () => ttIn(page, L, () => { const l = document.querySelector('.lamp.on'); return l ? l.dataset.c : null; });
    // With Warning 10m: green at 11:00 left of a 25-minute activity, yellow at 9:00.
    await ttChoose(page, ik, 'warn:10');
    const seen10 = [];
    for (const [want, data] of [['green', ttRun(660000, 0, T25)], ['yellow', ttRun(540000, 0, T25)]]) {
      await ttIn(page, ik, d => Board21.save(d), data); await put(data);   // (as the Task Timer saves it)
      seen10.push(await eventually(async () => await lamp() === want, 4000) ? want : `${await lamp()} for ${want}`);
    }
    ok(seen10.join() === 'green,yellow', `a Traffic Light on Follow timers follows a Task Timer’s 10m warning: green at 11:00 left of 25 minutes, yellow at 9:00 (${seen10.join(', ')})`);
    await ttChoose(page, ik, 'warn:2');
    const seen = [];
    for (const [want, data] of [['green', ttRun(180000)], ['yellow', ttRun(90000)], ['red', ttPlan(TT_RWC, { secondsLeft: 0, alarm: true, endedAt: Date.now() })]]) {
      await ttIn(page, ik, d => Board21.save(d), data); await put(data);   // (as the Task Timer saves it)
      seen.push(await eventually(async () => await lamp() === want, 4000) ? want : `${await lamp()} for ${want}`);
    }
    ok(seen.join() === 'green,yellow,red', `a Traffic Light on Follow timers follows a Task Timer: green, yellow in the warning, red at time’s up (${seen.join(', ')})`);
    await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), L);

    // 3. Keep going is on at first: checked in its menu, and saved on as the window opened, so an older 21Board on another
    // device keeps going too. At time's up the next activity starts by itself, from the end, under Time's up!.
    const conf = async () => (await page.evaluate(k => window.__board21.state.conf.get(k), ik)) || {};
    const menuOf = () => page.evaluate(k => { const row = i => i.separator ? '—' : i.heading ? `[${i.label}]` : i.choices ? i.choices.map(c => (c.checked ? '✓ ' : '') + c.label).join(', ') : i.sub ? `${i.label} › ` + i.sub.map(row).join(' | ') : (i.checked ? '✓ ' : '') + i.label; return window.__board21.state.wins.get(k).menuItems.map(row).join(' | '); }, ik);
    const menu = await menuOf();
    ok([/(^| \| )✓ Keep going( \||$)/, /(^| \| )Sound › ✓ Chime \| Beep \| Bell \| Marimba \| Gentle \| Alarm \| No sound \| — \| \[Rings for\] \| Once \| ✓ 10 seconds \| 30 seconds \| — \| \[Warning\]/, /\[Warning\] \| Off, 1m, ✓ 2m, 5m, 10m \| Warning sound( \||$)/].every(r => r.test(menu)) && !menu.includes('Play sound'),
      `its menu: Keep going, checked, the Timer’s Sound with Chime and Rings for 10 seconds at first and no Play sound, Warning with Off, 1m, 2m, 5m, and 10m and 2 minutes at first, and Warning sound (${menu})`);
    const c0 = await conf(), end = Date.now() + 1000;
    await put(ttRun(0, 0, TT_RWC, { endsAt: end }));
    await eventually(async () => (await saved()).activeIndex === 1, 4000); await page.waitForTimeout(300);
    a = await face(); d = await saved();
    ok(c0.autoNext === true && d.activeIndex === 1 && d.running && d.endsAt === end + 900000 && a.up && a.up.text === 'Time’s up!' && a.next && /Writing$/.test(a.next.text),
      `Keep going saved on as it opened, and Writing starts by itself as Reading ends, under Time’s up! (${JSON.stringify({ conf: c0, i: d.activeIndex, running: d.running, from: d.endsAt - end, up: a.up, next: a.next })})`);
    // In its editor, Keep going takes Schedule's place, with its hint under it. In English at the editor's smallest size, the
    // usual one, and filling the board, and in Español, Русский, and Українська at the smallest: nothing cut, the box, the
    // words, and Done apart and inside, and the hint on one or two lines. In English, the words and Done are 48 px targets,
    // and the tap ends where the words do. At the usual size, it's checked in the accent with a ✓.
    const editing = async (p = page, fr = f) => { await ttChoose(p, ik, 'open_edit'); await fr.locator('#view-edit:not(.hidden)').waitFor(); };
    const head = () => ttIn(page, ik, () => {
      const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const hd = document.querySelector('#view-edit .edit-header'), cb = hd.querySelector('input[type="checkbox"], [role="checkbox"]'), $ = id => id && document.getElementById(id);
      const name = cb && $(cb.getAttribute('aria-labelledby')), hint = cb && $(cb.getAttribute('aria-describedby')), tap = cb && cb.closest('label'), done = hd.querySelector('.done-pill');
      const mark = tap && Array.from(tap.children).find(e => e !== cb && !e.contains(name)), tick = mark && mark.querySelector('svg');
      const probe = document.createElement('i'); probe.style.color = 'var(--b21-accent)'; document.body.append(probe); const accent = getComputedStyle(probe).color; probe.remove();
      const lines = e => { if (!e) return 0; const g = document.createRange(); g.selectNodeContents(e); return new Set(Array.from(g.getClientRects(), r => Math.round(r.top))).size; };
      const words = [name, hint, done].filter(Boolean).map(e => e.textContent.trim());
      return { size: innerWidth + ' × ' + innerHeight, text: hd.textContent.replace(/\s+/g, ''), name: name && name.textContent.trim(), hint: hint && hint.textContent.trim(), done: done.textContent.trim(),
        checked: !!cb && (cb.checked === true || cb.getAttribute('aria-checked') === 'true'), accent: !!mark && getComputedStyle(mark).backgroundColor === accent, tick: !!tick && getComputedStyle(tick).visibility !== 'hidden',
        lines: lines(hint), boxes: { mark: box(mark), name: box(name), hint: box(hint), done: box(done), tap: box(tap) }, W: innerWidth, H: innerHeight,
        cut: Board21.__audit().cut.filter(c => words.some(w => w && c.includes(w.slice(0, 12)))) };
    });
    const heads = [];
    for (const [lang, sizes] of [['en', SIZES], ['es', [SIZES[0]]], ['ru', [SIZES[0]]], ['uk', [SIZES[0]]]]) {
      if (lang !== 'en') ok(await setLanguage(page, ik, lang) && await ttUp(page, ik), `(the window in ${lang})`);
      const W = wordsOf('task-timer', lang);
      await editing();
      for (const s of sizes) {
        await size(s);
        const h = await head(), b = h.boxes, parts = [b.mark, b.name, b.hint, b.done], en = lang === 'en';
        const apart = parts.every((x, i) => parts.every((y, j) => j <= i || !x || !y || !meets(x, y)));
        const inside = parts.every(x => x && x.x >= -0.5 && x.y >= -0.5 && x.x + x.w <= h.W + 0.5 && x.y + x.h <= h.H + 0.5);
        const tap = !!b.tap && b.tap.h >= 47.5 && b.done.h >= 47.5 && !!b.name && !!b.hint && b.tap.x + b.tap.w <= Math.max(b.name.x + b.name.w, b.hint.x + b.hint.w) + 1;
        if (h.name !== W.t('edit.keep') || h.hint !== W.t('edit.keep.hint') || h.text !== (h.name + h.hint + h.done).replace(/\s+/g, '') || h.lines < 1 || h.lines > 2 || !apart || !inside ||
          h.cut.length || (en && !tap) || (en && s === SIZES[1] && (!h.checked || !h.accent || !h.tick)))
          heads.push(`${lang} ${named(s)}: ${JSON.stringify(h)}`);
      }
      await f.locator('#view-edit .done-pill').click(); await f.locator('#view-timer:not(.hidden)').waitFor();
    }
    ok(!heads.length, `in its editor, Keep going in place of Schedule, and its hint: in English at the editor’s smallest size, 560 × 420, and filling the board, and in Español, Русский, and Українська at the smallest, nothing cut, the box, words, and Done apart and inside, and the hint on one or two lines. In English, 48 px targets, the tap no wider than the words, and checked in the accent with a ✓ (${heads.join(' | ') || 'all six'})`);
    ok(await setLanguage(page, ik, 'en') && await ttUp(page, ik), '(English again)');
    await size([560, 420]);
    // The checkbox and the menu row are one setting. A tap on the hint unchecks it: saved, unchecked at once in another
    // copy's editor, and then in the menu. The menu row checks it again, and that copy's box follows at once. There, the
    // keyboard reaches it before Done, Space unchecks it, and screen readers hear its name, its hint, and its state.
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push(e.message));
    await B.goto(BASE); await boardUp(B); await ttUp(B, ik);
    const fB = ttFrame(B, ik), boxB = () => ttIn(B, ik, () => document.querySelector('#view-edit .edit-header input[type="checkbox"], #view-edit .edit-header [role="checkbox"]').checked);
    await editing(B, fB); await editing();
    await f.locator('#view-edit .edit-header').getByText(wordsOf('task-timer', 'en').t('edit.keep.hint')).click();
    const offA = await eventually(async () => (await conf()).autoNext === false) && await eventually(async () => !await boxB());
    await f.locator('#view-edit .done-pill').click(); await f.locator('#view-timer:not(.hidden)').waitFor();
    const rowOff = await eventually(async () => /(^| \| )Keep going( \||$)/.test(await menuOf()));
    ok(offA && rowOff, `a tap on the hint unchecks Keep going: saved, unchecked in another copy’s editor at once, and in the menu (${JSON.stringify({ conf: await conf(), there: await boxB(), menu: await menuOf() })})`);
    await ttChoose(page, ik, 'autoNext');
    if (await page.locator('#menu.open').count()) await page.keyboard.press('Escape');
    const onB = await eventually(async () => (await conf()).autoNext === true && await boxB());
    await fB.locator('#view-edit .done-pill').focus(); await B.keyboard.press('Shift+Tab');
    const reached = await ttIn(B, ik, () => { const a = document.activeElement; return !!a && (a.type === 'checkbox' || a.getAttribute('role') === 'checkbox') && !!a.closest('.edit-header'); });
    await B.keyboard.press('Space');
    const offB = await eventually(async () => (await conf()).autoNext === false && !await boxB());
    const EN = wordsOf('task-timer', 'en');
    const sr = await fB.getByRole('checkbox', { name: EN.t('edit.keep'), exact: true, checked: false }).count();
    const said = await ttIn(B, ik, () => { const cb = document.querySelector('#view-edit .edit-header input[type="checkbox"], #view-edit .edit-header [role="checkbox"]'), h = cb && document.getElementById(cb.getAttribute('aria-describedby')); return h ? h.textContent.trim() : ''; });
    ok(onB && reached && offB && sr === 1 && said === EN.t('edit.keep.hint'), `the menu row checks it again and the other copy’s box follows at once. There, the keyboard reaches it before Done, Space unchecks it, and screen readers hear “Keep going”, its hint, and unchecked (${JSON.stringify({ onB, reached, offB, sr, said, conf: await conf() })})`);
    await B.close();
    // With Board Sync, and the smartboard on an older 21Board, whose Task Timer keeps going only when it's saved on and
    // saves nothing as it opens. A Task Timer made there opens on the laptop, which saves Keep going on. At time's up both
    // devices start Writing, and there's still one window.
    {
      const { syncDev, driveDevice, nameDevice, syncWaits, linkFolder, deliver, exchange, winList, ikOf, saveData, deploy } = T;
      const older = t => {
        const a = t.replace('const autoNext = () => config.autoNext !== false;', 'const autoNext = () => config.autoNext === true;');
        if (a === t) throw new Error('(the older Task Timer: Keep going is read another way now)');
        return a.replace(/^.*typeof config\.autoNext !== 'boolean'.*\n/m, '');
      };
      deploy('keep-older', { change: { 'widgets/task-timer/index.html': older } });
      const L1 = await syncDev(browser, 'the laptop', errors), S1 = await driveDevice(browser);
      S1.p.on('pageerror', e => errors.push('the smartboard: ' + e.message));
      await S1.p.goto(BASE + '__site/keep-older/'); await boardUp(S1.p); await nameDevice(S1.p, 'the smartboard'); await syncWaits(S1.p);
      await linkFolder(L1.p); await deliver(L1.p, S1.p); await linkFolder(S1.p); await exchange(L1, S1);
      const sk = await addWin(S1.p, 'task-timer'); await ttUp(S1.p, sk);
      await saveData(S1.p, sk, ttPlan()); await ttPut(S1.p, sk, ttPlan());
      ok(await S1.p.evaluate(k => window.__board21.state.conf.get(k), sk) == null, '(the older Task Timer saves nothing as it opens)');
      await exchange(L1, S1);
      const lk = await ikOf(L1.p, (await winList(S1.p)).find(x => x.ikey === sk).wid);
      ok(!!lk && await ttUp(L1.p, lk), '(the smartboard’s Task Timer opens on the laptop)');
      await L1.p.waitForTimeout(500); await exchange(L1, S1);
      // Reading's end 12 s away, saved on the laptop.
      const end = Date.now() + 12000, run = ttRun(12000, 0, TT_RWC, { endsAt: end });
      await saveData(L1.p, lk, run); await ttPut(L1.p, lk, run);
      await exchange(L1, S1);
      const shown = (p, k) => ttIn(p, k, () => ({ i: state.activeIndex, running: state.running, alarm: state.alarm }));
      // (Reading's end, then both windows on Writing)
      let atEnd = [];
      const moved = await eventually(async () => (atEnd = [await shown(L1.p, lk), await shown(S1.p, sk)]).every(x => x.i === 1 && x.running && !x.alarm), Math.max(0, end - Date.now()) + 8000);
      await exchange(L1, S1); await exchange(L1, S1);
      const tts = async p => (await winList(p)).filter(x => x.widgetId === 'task-timer').map(x => ({ copy: !!x.copyOf, i: x.data && x.data.activeIndex, running: x.data && x.data.running }));
      const wins = [await tts(L1.p), await tts(S1.p)], confs = [await L1.p.evaluate(k => window.__board21.state.conf.get(k), lk), await S1.p.evaluate(k => window.__board21.state.conf.get(k), sk)];
      ok(moved && atEnd.every(x => x.i === 1 && x.running && !x.alarm) && wins.every(w => w.length === 1 && !w[0].copy && w[0].i === 1 && w[0].running),
        `with Board Sync and the smartboard on an older 21Board, a Task Timer made there saves Keep going on as it opens on the laptop. At time’s up both start Writing, in one window (${JSON.stringify({ atEnd, wins, confs })})`);
      await L1.c.close(); await S1.c.close();
    }

    // 4. Keep going off: Time's up! over the next activity's name, in its color, the ✓ on the one that ended, and ▶ Start,
    // waiting.
    const ups = [];
    let upEn = 0;
    for (const [s, lang] of [[[300, 350], 'en'], [[560, 420], 'en'], ['fill', 'en'], [[300, 350], 'ru']]) {
      if (lang !== 'en') ok(await setLanguage(page, ik, lang) && await ttUp(page, ik), '(the window in Русский)');
      await size(s);
      const W = wordsOf('task-timer', lang), e0 = (await saved()).endedAt;
      await put(ttRun(1000));
      await eventually(async () => { const x = await saved(); return x.alarm === true && x.endedAt !== e0; }, 4000);
      await page.waitForTimeout(300);
      a = await face(); d = await saved();
      if (lang === 'en' && s[0] === 560 && a.up) upEn = a.up.px;
      const hue = hslOf(a.next ? a.next.color : '#000000').h;
      const named = !!a.next && (a.next.text === '✏️ Writing' || (a.next.text === 'Writing' && !!a.pic && a.pic.text === '✏️'));   // (under its picture, the name alone)
      if (!a.up || a.up.text !== W.t('timesUp') || !a.up.inside || !named || !a.next.inside || hueGap(hue, hslOf('#ffc048').h) > 20 || contrast(a.next.color, a.bg) < 4.5 ||
        a.ticks.join() !== '0' || a.btn.text !== W.t('b21.start') || a.flashing || a.cut.length || d.activeIndex !== 0 || d.running)
        ups.push(`${lang} ${named(s)}: ${JSON.stringify({ a, i: d.activeIndex, running: d.running })}`);
    }
    ok(!ups.length, `at 300 × 350, 560 × 420, and filling the board, and in Русский at 300 × 350: Time’s up! over the next activity’s picture and name in its color, the ✓ on the one that ended, ▶ Start, nothing flashing, and it waits (${ups.join(' | ') || 'all four'})`);
    ok(await setLanguage(page, ik, 'en') && await ttUp(page, ik), '(English again)');
    await size([560, 420]);
    await put(ttPlan(TT_RWC, { secondsLeft: 0, alarm: true, endedAt: Date.now() - 11000 })); await page.waitForTimeout(300);
    a = await face(); d = await saved();
    ok(!a.up && a.next && /Writing$/.test(a.next.text) && d.alarm && !d.running, `10 seconds on, Time’s up! has gone and Writing waits (${JSON.stringify({ up: a.up, next: a.next, alarm: d.alarm, running: d.running })})`);
    // In Español, with a long next name too, at the smallest size, a narrow one, and the usual: the words whole, inside the
    // window, and apart from the time and Start. Side by side, the time is at least as big as the words over it. At the
    // usual size, Time's up! takes two lines rather than shrink: about its English size.
    ok(await setLanguage(page, ik, 'es') && await ttUp(page, ik), '(the window in Español)');
    const LONG = [['📚', 'Reading', 20, '#ff5e57'], ['🤝', 'Partner reading with a buddy on the rug', 15, '#ffc048'], ['🧹', 'Clean up', 5, '#0be881']];
    const whole = [];
    for (const [s, tasks] of [[[300, 350], LONG], [[420, 350], LONG], [[420, 350], TT_RWC], [[560, 420], TT_RWC]]) {
      await size(s);
      await put(ttPlan(tasks, { secondsLeft: 0, alarm: true, endedAt: Date.now() })); await page.waitForTimeout(300);
      a = await face();
      const parts = [a.up, a.next, a.time, a.btn], heads = [a.up, a.next].filter(Boolean);
      const apart = parts.every((x, i) => parts.every((y, j) => j <= i || !x || !y || !meets(x.box, y.box)));
      if (parts.some(x => !x || !x.inside) || a.cut.length || a.clipped.length || !apart || (a.wide && a.time.px < Math.max(...heads.map(h => h.px))) || (s[0] === 560 && a.up.px < 0.8 * upEn))
        whole.push(`${named(s)}${tasks === LONG ? ', a long name' : ''}: ${JSON.stringify({ wide: a.wide, up: a.up, next: a.next, time: a.time, btn: a.btn, cut: a.cut, clipped: a.clipped, upEn })}`);
    }
    ok(!whole.length, `in Español at time’s up, at 300 × 350 and 420 × 350 with a long next name, and 420 × 350 and 560 × 420: Time’s up!, the name, the time, and Start whole, inside, and apart, the time as big as the words over it, and Time’s up! about its English size (${whole.join(' | ') || 'all four'})`);
    ok(await setLanguage(page, ik, 'en') && await ttUp(page, ik), '(English again)');
    await size([560, 420]);

    // 5. The last activity ends on All done: 🎉 and every slice checked. Light and dark.
    const fin = [];
    for (const [s, theme] of [[[300, 350], 'light'], [[560, 420], 'dark']]) {
      if (theme === 'dark') await setTheme(page, 'dark');
      await size(s);
      const e0 = (await saved()).endedAt;
      await put(ttRun(1000, 2));
      await eventually(async () => { const x = await saved(); return x.secondsLeft === 0 && !x.running && x.endedAt !== e0; }, 4000); await page.waitForTimeout(300);
      a = await face(); d = await saved();
      if (d.alarm || d.activeIndex !== 2 || !a.cheer || a.cheer.text !== '🎉' || !a.done || a.done.text !== 'All done!' || a.ticks.join() !== '0,1,2' || a.up || a.cut.length || !a.cheer.inside || !a.done.inside)
        fin.push(`${theme} ${named(s)}: ${JSON.stringify({ a, alarm: d.alarm, i: d.activeIndex })}`);
    }
    await setTheme(page, 'light');
    ok(!fin.length, `the last activity ends on All done, light at 300 × 350 and dark at 560 × 420: 🎉 and every slice checked (${fin.join(' | ') || 'both'})`);
    // At 560 × 420, an empty Task Timer, and All done in Español, have their button beside the pie.
    const beside = [];
    for (const [what, lang, data] of [['empty', 'en', ttPlan([])], ['All done in Español', 'es', ttPlan(TT_RWC, { activeIndex: 2, secondsLeft: 0, endedAt: Date.now() - 20000 })]]) {
      if (lang !== 'en') ok(await setLanguage(page, ik, lang) && await ttUp(page, ik), '(the window in Español)');
      await put(data); await page.waitForTimeout(300);
      a = await face();
      if (!a.pie || !a.btn || a.btn.box.x < a.pie.box.x + a.pie.box.w) beside.push(`${what}: ${JSON.stringify({ pie: a.pie && a.pie.box, btn: a.btn && a.btn.box })}`);
    }
    ok(!beside.length, `at 560 × 420, an empty Task Timer, and All done in Español, have their button beside the pie (${beside.join(' | ') || 'both'})`);
    ok(await setLanguage(page, ik, 'en'), '(English again)');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- A Task Timer on a page that isn't shown: the board rings each end once, Keep going moves on there, and the window
  // catches up when its page shows. Its ends are stored in the past, so the suite waits about a minute in all.
  ['Task Timer on another page: each end rings once, Keep going moves on there, and the window catches up', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(RING_SPY);
    await ctx.clock.install();   // (time runs as usual, and skips to each end a minute off: skipTo)
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    // The notes a board plays (or a window, ik), the toasts gone, and a page shown.
    const notes = (p, ik) => (ik ? ttIn(p, ik, () => (window.__audio || []).reduce((n, r) => n + r.notes.length, 0)) : p.evaluate(() => (window.__audio || []).reduce((n, r) => n + r.notes.length, 0)));
    const quiet = p => p.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
    const go = async b => { await page.evaluate(b => window.__board21.pages.go(b), b); await page.waitForTimeout(800); };
    const put = (b, ik, kind, v) => page.evaluate(([k, kind, v]) => window.__board21.writer.put(k, kind, v), [`${kind}:${b}:${ik}`, kind, v]);
    // The board's time, ahead of the test's once it skips. skipTo: time skips to just past at, and each tab's board wakes
    // for the end there, as it would then.
    const now = () => page.evaluate(() => Date.now());
    const skipTo = async at => { const ms = at + 200 - await now(); if (ms > 0) await ctx.clock.fastForward(ms); };
    // A count of notes once it reaches n, and half a second on. A second ring would come at once.
    const settle = async (count, n) => { if (await eventually(async () => await count() >= n)) await page.waitForTimeout(500); return count(); };
    // Reading, then Writing and Clean up, a minute each, running activity i, which ends at end.
    const ONE = [['📚', 'Reading', 20, '#4f8ef7'], ['✏️', 'Writing', 1, '#14b8a6'], ['🧹', 'Clean up', 1, '#a78bfa']];
    const chain = (end, i) => ttPlan(ONE, { activeIndex: i, running: true, endsAt: end, secondsLeft: 0 });
    const b1 = await page.evaluate(() => window.__board21.state.boardId);
    const ik = await addWin(page, 'task-timer'); await ttUp(page, ik);
    await page.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await page.waitForTimeout(800);
    const b2 = await page.evaluate(() => window.__board21.state.boardId);
    const L = await addWin(page, 'traffic-light');
    await page.evaluate(k => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + 700, y: v.y + 40, w: 300, h: 640 }); }, L);
    await ttChoose(page, L, 'follow');
    const lamp = () => ttIn(page, L, () => { const l = document.querySelector('.lamp.on'); return l ? l.dataset.c : null; });

    // 1. Page 2 shown, Reading's end more than a minute ago stays silent, Writing's within the minute rings once with
    // "Time's up", and Clean up's, 8 s on, rings once with "All done". The Traffic Light follows Clean up, then All done.
    await go(b1);
    const e1 = await now() - 52000, n0 = await notes(page);
    await put(b1, ik, 'conf', {});   // (no Keep going saved, as in a Task Timer from before)
    await put(b1, ik, 'data', chain(e1 - 60000, 0)); await page.waitForTimeout(300);   // (as the Task Timer saved it: its window doesn't hear)
    await hear(page); await go(b2);
    let said = await eventually(async () => (await heard(page)).includes('Task Timer · Time’s up'), 4000), light = await eventually(async () => await lamp() === 'green', 3000);
    const n1 = await settle(async () => await notes(page) - n0, 2);
    ok(said && light && n1 === 2 && (await heard(page)).length === 1, `on page 2, the end more than a minute ago is silent, the one within the minute rings once and says “Task Timer · Time’s up”, and the Traffic Light follows Clean up (${JSON.stringify({ heard: await heard(page), notes: n1, lamp: await lamp() })})`);
    await skipTo(e1 + 60000);   // (Clean up's end)
    const n2 = await settle(async () => await notes(page) - n0, 4);
    ok((await heard(page)).join(' | ') === 'Task Timer · Time’s up | Task Timer · All done' && n2 === 4 && await eventually(async () => await lamp() === 'red', 2000),
      `Clean up’s end rings once and says “Task Timer · All done”, and the Traffic Light turns red (${JSON.stringify({ heard: await heard(page), notes: n2, lamp: await lamp() })})`);
    // Back on page 1, the window shows All done from that end, and rings nothing.
    await go(b1); await ttUp(page, ik); await page.waitForTimeout(1500);   // (it catches up and saves, and would ring in this time)
    const d = (await ttSaved(page, ik)) || {}, done = await ttIn(page, ik, () => { const e = document.getElementById('all-done'); return !e.closest('.hidden') && e.textContent; });
    ok(d.activeIndex === 2 && d.secondsLeft === 0 && !d.running && !d.alarm && d.endedAt === e1 + 60000 && done === 'All done!' && await notes(page, ik) === 0,
      `back on page 1, the window shows All done from Clean up’s end and rings nothing (${JSON.stringify({ i: d.activeIndex, left: d.secondsLeft, running: d.running, alarm: d.alarm, from: d.endedAt - e1, done, window: await notes(page, ik) })})`);
    // On page 2 again, the Traffic Light still follows the All done the window saved.
    await go(b2);
    ok(await eventually(async () => await lamp() === 'red', 3000), `on page 2 again, the Traffic Light stays red for the All done the window saved (${await lamp()})`);

    // 2. Two tabs, both on page 2: each end rings once on this device. Then Keep going off: one ring, and time's up waits.
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push(e.message));
    await B.goto(BASE); await boardUp(B);
    const both = async () => (await notes(page)) + (await notes(B));
    // Whether a record (key) with the values in want has reached a tab's board.
    const reached = (p, key, want) => eventually(() => p.evaluate(([k, w]) => { const r = window.__board21.pages.held.get(k); return !!r && !!r.value && Object.keys(w).every(f => r.value[f] === w[f]); }, [key, want]));
    // Each board checks the pages it doesn't show every 5 s. Here each tab checks as soon as the content (and conf, the
    // settings) have reached it. False if one never had them.
    const checkNow = async (endsAt, conf) => {
      let had = true;
      for (const p of [page, B]) {
        had = await reached(p, `data:${b1}:${ik}`, { endsAt }) && (!conf || await reached(p, `conf:${b1}:${ik}`, conf)) && had;
        await p.evaluate(() => window.__board21.timers.send());
      }
      return had;
    };
    for (const [keep, want] of [[true, [2, 4]], [false, [2, 2]]]) {
      if (!keep) await put(b1, ik, 'conf', { autoNext: false });   // (as another tab turns it off)
      const conf = keep ? null : { autoNext: false }, m0 = await both(), f1 = await now() - 50000;
      await put(b1, ik, 'data', chain(f1, 1));
      const had = await checkNow(f1, conf);
      const m1 = await settle(async () => await both() - m0, want[0]);
      await skipTo(f1 + 60000);   // (Clean up's end)
      const again = keep || await checkNow(f1, conf);   // (Keep going off: both check again past the end, where it would ring)
      const m2 = await settle(async () => await both() - m0, want[1]);
      ok(had && again && m1 === want[0] && m2 === want[1], keep ? `two tabs on page 2: each end rings once on this device (${JSON.stringify([m1, m2])} notes)` : `Keep going off: one ring, and time’s up waits (${JSON.stringify([m1, m2])} notes)`);
    }
    // Keep going off, the last activity's end: one ring, and it says All done, as its window will.
    await quiet(page); await hear(page);
    const l0 = await both(), g1 = await now() - 2000;
    await put(b1, ik, 'data', chain(g1, 2));
    const had = await checkNow(g1);
    const l1 = await settle(async () => await both() - l0, 2);
    ok(had && l1 === 2 && (await heard(page)).join(' | ') === 'Task Timer · All done', `Keep going off, the last activity’s end rings once and says “Task Timer · All done” (${JSON.stringify({ notes: l1, heard: await heard(page) })})`);
    await B.close();

    // 3. A pinned Task Timer on page 1, with Keep going: the same from its pin's content and settings.
    const wid = (await page.evaluate(d => window.__board21.pins.make([{ widgetId: 'task-timer', name: 'Ring pin', data: d, config: { autoNext: true } }]), ttPlan(ONE)))[0];
    await go(b1);
    await page.evaluate(w => window.__board21.pins.open(w, { side: 'left' }), wid); await page.waitForTimeout(1000);   // (its window saved before the page changes)
    await go(b2); await quiet(page); await hear(page);
    const p0 = await notes(page), h1 = await now() - 50000;
    await page.evaluate(([w, v]) => window.__board21.pins.save(window.__board21.pins.byWid(w), 'data', v), [wid, chain(h1, 1)]);
    await page.evaluate(() => window.__board21.timers.send());   // (the board checks every 5 s: here at once)
    const pw = await settle(async () => await notes(page) - p0, 2);
    await skipTo(h1 + 60000);   // (Clean up's end)
    const p1 = await settle(async () => await notes(page) - p0, 4);
    ok(pw === 2 && p1 === 4 && (await heard(page)).includes('Ring pin · All done'), `a pinned Task Timer on page 1 rings each end once, and the last says “Ring pin · All done” (${JSON.stringify({ notes: [pw, p1], heard: await heard(page) })})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Traffic Light sideways, Follow timers, and the Timer\'s warning', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const F = (p, ik, fn, arg) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(fn, arg);
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    // (A submenu row: its label, ›, then its rows.)
    const menuOf = (p, ik) => p.evaluate(ik => { const row = i => i.separator ? '—' : i.heading ? `[${i.label}]` : i.choices ? i.choices.map(c => (c.checked ? '✓ ' : '') + c.label).join(', ') : i.sub ? `${i.label} › ` + i.sub.map(row).join(' | ') : (i.checked ? '✓ ' : '') + i.label; return window.__board21.state.wins.get(ik).menuItems.map(row).join(' | '); }, ik);
    const subOf = (p, ik) => p.locator(`.win[data-ikey="${ik}"] .win-label .sub`).textContent();
    // A window's ⌄ menu, and the item with this id in it, or in one of its submenus, as a teacher taps it. False when
    // there's no such item.
    const choose = async (p, ik, id) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForTimeout(200);
      let it = p.locator(`#menu [data-id="${id}"]`);
      for (const sub of await p.locator('#menu [data-act="sub"]').all()) {
        if (await it.count()) break;
        await sub.click(); await p.waitForTimeout(200);
        it = p.locator(`#menu-sub [data-id="${id}"]`);
      }
      if (!await it.count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
      await it.click(); await p.waitForTimeout(350); return true;
    };
    const confOf = (p, ik) => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
    const dataOf = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
    // The stored records of a window (content and config): key, rev, and value.
    const recsOf = (p, ik) => p.evaluate(async ik => JSON.stringify((await window.__board21.store.getAll()).filter(r => r.key.endsWith(':' + ik) && /^(data|conf):/.test(r.key)).map(r => [r.key, r.rev, r.value])), ik);
    // A Timer set as the Timer saves it, and shown in its window (as a change from another tab would be).
    const setTimer = (p, ik, s) => p.evaluate(async ([ik, s]) => {
      const w = window.__board21.state.wins.get(ik);
      await w.iframe.contentWindow.Board21.save(s);
      w.post('data', { data: s, reason: 'remote' });
    }, [ik, s]);
    const run = ms => ({ duration: 300000, remaining: 300000, endsAt: Date.now() + ms });   // a 5-minute Timer with ms left
    // The Traffic Light as it looks: the lamps lit, the lamps pressed (aria-pressed), and the title.
    const lightOf = (p, ik) => p.evaluate(ik => {
      const w = window.__board21.state.wins.get(ik), d = w && w.iframe.contentDocument;
      if (!d || !d.querySelector('.lamp')) return null;
      const pick = sel => Array.from(d.querySelectorAll(sel)).map(b => b.dataset.c).join(',');
      return { on: pick('.lamp.on'), pressed: pick('.lamp[aria-pressed="true"]'), title: document.querySelector(`.win[data-ikey="${ik}"] .win-label .sub`).textContent };
    }, ik);
    const NAME = { red: 'Red', yellow: 'Yellow', green: 'Green' };
    const looks = (l, c) => !!l && l.on === (c || '') && l.pressed === (c || '') && l.title === (c ? NAME[c] : '');
    const shows = (p, ik, c, ms = 3000) => eventually(async () => looks(await lightOf(p, ik), c), ms);
    const still = async (p, ik, c, ms = 700) => { await p.waitForTimeout(ms); return looks(await lightOf(p, ik), c); };
    const said = async (p, ik) => JSON.stringify(await lightOf(p, ik));

    // ---- 1. The Traffic Light turns sideways in a window wider than tall, and keeps its shape.
    await part('Shape', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      const raw = await page.evaluate(() => (self.BOARD21_WIDGETS.find(w => w.id === 'traffic-light') || {}).window || null);
      const reg = await page.evaluate(() => { const a = window.__board21.catalog().find(w => w.id === 'traffic-light'); return a && a.win; });
      ok(!!raw && !('aspectRatio' in raw) && !reg.aspectRatio && reg.minWidth === 90 && reg.minHeight === 90 && reg.width === 170 && reg.height === 380,
        `the registry: no shape lock, at least 90 × 90, and 170 × 380 to start (${JSON.stringify(raw)})`);
      const ik = await addWin(page, 'traffic-light');
      await connected(page, ik);
      const shape = () => F(page, ik, () => {
        const r = e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
        return { W: innerWidth, H: innerHeight, box: r(document.querySelector('.housing')), lamps: Array.from(document.querySelectorAll('.lamp')).map(b => Object.assign(r(b), { c: b.dataset.c })) };
      });
      const judge = s => {
        const [R, Y, G] = s.lamps, cx = l => l.x + l.w / 2, cy = l => l.y + l.h / 2, near = (a, b) => Math.abs(a - b) < 1;
        const inside = (a, b) => a.x >= b.x - 0.5 && a.y >= b.y - 0.5 && a.x + a.w <= b.x + b.w + 0.5 && a.y + a.h <= b.y + b.h + 0.5;
        return {
          row: near(cy(R), cy(Y)) && near(cy(Y), cy(G)) && R.x + R.w <= Y.x && Y.x + Y.w <= G.x,
          column: near(cx(R), cx(Y)) && near(cx(Y), cx(G)) && R.y + R.h <= Y.y && Y.y + Y.h <= G.y,
          order: s.lamps.map(l => l.c).join(),
          inside: s.lamps.every(l => l.w > 0 && inside(l, s.box)) && inside(s.box, { x: 0, y: 0, w: s.W, h: s.H }),
          thin: Math.min(s.box.w, s.box.h) / Math.max(s.box.w, s.box.h)
        };
      };
      const shaped = t => Math.abs(t - 170 / 380) < 0.01;   // (the light at 170 × 380: a 153 × 342 housing)
      const size = async (w, h) => { await page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 60, y: 60, w, h: h + 40 }), [ik, w, h]); await page.waitForTimeout(400); return shape(); };
      const px = s => `${Math.round(s.box.w)} × ${Math.round(s.box.h)} in ${s.W} × ${s.H}, lamps ${s.lamps.map(l => Math.round(l.w)).join('/')} px`;
      let s = await size(170, 380), j = judge(s);
      ok(s.W === 170 && s.H === 380 && j.column && j.inside && j.order === 'red,yellow,green', `170 × 380: upright, red on top, every lamp inside the light and the light inside the window (${px(s)})`);
      ok(Math.abs(s.box.w - 153) <= 3 && Math.abs(s.box.h - 342) <= 3 && Math.abs(s.box.x - 8.5) <= 3 && Math.abs(s.box.y - 19) <= 3 && s.lamps.every(l => Math.abs(l.w - 95) <= 3 && Math.abs(l.h - 95) <= 3),
        `and it looks as before: a 153 × 342 light, 95 px lamps, within a few pixels (${px(s)})`);
      s = await size(200, 200); j = judge(s);
      ok(s.W === 200 && s.H === 200 && j.column && j.inside && shaped(j.thin), `200 × 200, a square: upright, and still the same light, not a box (${px(s)}, ${j.thin.toFixed(2)})`);
      await F(page, ik, () => { window.__same = 1; });
      s = await size(380, 170); j = judge(s);
      ok(s.W === 380 && s.H === 170 && j.row && j.inside && j.order === 'red,yellow,green', `380 × 170: sideways, red on the left of yellow on the left of green, all inside (${px(s)})`);
      ok(Math.abs(s.box.w - 342) <= 3 && Math.abs(s.box.h - 153) <= 3 && s.lamps.every(l => Math.abs(l.w - 95) <= 3), `the same light on its side (${px(s)})`);
      ok(await F(page, ik, () => window.__same === 1), 'it turned with no reload');
      const tab = await F(page, ik, () => Array.from(document.querySelectorAll('.lamp')).map(b => b.getAttribute('aria-label')).join());
      ok(tab === 'Red,Yellow,Green', `the order to tab through stays red, yellow, green (${tab})`);
      s = await size(300, 301); j = judge(s);
      ok(j.column && j.inside && await F(page, ik, () => window.__same === 1), `a little taller than wide again: upright, with no reload (${px(s)})`);
      const odd = [];
      for (const [w, h] of [[90, 90], [91, 90], [120, 600], [600, 120], [1000, 170], [170, 780], [400, 401], [401, 400]]) {
        s = await size(w, h); j = judge(s);
        const want = w > h ? j.row : j.column;
        if (s.W !== w || s.H !== h || !want || !j.inside || !shaped(j.thin)) odd.push(`${w} × ${h}: ${px(s)}${want ? '' : ' (turned the wrong way)'}`);
      }
      ok(!odd.length, `at every size, upright when height ≥ width and sideways when wider, the lamps never overlap or spill out, and it's always the same light${odd.length ? ': ' + odd.join('; ') : ''}`);
      // A long window gets the same light, centered, not a long bar.
      s = await size(1000, 170); j = judge(s);
      ok(j.row && Math.abs(s.box.w - 342) <= 3 && Math.abs(s.box.h - 153) <= 3 && Math.abs(s.box.x + s.box.w / 2 - 500) <= 1 && s.lamps.every(l => Math.abs(l.w - 95) <= 3),
        `1000 × 170: the same light as at 380 × 170, centered, not a long bar (${px(s)})`);
      s = await size(170, 700); j = judge(s);
      ok(j.column && Math.abs(s.box.w - 153) <= 3 && Math.abs(s.box.h - 342) <= 3 && Math.abs(s.box.y + s.box.h / 2 - 350) <= 1 && s.lamps.every(l => Math.abs(l.w - 95) <= 3),
        `170 × 700: the same light as at 170 × 380, centered (${px(s)})`);
      // A browser without container query units (iPadOS before 16, Chrome before 105) skips every size given in them.
      await F(page, ik, () => { const st = document.querySelector('style'); window.__css = st.textContent; st.textContent = st.textContent.replace(/[^;{}]*\dcq(?:w|h|i|b|min|max)\b[^;{}]*;?/g, '').replace(/container-type:[^;}]*;?/g, ''); });
      const old = [];
      for (const [w, h] of [[380, 170], [600, 120], [1000, 170], [170, 380], [120, 600], [170, 700], [200, 200]]) {
        s = await size(w, h); j = judge(s);
        if (!(w > h ? j.row : j.column) || !j.inside || !shaped(j.thin)) old.push(`${w} × ${h}: ${px(s)}`);
      }
      await F(page, ik, () => { document.querySelector('style').textContent = window.__css; });
      ok(!old.length, `in a browser without container query units, the lamps stay inside the light too${old.length ? ': ' + old.join('; ') : ''}`);
      await size(170, 380);
      await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik); await page.waitForTimeout(600);
      s = await shape(); j = judge(s);
      ok(s.W > s.H && j.row && j.inside, `Fill the board on a wide board: sideways (${px(s)})`);
      await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik); await page.waitForTimeout(400);
      s = await shape(); j = judge(s);
      ok(s.W === 170 && s.H === 380 && j.column, `back to its window: upright again (${px(s)})`);
      await ctx.close();
    });

    // ---- 2. The Timer turns amber near the end.
    await part('Timer warning', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      const ik = await addWin(page, 'timer');
      await connected(page, ik);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 60, y: 60, w: 420, h: 320 }), ik);
      await page.waitForTimeout(300);
      const look = () => F(page, ik, () => {
        const probe = document.createElement('i'); probe.style.color = 'var(--b21-warning)'; document.body.appendChild(probe);
        const amber = getComputedStyle(probe).color; probe.remove();
        return { amber, bar: getComputedStyle(document.getElementById('bar')).backgroundColor, digits: getComputedStyle(document.getElementById('display')).color,
          done: document.body.classList.contains('done'), bg: getComputedStyle(document.body).backgroundColor, text: document.getElementById('display').textContent };
      });
      // Amber: the bar in the warning color, and the digits in its hue (darkened for text in a light theme).
      const hued = (c, a) => { const x = hslOf(hexOf(c)), y = hslOf(hexOf(a)); return x.s > 0.3 && hueGap(x.h, y.h) <= 10; };
      const amber = async () => { await page.waitForTimeout(600); const l = await look(); return { yes: l.bar === l.amber && hued(l.digits, l.amber), no: l.bar !== l.amber && !hued(l.digits, l.amber), l }; };
      const remote = d => page.evaluate(([ik, d]) => window.__board21.state.wins.get(ik).post('data', { data: d, reason: 'remote' }), [ik, d]);
      const bg0 = (await look()).bg;
      const items = await page.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.flatMap(i => i.choices || [i]).filter(i => /^warn:/.test(i.id)).map(i => i.id).join(), ik);
      const menu = await menuOf(page, ik);
      ok(menu === 'Undo | Subtract one minute | End time | — | Sound › ✓ Beep | Chime | Bell | Marimba | Gentle | Alarm | No sound | — | [Rings for] | Once | ✓ 10 seconds | 30 seconds | — | [Warning] | Off, ✓ 1m, 2m, 5m, 10m | Warning sound' && items === 'warn:0,warn:1,warn:2,warn:5,warn:10',
        `the menu: after Sound, a line, then Warning with Off, 1m, 2m, 5m, and 10m; 1m is checked (${menu}; ${items})`);
      ok(await choose(page, ik, 'warn:2') && ((await confOf(page, ik)) || {}).warn === 2 && /✓ 2m\b/.test(await menuOf(page, ik)), `2m is saved with the Timer and checked (${JSON.stringify(await confOf(page, ik))})`);
      // A config saved before this release has no warn: 1 minute.
      await page.evaluate(ik => window.__board21.state.wins.get(ik).post('config', { config: { sound: false } }), ik); await page.waitForTimeout(300);
      let m = await menuOf(page, ik);
      ok(/✓ No sound/.test(m) && /✓ 1m\b/.test(m) && !/✓ 2m\b/.test(m), `an older Timer’s { sound: false } reads as 1m, still silent (${m})`);
      await page.evaluate(ik => window.__board21.state.wins.get(ik).post('config', { config: { sound: 'chime' } }), ik); await page.waitForTimeout(300);
      m = await menuOf(page, ik);
      ok(/✓ Chime/.test(m) && /✓ 1m\b/.test(m), `and { sound: 'chime' } as 1m too (${m})`);
      await page.evaluate(ik => window.__board21.state.wins.get(ik).post('config', { config: { sound: 'chime', warn: 7 } }), ik); await page.waitForTimeout(300);
      ok(/✓ 1m\b/.test(await menuOf(page, ik)), 'a warning it doesn’t offer reads as 1m');
      await choose(page, ik, 'warn:5');
      await choose(page, ik, 'sound:bell');
      let c = await confOf(page, ik);
      ok(!!c && c.sound === 'bell' && c.warn === 5, `picking a sound keeps the warning (${JSON.stringify(c)})`);
      await choose(page, ik, 'warn:1');
      c = await confOf(page, ik);
      ok(!!c && c.sound === 'bell' && c.warn === 1, `and picking a warning keeps the sound (${JSON.stringify(c)})`);
      // 10m: a Timer longer than 10 minutes turns amber with 10:00 left.
      ok(await choose(page, ik, 'warn:10') && ((await confOf(page, ik)) || {}).warn === 10 && /✓ 10m\b/.test(await menuOf(page, ik)), `10m is saved with the Timer and checked (${JSON.stringify(await confOf(page, ik))})`);
      await remote({ duration: 900000, remaining: 900000, endsAt: Date.now() + 660000 });
      const a11 = await amber(), s11 = await subOf(page, ik);
      await remote({ duration: 900000, remaining: 900000, endsAt: Date.now() + 570000 });
      const a9 = await amber(), s9 = await subOf(page, ik);
      ok(a11.no && s11 === 'Running' && a9.yes && s9 === 'Almost done', `a 15-minute Timer with 10m: 11 minutes left, Running; 9:30 left, amber and Almost done (${s11}, ${s9}, ${JSON.stringify(a9.l)})`);
      await choose(page, ik, 'warn:1');
      // The look and the title.
      await remote(run(30000));
      let a = await amber();
      ok(a.yes && await subOf(page, ik) === 'Almost done', `30 seconds left of 5 minutes: the bar in the warning color and the digits in its hue, and the title says Almost done (${JSON.stringify(a.l)}, ${await subOf(page, ik)})`);
      ok(!a.l.done && a.l.bg === bg0, `the rest of the window stays as it is (${a.l.bg})`);
      await page.locator('.win[data-ikey="timer:1"] .win-label').click(); await page.waitForTimeout(200);
      await page.screenshot({ path: OUT + 'timer-warning-menu.png' });
      await page.keyboard.press('Escape');
      await remote(run(90000));
      a = await amber();
      ok(a.no && await subOf(page, ik) === 'Running', `90 seconds left: not amber, Running (${JSON.stringify(a.l)})`);
      await remote(run(30000)); await amber();
      await page.frameLocator('.win[data-ikey="timer:1"] iframe').locator('#plus').click();
      a = await amber();
      ok(a.no && await subOf(page, ik) === 'Running', `+1:00 takes it back above the warning: not amber (${a.l.text})`);
      await choose(page, ik, 'warn:0');
      await remote(run(30000));
      a = await amber();
      ok(a.no && await subOf(page, ik) === 'Running' && ((await confOf(page, ik)) || {}).warn === 0, `Off: 30 seconds left, never amber (${JSON.stringify(a.l)})`);
      await choose(page, ik, 'warn:1');
      await remote({ duration: 60000, remaining: 60000, endsAt: Date.now() + 30000 });
      a = await amber();
      ok(a.no && await subOf(page, ik) === 'Running', `a 1-minute Timer with a 1-minute warning never warns (${JSON.stringify(a.l)})`);
      await remote({ duration: 300000, remaining: 30000, endsAt: null });
      a = await amber();
      ok(a.yes && await subOf(page, ik) === 'Almost done', `paused with 30 seconds left: amber, and the title says Almost done (${JSON.stringify(a.l)}, ${await subOf(page, ik)})`);
      await remote({ duration: 300000, remaining: 0, endsAt: null });
      await page.waitForTimeout(300);
      let l = await look();
      ok(l.done && l.bar !== l.amber && l.digits !== l.amber && await subOf(page, ik) === 'Time’s up', `done: Time’s up, not amber (${JSON.stringify(l)})`);
      // The warning saves nothing.
      await setTimer(page, ik, run(30000));
      await page.waitForTimeout(600);
      const before = await recsOf(page, ik);
      await page.waitForTimeout(1500);   // (the warning runs on: a save for it would come in this time)
      a = await amber();
      ok(a.yes && await recsOf(page, ik) === before, `nothing is saved for the warning (${before})`);
      // It keeps its warning when it loads again, and when another tab changes it. Picking a sound after either keeps it.
      await choose(page, ik, 'warn:0');
      await page.evaluate(ik => window.__board21.state.wins.get(ik).reload(), ik); await page.waitForTimeout(300);
      await connected(page, ik); await page.waitForTimeout(500);
      m = await menuOf(page, ik);
      ok(/✓ Off/.test(m) && !/✓ 1m\b/.test(m), `loaded again: Off is still chosen (${m})`);
      await remote(run(30000));
      a = await amber();
      ok(a.no && await subOf(page, ik) === 'Running', `and with 30 seconds left it isn’t amber (${JSON.stringify(a.l)})`);
      await choose(page, ik, 'sound:chime');
      c = await confOf(page, ik);
      ok(!!c && c.sound === 'chime' && c.warn === 0, `picking a sound then keeps Off (${JSON.stringify(c)})`);
      await page.evaluate(ik => window.__board21.state.wins.get(ik).post('config', { config: { sound: 'bell', warn: 2 }, reason: 'remote' }), ik); await page.waitForTimeout(300);
      m = await menuOf(page, ik);
      ok(/✓ Bell/.test(m) && /✓ 2m\b/.test(m), `2m chosen in another tab shows here (${m})`);
      await choose(page, ik, 'sound:marimba');
      c = await confOf(page, ik);
      ok(!!c && c.sound === 'marimba' && c.warn === 2, `and picking a sound then keeps it (${JSON.stringify(c)})`);
      await ctx.close();
    });

    // ---- 3. Follow timers.
    await part('Follow timers', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      await page.evaluate(() => window.__board21.history.cfg({ quiet: 36e5, every: 36e5, skipOpen: true }));
      const L = await addWin(page, 'traffic-light'), T1 = await addWin(page, 'timer');
      await connected(page, L); await connected(page, T1);
      await page.evaluate(([L, T1]) => { const b = window.__board21; b.setRect(L, { x: 40, y: 40, w: 380, h: 210 }); b.setRect(T1, { x: 460, y: 40, w: 380, h: 300 }); }, [L, T1]);
      const lamp = (c, p = page) => p.frameLocator(`.win[data-ikey="${L}"] iframe`).locator(`.lamp.${c}`).click();
      const timersIn = (ik, p = page) => F(p, ik, () => JSON.stringify(Board21.context.timers === undefined ? 'none' : Board21.context.timers));
      const menu = await menuOf(page, L);
      ok(menu === 'All off | — | Follow timers' && await confOf(page, L) === null, `the menu: All off, a line, then Follow timers, off; the colors are tapped on the light (${menu})`);
      await lamp('red');
      ok(await shows(page, L, 'red') && JSON.stringify(await dataOf(page, L)) === '{"active":"red"}', 'the teacher taps red');
      await setTimer(page, T1, run(200000));
      ok(await still(page, L, 'red', 900), `Follow timers off: a running Timer changes nothing (${await said(page, L)})`);
      ok(await choose(page, L, 'follow') && JSON.stringify(await confOf(page, L)) === '{"follow":true}' && /✓ Follow timers$/.test(await menuOf(page, L)), `Follow timers is saved with the light as { follow: true } (${JSON.stringify(await confOf(page, L))})`);
      ok(await shows(page, L, 'green'), `on: a Timer running gives green (${await said(page, L)})`);
      await page.screenshot({ path: OUT + 'follow-green.png' });
      await setTimer(page, T1, run(30000));
      ok(await shows(page, L, 'yellow'), `inside its warning, yellow (${await said(page, L)})`);
      await page.frameLocator(`.win[data-ikey="${T1}"] iframe`).locator('#reset').click();
      ok(await shows(page, L, 'red'), `reset, the Timer is idle and ignored: the teacher’s red (${await said(page, L)})`);
      await setTimer(page, T1, run(200000));
      ok(await shows(page, L, 'green'), 'started again, green');
      await page.evaluate(ik => window.__board21.closeWin(ik, { quiet: true }), T1);
      ok(await shows(page, L, 'red'), `its window closed: the teacher’s red (${await said(page, L)})`);
      await page.evaluate(() => window.__board21.openWidget('timer')); await connected(page, T1);
      ok(await shows(page, L, 'green'), `opened again, still running: green (${await said(page, L)})`);
      // A choice while following shows at once, until the followed color next changes.
      ok(await choose(page, L, 'off') && await shows(page, L, null, 1500) && JSON.stringify(await dataOf(page, L)) === '{"active":null}', `All off in the menu while following: all off at once, and saved (${await said(page, L)})`);
      await setTimer(page, T1, run(62500));
      ok(await still(page, L, null, 700), `the same timer, still green: the teacher’s choice stays (${await said(page, L)})`);
      ok(await shows(page, L, 'yellow', 4000), `its warning: following takes over, yellow (${await said(page, L)})`);
      await lamp('green');
      ok(await shows(page, L, 'green', 600) && JSON.stringify(await dataOf(page, L)) === '{"active":"green"}', 'a tap on green while following: green at once, and saved');
      // It ends: red, about when the Timer itself turns red.
      const ends = Date.now() + 1500;
      await setTimer(page, T1, { duration: 300000, remaining: 300000, endsAt: ends });
      const when = await page.evaluate(async ([L, T1]) => {
        const doc = ik => window.__board21.state.wins.get(ik).iframe.contentDocument;
        const out = { light: 0, timer: 0 }, t0 = Date.now();
        while (Date.now() - t0 < 5000 && !(out.light && out.timer)) {
          if (!out.light && doc(L).querySelector('.lamp.red.on')) out.light = Date.now();
          if (!out.timer && doc(T1).body.classList.contains('done')) out.timer = Date.now();
          await new Promise(r => setTimeout(r, 20));
        }
        return out;
      }, [L, T1]);
      ok(when.light && when.timer && Math.abs(when.light - when.timer) <= 300 && when.light >= ends - 50, `ended: red within 250 ms or so of the Timer’s own red (light ${when.light - ends} ms, Timer ${when.timer - ends} ms after the end)`);
      ok(await shows(page, L, 'red'), `and red stays (${await said(page, L)})`);
      await page.screenshot({ path: OUT + 'follow-red.png' });
      // Two Timers.
      const T2 = await addWin(page, 'timer'); await connected(page, T2);
      await page.evaluate(ik => window.__board21.setRect(ik, { x: 880, y: 40, w: 380, h: 300 }), T2);
      await setTimer(page, T2, run(200000));
      ok(await still(page, L, 'red', 900), `an ended Timer beside a running one: red (${await said(page, L)})`);
      await setTimer(page, T1, run(200000)); await setTimer(page, T2, run(30000));
      ok(await shows(page, L, 'yellow'), `two running: it follows the one with less time left, the second (${await said(page, L)})`);
      await setTimer(page, T1, run(30000)); await setTimer(page, T2, run(200000));
      ok(await shows(page, L, 'yellow'), `and the first, the other way round (${await said(page, L)})`);
      await setTimer(page, T1, run(100000)); await setTimer(page, T2, run(200000));
      ok(await shows(page, L, 'green'), 'both before their warnings: green');
      await setTimer(page, T1, { duration: 300000, remaining: 30000, endsAt: null });
      ok(await shows(page, L, 'yellow'), 'one paused inside its warning, with less left: yellow');
      ok(await still(page, L, 'yellow', 2000), `a paused Timer holds its color (${await said(page, L)})`);   // (2 s: a light that followed the time would change)
      const tl = JSON.parse(await timersIn(L));
      ok(Array.isArray(tl) && tl.length === 2 && tl[0].id === 'timer:1' && tl[0].endsAt === null && tl[0].remaining === 30000 && tl[0].warnMs === 60000 && tl[1].id === 'timer:2' && typeof tl[1].endsAt === 'number' && tl[1].remaining === null && tl[1].warnMs === 60000,
        `the light has the board’s list: { id, endsAt, remaining, warnMs } for each (${JSON.stringify(tl)})`);
      // The board reads each Timer's warning as the Timer does: its menu choice, 1 minute for anything else, and none
      // for a Timer no longer than its warning.
      const warnIn = async id => (JSON.parse(await timersIn(L)).find(t => t.id === id) || {}).warnMs;
      const warns = [];
      await choose(page, T1, 'warn:2'); warns.push(await eventually(async () => await warnIn('timer:1') === 120000, 2000));
      await choose(page, T1, 'warn:10'); warns.push(await eventually(async () => await warnIn('timer:1') === 0, 2000));   // (a 5-minute Timer)
      await setTimer(page, T1, { duration: 900000, remaining: 900000, endsAt: Date.now() + 800000 }); warns.push(await eventually(async () => await warnIn('timer:1') === 600000, 2000));
      await setTimer(page, T1, { duration: 300000, remaining: 30000, endsAt: null });
      await choose(page, T1, 'warn:0'); warns.push(await eventually(async () => await warnIn('timer:1') === 0, 2000));
      await F(page, T1, () => Board21.saveConfig({ sound: 'beep', warn: 7 })); warns.push(await eventually(async () => await warnIn('timer:1') === 60000, 2000));
      await choose(page, T1, 'warn:1');
      await setTimer(page, T2, { duration: 60000, remaining: 60000, endsAt: Date.now() + 30000 }); warns.push(await eventually(async () => await warnIn('timer:2') === 0, 2000));
      ok(warns.every(Boolean), `the list’s warnMs follows each Timer’s warning: 2 minutes, 10 minutes for a 15-minute Timer and none for a 5-minute one, Off, an unknown one as 1 minute, and none for a 1-minute Timer (${warns.join(', ')})`);
      // A new time's up keeps it red for 30 seconds, while its sound rings. Then it follows the running or paused Timer
      // with the least time left. With nothing else running or paused, it stays red.
      await setTimer(page, T1, { duration: 300000, remaining: 0, endsAt: null, endedAt: Date.now() - 27500 });
      await setTimer(page, T2, run(200000));
      const red30 = await still(page, L, 'red', 700), seen30 = await said(page, L);
      const next = await shows(page, L, 'green', 5000), seenNext = await said(page, L);
      await setTimer(page, T2, { duration: 300000, remaining: 300000, endsAt: null });
      const alone = await shows(page, L, 'red', 2000) && await still(page, L, 'red', 1000);
      ok(red30 && next && alone, `a time’s up 27.5 s ago beside a running Timer: red until 30 s have passed, then the running Timer’s green; with nothing else running, red stays (${seen30} | ${seenNext} | ${await said(page, L)})`);
      // Following writes nothing: through green, yellow, and red, the light's records don't change.
      await page.evaluate(ik => window.__board21.closeWin(ik, { quiet: true }), T2);
      // A Timer from a crafted file: the board reads it as the Timer does, so the light agrees with the Timer's amber.
      const crafted = [];
      for (const [what, d] of [
        ['a time left that isn’t a number', { duration: 300000, remaining: 'x', endsAt: Date.now() + 30000 }],
        ['an end more than a day away', { duration: 300000, remaining: 30000, endsAt: Date.now() + 2 * 864e5 }],
        ['an end that isn’t a number', { duration: 300000, remaining: 30000, endsAt: 'soon' }],
        ['a length that isn’t a number', { duration: 'x', remaining: 30000, endsAt: null }]
      ]) {
        await setTimer(page, T1, d);
        const agree = await eventually(async () => await F(page, T1, () => document.body.classList.contains('warn')) && looks(await lightOf(page, L), 'yellow'), 2000);
        if (!agree) crafted.push(`${what}: Timer ${await subOf(page, T1)}, light ${await said(page, L)}, list ${await timersIn(L)}`);
      }
      ok(!crafted.length, `a Timer from a crafted file, in its warning: amber, and the light yellow${crafted.length ? ': ' + crafted.join('; ') : ''}`);
      await setTimer(page, T1, run(200000));
      ok(await shows(page, L, 'green'), 'green');
      const recs0 = await recsOf(page, L);
      await setTimer(page, T1, run(61200));
      const sawYellow = await shows(page, L, 'yellow', 3000);
      await setTimer(page, T1, run(800));
      const sawRed = await shows(page, L, 'red', 3000);
      await page.waitForTimeout(600);
      ok(sawYellow && sawRed && await recsOf(page, L) === recs0 && JSON.stringify(await dataOf(page, L)) === '{"active":"green"}', `through green, yellow, and red, the light’s stored records never change: only the teacher’s green (${recs0})`);
      // Board history keeps the teacher's color.
      const hid = await page.evaluate(() => window.__board21.history.save('Follow timers'));
      const line = hid && await page.evaluate(async id => { const h = window.__board21.history, exp = (await h.get(id)).body.exp, w = h.winsOf(exp)['traffic-light:1']; return w && w[5]; }, hid);
      ok(line === 'Green' && await shows(page, L, 'red', 500), `the Board history line says the teacher’s Green while the light shows red (${line})`);
      // Two tabs on one board: both follow, and neither writes.
      await setTimer(page, T1, run(200000));
      const B = await ctx.newPage(); B.on('pageerror', e => errors.push('B: ' + e.message));
      await B.goto(BASE); await boardUp(B); await connected(B, L);
      ok(await shows(page, L, 'green') && await shows(B, L, 'green'), 'two tabs: both green');
      // A tap while following shows in the other tab too, until the next phase.
      await lamp('red');
      ok(await shows(page, L, 'red', 1500) && await shows(B, L, 'red', 2000) && await still(B, L, 'red', 1000), `a tap on red in one tab shows red in the other too (${await said(page, L)} | ${await said(B, L)})`);
      const recs1 = await recsOf(page, L);
      await setTimer(page, T1, run(61200));
      ok(await shows(page, L, 'yellow', 3500) && await shows(B, L, 'yellow', 3500), `both turn yellow at its warning (${await said(page, L)} | ${await said(B, L)})`);
      await page.waitForTimeout(500);
      ok(await recsOf(page, L) === recs1 && await recsOf(B, L) === recs1, 'and neither writes the light’s content');
      await lamp('green', B);
      ok(await shows(B, L, 'green', 1500) && await shows(page, L, 'green', 2000) && await still(page, L, 'green', 1000), `a tap on green in the other tab shows in both (${await said(page, L)} | ${await said(B, L)})`);
      await B.close();
      // A Timer running on another page counts too.
      await page.frameLocator(`.win[data-ikey="${T1}"] iframe`).locator('#reset').click();
      ok(await shows(page, L, 'green'), 'its Timer reset: the teacher’s green');
      await page.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await page.waitForTimeout(900);
      const P2 = await addWin(page, 'timer'); await connected(page, P2);
      await setTimer(page, P2, run(30000)); await page.waitForTimeout(400);
      await page.evaluate(() => window.__board21.pages.go(1)); await page.waitForTimeout(900);
      await connected(page, L);
      ok(await shows(page, L, 'yellow') && JSON.parse(await timersIn(L)).map(t => t.id).join() === '2/timer:1', `a Timer running on another page counts: yellow in its warning (${await said(page, L)}, ${await timersIn(L)})`);
      // Who gets the list: the Traffic Light and the Clock. Nothing else.
      await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      const NP = await addWin(page, 'name-picker'), CL = await addWin(page, 'clock'), PG = await addWin(page, 'sdk-playground');
      for (const ik of [NP, CL, PG]) await connected(page, ik);
      for (const ik of [NP, CL, PG]) await F(page, ik, () => { window.__got = []; addEventListener('message', e => { if (e.data && e.data.type === 'timers') window.__got.push(e.data.timers); }); if (Board21.on) Board21.on('timers', t => { window.__heardTimers = t; }); });
      await setTimer(page, T1, run(200000)); await page.waitForTimeout(800);
      const got = {};
      for (const ik of [NP, CL, PG]) got[ik] = await F(page, ik, () => ({ posts: window.__got.length, last: window.__got[window.__got.length - 1] || null, ctx: Board21.context.timers === undefined ? 'none' : Board21.context.timers, heard: window.__heardTimers || null }));
      ok(got[NP].posts === 0 && got[NP].ctx === 'none' && got[PG].posts === 0 && got[PG].ctx === 'none', `a Name Picker and the SDK Playground never get the list (${JSON.stringify([got[NP], got[PG]])})`);
      ok(got[CL].posts === 1 && Array.isArray(got[CL].ctx) && got[CL].last && got[CL].last.some(t => t.id === 'timer:1') && Array.isArray(got[CL].heard) && got[CL].heard.some(t => t.id === 'timer:1'),
        `a Clock window gets it, as 'timers' and in its context (${JSON.stringify(got[CL])})`);
      await ctx.close();
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Stopwatch', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const F = (p, ik, fn, arg) => p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(fn, arg);
    const connected = (p, ik) => eventually(() => p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
    // A board with a Stopwatch: Fill at 100% (window px are screen px), or the 16:9 board on a 1366 × 768 Chromebook
    // at its default size (zoom 0.57).
    const board = async (opts = {}, chromebook = false) => {
      const ctx = await browser.newContext(Object.assign({ viewport: chromebook ? { width: 1366, height: 768 } : { width: 1200, height: 800 } }, opts));
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page);
      if (!chromebook) await freeBoard(page);
      const ik = await addWin(page, 'stopwatch');
      ok(await connected(page, ik), '(the Stopwatch opens)');
      await page.waitForTimeout(300);
      return { ctx, p: page, ik };
    };
    const size = async (p, ik, w, h) => { await p.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 40, y: 40, w, h: h + 40 }), [ik, w, h]); await p.waitForTimeout(600); };
    const inner = (p, ik) => F(p, ik, () => [innerWidth, innerHeight]);
    // What the window shows: the buttons on, the main button's word, the time as a screen reader hears it, the line
    // under the time, the record line, the list's rows as a screen reader hears them, and the title.
    const look = async (p, ik) => Object.assign(await F(p, ik, () => {
      const $ = id => document.getElementById(id), shown = e => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
      const words = el => [...el.children].filter(e => e.tagName !== 'svg' && getComputedStyle(e).display !== 'none').map(e => e.textContent).filter(Boolean).join(' ');
      return { on: ['lap', 'reset', 'undo', 'start', 'stop'].filter(id => $(id).classList.contains('on')).join(','), main: $('startLbl').textContent, time: $('timeText').textContent,
        phase: $('face').dataset.phase, mode: $('face').dataset.mode, veiled: $('face').classList.contains('veiled'),
        note: shown($('note')) ? words($('note')) : '', rec: shown($('rec')) ? words($('rec')) : '',
        rows: [...document.querySelectorAll('#lrows .lrow[aria-label]')].map(r => r.getAttribute('aria-label')) };
    }), { title: await p.locator(`.win[data-ikey="${ik}"] .win-label .sub`).textContent() });
    const saved = (p, ik) => p.evaluate(ik => window.__board21.state.data.get(ik) || null, ik);
    const confOf = (p, ik) => p.evaluate(ik => window.__board21.state.conf.get(ik) || null, ik);
    // The menu as the board draws it: a line, a [heading], ✓ for a check, and (greyed) for a row greyed out.
    const menuOf = (p, ik) => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (greyed)' : '')).join(' | '), ik);
    const choose = async (p, ik, id) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.waitForTimeout(200);
      const it = p.locator(`#menu [data-id="${id}"]`);
      if (!await it.count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); return false; }
      await it.click(); await p.waitForTimeout(450); return true;
    };
    // Content and config as another tab saves them. ago: started that many ms ago.
    const set = (p, ik, d, c) => p.evaluate(async ([ik, d, c]) => {
      const w = window.__board21.state.wins.get(ik);
      if (c) { await w.iframe.contentWindow.Board21.saveConfig(c); w.post('config', { config: c, reason: 'remote' }); }
      if (d) { d = Object.assign({}, d); if (d.ago != null) { d.startedAt = Date.now() - d.ago; delete d.ago; } await w.iframe.contentWindow.Board21.save(d); w.post('data', { data: d, reason: 'remote' }); }
      await new Promise(r => setTimeout(r, 400));
    }, [ik, d, c]);
    const C = o => Object.assign({ hundredths: true, laps: true, list: false, hide: false, record: false, goal: 'short' }, o);
    // A box in the window, on the page (screen px).
    const boxOf = (p, ik, sel) => p.evaluate(([ik, sel]) => {
      const f = window.__board21.state.wins.get(ik).iframe, fr = f.getBoundingClientRect(), e = f.contentDocument.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect(), k = fr.width / f.contentWindow.innerWidth;
      return { x: fr.left + r.left * k, y: fr.top + r.top * k, w: r.width * k, h: r.height * k, cx: fr.left + (r.left + r.width / 2) * k, cy: fr.top + (r.top + r.height / 2) * k };
    }, [ik, sel]);
    const same = (a, b) => !!a && !!b && ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 1);
    const inside = (pt, b) => pt.cx > b.x && pt.cx < b.x + b.w && pt.cy > b.y && pt.cy < b.y + b.h;
    // A finger (the mouse) pressed on a button for hold ms. The window notes when it landed and when it lifted.
    const spy = (p, ik) => F(p, ik, () => { if (window.__spy) return; window.__spy = 1; addEventListener('pointerdown', () => { window.__down = Date.now(); }, true); addEventListener('pointerup', () => { window.__up = Date.now(); }, true); });
    const press = async (p, ik, id, hold = 0) => {
      const b = await boxOf(p, ik, '#' + id);
      await p.mouse.move(b.cx, b.cy); await p.mouse.down(); if (hold) await p.waitForTimeout(hold); await p.mouse.up();
      await p.waitForTimeout(250);
      return F(p, ik, () => ({ down: window.__down, up: window.__up }));
    };
    const tapAt = async (p, pt) => { await p.mouse.click(pt.cx, pt.cy); await p.waitForTimeout(250); };
    const dbl = async (p, ik, id) => { const b = await boxOf(p, ik, '#' + id); await p.mouse.dblclick(b.cx, b.cy); await p.waitForTimeout(700); };
    // Taps 150 ms apart, at places taken before.
    const quick = async (p, pts) => { for (const pt of pts) { await p.mouse.click(pt.cx, pt.cy); await p.waitForTimeout(150); } };
    const settled = async (p, ik, fn) => { let d; await eventually(async () => { d = await saved(p, ik); return !!d && fn(d); }, 3000); return d; };
    const rectOf = (p, ik) => p.evaluate(ik => JSON.stringify(window.__board21.state.insts.get(ik).rect), ik);
    // “Let go to stop”, if it shows: its box on the page, down to the bottom of its g and p, and its size on the screen.
    const cueOf = (p, ik) => p.evaluate(ik => {
      const f = window.__board21.state.wins.get(ik).iframe, fr = f.getBoundingClientRect(), cw = f.contentWindow, k = fr.width / cw.innerWidth;
      const e = [...f.contentDocument.querySelectorAll('body *')].find(e => e.textContent.trim() === 'Let go to stop' && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        e.getBoundingClientRect().width > 2 && ![...e.children].some(c => c.textContent.trim() === 'Let go to stop'));
      if (!e) return null;
      const r = e.getBoundingClientRect(), cs = cw.getComputedStyle(e), c = f.contentDocument.createElement('canvas').getContext('2d');
      c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const down = c.measureText('Let go to stop').actualBoundingBoxDescent;
      return { x: fr.left + r.left * k, y: fr.top + r.top * k, w: r.width * k, h: (r.height + down) * k, px: parseFloat(cs.fontSize) * k };
    }, ik);
    const meets = (a, b) => !!a && !!b && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    // Meets, or comes within 2 px above or below: words that touch the time or a button.
    const near = (a, b) => meets(a && { x: a.x, y: a.y - 2, w: a.w, h: a.h + 4 }, b);

    // ---- 1. The buttons: the time is taken when the finger lands, and every tap acts at once.
    await part('Buttons', async () => {
      const { ctx, p, ik } = await board();
      const reg = await p.evaluate(() => { const a = window.__board21.catalog().find(w => w.id === 'stopwatch'); return a && { name: a.name, version: a.version, description: a.description, files: a.files, languages: a.languages, clash: a.clash, win: a.win, color: a.color, icon: a.icon }; });
      const others = await p.evaluate(() => window.__board21.catalog().filter(w => w.id !== 'stopwatch').map(w => String(w.color || '').toLowerCase()));
      const order = await p.evaluate(() => window.BOARD21_WIDGETS.map(w => w.id));
      ok(!!reg && reg.name === 'Stopwatch' && reg.version === '1.0.0' && reg.description === 'Count up with laps and a class record.' && reg.files.join() === 'widgets/stopwatch/index.html,widgets/stopwatch/words.js' &&
        reg.clash === 'later' && reg.win.width === 600 && reg.win.height === 380 && reg.win.minWidth === 280 && reg.win.minHeight === 200 && reg.win.dragFromContent !== false &&
        /^<svg viewBox="0 0 24 24">/.test(reg.icon) && !others.includes(reg.color.toLowerCase()) && contrast('rgb(255, 255, 255)', rgbOf(reg.color)) >= 4.5 && order.indexOf('stopwatch') === order.indexOf('timer') + 1,
        `the registry: Stopwatch after the Timer, 600 × 380, at least 280 × 200, clash 'later', a tile color of its own (${JSON.stringify(reg && { win: reg.win, color: reg.color })})`);
      const mf = /<script type="application\/json" id="board21-widget">([\s\S]*?)<\/script>/.exec(fs.readFileSync(path.join(ROOT, 'widgets/stopwatch/index.html'), 'utf8')), manifest = mf ? JSON.parse(mf[1]) : {};
      ok(!!reg && JSON.stringify(manifest.languages) === JSON.stringify(reg.languages) && JSON.stringify(reg.languages) === '["en","es","ru","uk"]',
        `the Stopwatch's manifest lists English, Spanish, Russian, and Ukrainian, as its registry entry does (${JSON.stringify(manifest.languages)}; ${JSON.stringify(reg && reg.languages)})`);
      await size(p, ik, 600, 380); await spy(p, ik);
      let L = await look(p, ik);
      ok(L.on === 'start' && L.main === 'Start' && L.time === '0:00.00' && L.title === '', `idle: Start and 0:00.00 (${JSON.stringify(L)})`);
      const start0 = await boxOf(p, ik, '#start');
      let t = await press(p, ik, 'start', 600), d = await settled(p, ik, d => d.startedAt != null);
      ok(d.startedAt >= t.down - 5 && d.startedAt <= t.down + 60 && t.up - t.down >= 550, `Start takes the time when the finger lands, not when it lifts (${d.startedAt - t.down} ms after it landed, lifted ${t.up - t.down} ms later)`);
      L = await look(p, ik);
      const stop0 = await boxOf(p, ik, '#stop');
      ok(L.on === 'lap,stop' && L.title === 'Running' && inside(start0, stop0), `running: Lap and Stop, Start's middle inside Stop, and the title says Running (${L.on}, ${L.title})`);
      const t0 = d.startedAt;
      await p.waitForTimeout(1200);
      t = await press(p, ik, 'lap', 500); d = await settled(p, ik, d => d.laps.length === 1);
      ok(Math.abs(d.laps[0] - (t.down - t0)) <= 60, `Lap takes the time when the finger lands (${d.laps[0] - (t.down - t0)} ms off)`);
      await p.waitForTimeout(400);
      await dbl(p, ik, 'lap'); d = await saved(p, ik);
      ok(d.laps.length === 3, `a double tap on Lap is two laps, for two runners who finish together (${d.laps.length} laps)`);
      await p.waitForTimeout(400);
      t = await press(p, ik, 'stop', 500); d = await settled(p, ik, d => d.startedAt == null);
      L = await look(p, ik);
      ok(Math.abs(d.banked - (t.down - t0)) <= 60 && L.on === 'reset,start' && L.main === 'Resume' && L.title === 'Stopped' && same(await boxOf(p, ik, '#start'), stop0),
        `Stop takes the time when the finger lands, and Resume takes Stop's place (${d.banked - (t.down - t0)} ms off; ${L.on}, ${L.main}, ${L.title})`);
      const banked = d.banked;
      await p.waitForTimeout(600);
      t = await press(p, ik, 'start'); d = await settled(p, ik, d => d.startedAt != null);
      ok(d.banked === banked && d.laps.length === 3 && Math.abs(d.startedAt - t.down) <= 60 && (await look(p, ik)).title === 'Running', `Resume carries on from the stopped time, with its laps (${d.banked} ms banked)`);
      // Every tap acts at once. No button waits after it appears or moves.
      const left = await boxOf(p, ik, '#lap'), right = await boxOf(p, ik, '#stop');
      await p.waitForTimeout(600);
      await quick(p, [right, left]); L = await look(p, ik); d = await saved(p, ik);
      ok(L.phase === 'idle' && L.on === 'undo,start' && L.time === '0:00.00' && d.banked === 0 && !!d.undo && /Undo reset/.test(await menuOf(p, ik)),
        `Reset 150 ms after Stop resets: Undo takes its place, and Undo reset is in the menu (${L.phase}, ${L.on})`);
      const before = d.undo ? { banked: d.undo.banked, laps: d.undo.laps.join() } : {};
      await quick(p, [left]); d = await settled(p, ik, d => d.banked > 0); L = await look(p, ik);
      ok(d.banked === before.banked && d.laps.join() === before.laps && L.phase === 'stopped' && L.main === 'Resume', `Undo right after Reset brings back the time and the laps (${d.banked}, ${d.laps.join()})`);
      await p.waitForTimeout(800);
      await press(p, ik, 'reset'); await p.waitForTimeout(800);
      await quick(p, [await boxOf(p, ik, '#start'), left]); d = await settled(p, ik, d => d.startedAt != null && d.laps.length === 1); L = await look(p, ik);
      ok(L.phase === 'running' && L.on === 'lap,stop' && d.laps.length === 1, `Lap 150 ms after Start is a lap (${L.phase}, ${d.laps.length} laps)`);

      // ---- 2. A reload, and a second tab, mid-run.
      await p.waitForTimeout(500); await press(p, ik, 'lap'); await p.waitForTimeout(400); await press(p, ik, 'lap');
      d = await settled(p, ik, d => d.laps.length === 3);
      await p.reload(); await boardUp(p); await connected(p, ik); await p.waitForTimeout(500);
      const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push(e.message));
      await p2.goto(BASE); await boardUp(p2); await connected(p2, ik); await p2.waitForTimeout(500);
      const [a, b] = [await look(p, ik), await look(p2, ik)];
      const secs = s => s.split(':').reduce((m, x) => m * 60 + +x, 0), want = (Date.now() - d.startedAt) / 1000;
      ok(a.phase === 'running' && b.phase === 'running' && Math.abs(secs(a.time) - want) <= 1.5 && Math.abs(secs(b.time) - want) <= 1.5 && a.note === b.note && /^Lap 3 /.test(a.note),
        `after a reload and in a second tab, the same run: the same time and laps (${a.time} / ${b.time}, ${a.note} / ${b.note})`);
      await press(p2, ik, 'stop');
      ok(await eventually(async () => (await look(p, ik)).time === (await look(p2, ik)).time && (await look(p, ik)).phase === 'stopped'), `Stop in one tab stops both at the same time (${(await look(p, ik)).time})`);
      await ctx.close();
    });

    // ---- 3. Lap list: its rows, Fastest lap on every tie, the end row after Stop, Remove last lap, and a list that
    // scrolls by touch instead of moving the window.
    await part('Lap list', async () => {
      const { ctx, p, ik } = await board({ hasTouch: true });
      await size(p, ik, 600, 380);
      await set(p, ik, { banked: 92500, laps: [20000, 40000, 65000, 85000] }, C({ list: true }));
      let L = await look(p, ik);
      ok(L.mode === 'list' && L.rows.join(' | ') === 'Lap 1, 0:20.00, total 0:20.00, fastest lap | Lap 2, 0:20.00, total 0:40.00, fastest lap | Lap 3, 0:25.00, total 1:05.00 | Lap 4, 0:20.00, total 1:25.00, fastest lap | Stop, 0:07.50, total 1:32.50',
        `stopped: a row for each lap, Fastest lap on every tie, and the end of the run (${L.rows.join(' | ')})`);
      const end = await F(p, ik, () => { const r = document.querySelector('#lrows .lrow.end'); return r && { n: r.querySelector('.n').textContent, mark: !!r.querySelector('.n .sq'), tag: r.querySelector('.tag').textContent }; });
      const tags = await F(p, ik, () => [...document.querySelectorAll('#lrows .lrow .tag')].map(t => t.textContent).filter(Boolean));
      ok(!!end && end.n === '' && end.mark && end.tag === '' && tags.length === 3 && tags.every(t => t === 'Fastest lap'), `the end row has a stop mark, no number, and is never Fastest lap (${JSON.stringify(end)}, ${tags.join(', ')})`);
      ok(await choose(p, ik, 'unlap'), 'Remove last lap is in the menu');
      L = await look(p, ik);
      ok(L.rows.join(' | ') === 'Lap 1, 0:20.00, total 0:20.00, fastest lap | Lap 2, 0:20.00, total 0:40.00, fastest lap | Lap 3, 0:25.00, total 1:05.00 | Stop, 0:27.50, total 1:32.50' && (await saved(p, ik)).laps.length === 3,
        `Remove last lap removes the newest lap, and the end of the run stays the end (${L.rows.join(' | ')})`);
      // Running, with 12 laps: more rows than show.
      const laps = Array.from({ length: 12 }, (_, i) => (i + 1) * 9000);
      await set(p, ik, { banked: 0, ago: 115000, laps });
      const list = () => F(p, ik, () => { const l = document.getElementById('lrows'); return { top: Math.round(l.scrollTop), max: l.scrollHeight - l.clientHeight }; });
      const rect = () => p.evaluate(ik => JSON.stringify(window.__board21.state.insts.get(ik).rect), ik);
      let s = await list();
      ok(s.max > 0 && s.top === s.max, `running: the list follows the newest row (${JSON.stringify(s)})`);
      const cdp = await ctx.newCDPSession(p), lb = await boxOf(p, ik, '#lrows'), r0 = await rect();
      const finger = async (dy) => {
        const x = lb.cx, y = dy > 0 ? lb.y + 20 : lb.y + lb.h - 20;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy * i / 12, id: 1 }] }); await p.waitForTimeout(16); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(700);
      };
      await finger(110);
      s = await list();
      ok(s.top < s.max - 40 && await rect() === r0, `a finger drawn down the list scrolls it back, and the window stays put (${JSON.stringify(s)})`);
      await press(p, ik, 'lap');
      const s2 = await list();
      ok((await saved(p, ik)).laps.length === 13 && s2.top === s.top, `scrolled away, a new lap leaves the list where the teacher put it (${s.top} → ${s2.top})`);
      await finger(-400);
      await press(p, ik, 'lap');
      s = await list();
      ok((await saved(p, ik)).laps.length === 14 && s.top === s.max && await rect() === r0, `scrolled back to the end, it follows again (${JSON.stringify(s)})`);
      // A run holds 999 laps. At the last one, Lap leaves the face, Stop keeps its place, and no lap 1000 counts up.
      await set(p, ik, { banked: 0, ago: 2000000, laps: Array.from({ length: 998 }, (_, i) => (i + 1) * 1000) });
      await p.waitForTimeout(500);
      const stop9 = await boxOf(p, ik, '#stop');
      await press(p, ik, 'lap'); await p.waitForTimeout(300);
      L = await look(p, ik);
      const ghost = await F(p, ik, () => !!document.querySelector('#lrows .lrow.ghost'));
      ok((await saved(p, ik)).laps.length === 999 && L.on === 'stop' && same(await boxOf(p, ik, '#stop'), stop9) && !ghost,
        `at 999 laps, the most a run holds, Lap leaves the face, Stop stays put, and no lap 1000 counts up (${L.on}${ghost ? ', a lap 1000 row' : ''})`);
      await ctx.close();

      // Filling the board on a 1366 × 768 Chromebook, at its default size: the list beside the time stays one column, the
      // time takes the room and spans more than half the window, and the end of the run shows, with Fastest lap.
      const { ctx: ctx2, p: q, ik: ik2 } = await board({}, true);
      await q.evaluate(ik => window.__board21.setMaximized(ik, true), ik2); await q.waitForTimeout(600);
      await set(q, ik2, { banked: 200000, laps: Array.from({ length: 30 }, (_, i) => 60000 + i * 4500) }, C({ list: true }));
      const fit = await F(q, ik2, () => {
        const box = document.getElementById('lrows').getBoundingClientRect(), rows = [...document.querySelectorAll('#lrows .lrow[aria-label]')];
        const seen = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= box.top - 1 && b.bottom <= box.bottom + 1; });
        const digs = [...document.querySelectorAll('.slot.dig:not(.off)')].map(s => s.getBoundingClientRect());
        return { mode: document.getElementById('face').dataset.mode, cols: new Set(rows.map(r => Math.round(r.getBoundingClientRect().left))).size, seen: seen.length,
          end: seen.includes(rows[rows.length - 1]), fastest: seen.some(r => r.querySelector('.tag').textContent === 'Fastest lap'),
          time: +((Math.max(...digs.map(r => r.right)) - Math.min(...digs.map(r => r.left))) / innerWidth).toFixed(2) };
      });
      ok(fit.mode === 'list' && fit.cols === 1 && fit.seen >= 3 && fit.end && fit.fastest && fit.time > 0.5,
        `filling the board, the Lap list beside the time is one column, the time spans more than half the window, and the end of the run shows with Fastest lap (${JSON.stringify(fit)})`);
      await ctx2.close();
    });

    // ---- 4. A setting changed mid-run leaves Lap and Stop where they were, and a tap at Lap's spot never stops the run.
    await part('Settings mid-run', async () => {
      const { ctx, p, ik } = await board();
      for (const [w, h] of [[600, 380], [280, 200]]) {
        await size(p, ik, w, h);
        for (const id of ['list', 'hide', 'laps', 'record']) {
          await set(p, ik, { banked: 0, ago: 20000, laps: [5000] }, C());
          await p.waitForTimeout(500);
          const lap0 = await boxOf(p, ik, '#lap'), stop0 = await boxOf(p, ik, '#stop'), size0 = await inner(p, ik);
          ok((await look(p, ik)).on === 'lap,stop', `(${w} × ${h}: Lap and Stop show)`);
          const n0 = (await saved(p, ik)).laps.length;
          const moves = [];
          for (const turn of ['on', 'off']) {
            await choose(p, ik, id);
            const grew = (await inner(p, ik)).join() !== size0.join();
            if (!grew && !same(await boxOf(p, ik, '#stop'), stop0)) moves.push(`Stop moved with ${id} ${turn}`);
            const L = await look(p, ik);
            if (!grew && L.on.includes('lap') && !same(await boxOf(p, ik, '#lap'), lap0)) moves.push(`Lap moved with ${id} ${turn}`);
            // Where the window keeps its size, a tap at Lap's spot, right after the setting changes, never stops the run.
            if (!grew) {
              await tapAt(p, lap0);
              if ((await look(p, ik)).phase !== 'running') moves.push(`a tap at Lap's spot with ${id} ${turn} stopped the run`);
            }
            await p.waitForTimeout(800);
          }
          const d = await saved(p, ik);
          ok(!moves.length && d.startedAt != null, `${w} × ${h}, ${id} on and off mid-run: Lap and Stop stay put, and a tap at Lap's spot never stops the run (${moves.join('; ') || (d.laps.length - n0) + ' laps tapped'})`);
          await set(p, ik, null, C());
        }
      }
      await ctx.close();
      // Tall windows: Lap list goes under the buttons, on the row’s own edges, Lap and Stop stay put, and the time spans more
      // than half the window.
      const T = await board({ viewport: { width: 1000, height: 1000 } });
      for (const [w, h] of [[520, 860], [600, 684], [580, 720]]) {
        await size(T.p, T.ik, w, h);
        await set(T.p, T.ik, { banked: 0, ago: 70000, laps: [20000, 35000, 52000] }, C());
        const row = await boxOf(T.p, T.ik, '#controls'), lapT = await boxOf(T.p, T.ik, '#lap'), stopT = await boxOf(T.p, T.ik, '#stop');
        await choose(T.p, T.ik, 'list');
        const list = await boxOf(T.p, T.ik, '#llist'), win = await boxOf(T.p, T.ik, 'html');
        const under = await F(T.p, T.ik, () => {
          const digs = [...document.querySelectorAll('.slot.dig:not(.off)')].map(s => s.getBoundingClientRect());
          return { mode: document.getElementById('face').dataset.mode, rows: +getComputedStyle(document.getElementById('llist')).getPropertyValue('--R'),
            time: +((Math.max(...digs.map(r => r.right)) - Math.min(...digs.map(r => r.left))) / innerWidth).toFixed(2) };
        });
        ok(under.mode === 'liststack' && same(await boxOf(T.p, T.ik, '#lap'), lapT) && same(await boxOf(T.p, T.ik, '#stop'), stopT) && list.y >= row.y + row.h &&
          Math.abs(list.x - row.x) <= 1 && Math.abs(list.w - row.w) <= 1 && list.y + list.h <= win.y + win.h && under.rows >= 3 && under.time > 0.5,
          `${w} × ${h}: Lap list goes under Lap and Stop, which stay put, on their edges, with room for ${under.rows} rows, and the time spans more than half the window (${JSON.stringify({ mode: under.mode, time: under.time, row, list, win })})`);
        await set(T.p, T.ik, null, C());
      }
      await T.ctx.close();
    });

    // ---- 5. Lap list grows a small window, of any shape, until the list shows, and the teacher's size comes back when
    // it's turned off. On a Chromebook, every word in the grown window is at least 14 px on the screen. A long class race
    // never grows it again mid-run.
    await part('Lap list grows the window', async () => {
      for (const chromebook of [false, true]) {
        const { ctx, p, ik } = await board({}, chromebook);
        for (const [w, h] of chromebook ? [[600, 380], [280, 600]] : [[280, 200], [280, 420]]) {
          await size(p, ik, w, h);
          const rect0 = await p.evaluate(ik => JSON.stringify(window.__board21.state.insts.get(ik).rect), ik);
          await set(p, ik, { banked: 0, ago: 70000, laps: [20000, 35000, 52000] }, C());
          await choose(p, ik, 'list'); await p.waitForTimeout(500);
          const grown = await inner(p, ik);
          const L = await look(p, ik);
          ok((L.mode === 'list' || L.mode === 'liststack') && L.rows.length === 3 && (grown[0] > w || grown[1] > h) && await p.evaluate(ik => JSON.stringify(window.__board21.state.insts.get(ik).rect), ik) === rect0,
            `${chromebook ? 'Chromebook' : 'zoom 1'}, ${w} × ${h}: Lap list grows the window until the list shows, and its saved size stays (${grown.join(' × ')}, ${L.mode})`);
          if (chromebook && w === 600) {
            const px = await F(p, ik, () => {
              const z = Board21.context.window.zoom, fs = sel => { const e = document.querySelector(sel); return e ? parseFloat(getComputedStyle(e).fontSize) * z : 0; };
              return { z, rows: fs('#llist'), head: fs('.lhead'), tag: fs('#lrows .lrow.fast .tag'), word: (document.querySelector('#lrows .lrow.fast .tag') || {}).textContent,
                buttons: fs('#controls'), digits: document.querySelector('.slot.dig:not(.off):not(.frac)').getBoundingClientRect().height * z };
            });
            ok(px.rows >= 13.95 && px.head >= 13.95 && px.tag >= 13.95 && px.word === 'Fastest lap' && px.buttons >= 13.95 && px.digits >= 34,
              `there, every word is at least 14 px on the screen, with “Fastest lap”, and the digits 34 px (${JSON.stringify(px)})`);
          }
          if (h < 300 || w === 600) {
            // Lap after lap, 400 ms apart, past lap 99: every tap counts, and the window stays the size it grew to.
            await set(p, ik, { banked: 0, ago: 2000000, laps: Array.from({ length: 97 }, (_, i) => (i + 1) * 1000) });
            await p.waitForTimeout(500);
            for (let i = 0; i < 3; i++) { const b = await boxOf(p, ik, '#lap'); await p.mouse.click(b.cx, b.cy); await p.waitForTimeout(400); }
            const after = await inner(p, ik), M = await look(p, ik);
            ok((await saved(p, ik)).laps.length === 100 && after.join() === grown.join() && M.rows.length === 100,
              `three taps on Lap from lap 97 are three laps, and the window stays ${grown.join(' × ')} (${(await saved(p, ik)).laps.length} laps, ${after.join(' × ')})`);
          }
          await choose(p, ik, 'list'); await p.waitForTimeout(500);
          ok((await inner(p, ik)).join() === [w, h].join(), `Lap list off: the teacher's ${w} × ${h} comes back (${(await inner(p, ik)).join(' × ')})`);
          await set(p, ik, { banked: 0, laps: [] });
        }
        await ctx.close();
      }
    });

    // ---- 6. Beat the record.
    await part('Beat the record', async () => {
      const { ctx, p, ik } = await board();
      await size(p, ik, 600, 380); await spy(p, ik);
      await choose(p, ik, 'record');
      let L = await look(p, ik);
      ok(L.mode === 'record' && L.rec === 'Next run sets the record', `on, with no record: “${L.rec}”`);
      await press(p, ik, 'start'); L = await look(p, ik);
      ok(L.rec === 'This run sets the record', `a run with no record to race: “${L.rec}”`);
      // A record of 0:08.35. A slip, a double tap on Start, is a run under 1 second. Stop takes Start's place, so the
      // second tap stops the run.
      await set(p, ik, { banked: 0, laps: [], records: { short: 8350, long: null }, earlier: { short: [], long: [] } });
      const at = await boxOf(p, ik, '#start');
      await quick(p, [at, at]); await p.waitForTimeout(300); L = await look(p, ik);
      let d = await saved(p, ik);
      ok(d.startedAt === null && d.banked > 0 && d.banked < 1000 && d.records.short === 8350 && L.title === 'Stopped' && L.main === 'Start' && L.rec === 'Record 0:08.35',
        `a double tap on Start, a run under 1 second, never beats a record of 0:08.35, and the next tap starts a new run (${d.banked} ms; ${L.title}, ${L.main}, “${L.rec}”)`);
      // A run that started ago ms before, stopped with a tap (once Stop has been there long enough to take one).
      const stopAt = async (ago, race = 'short') => { await set(p, ik, { banked: 0, ago, laps: [], records: d.records, earlier: d.earlier, race }); await p.waitForTimeout(300); await press(p, ik, 'stop'); d = await saved(p, ik); return look(p, ik); };
      L = await stopAt(2000);
      ok(d.records.short === d.banked && d.banked >= 1000 && d.banked < 5000 && L.title === 'New record' && /^New record \d\.\d\d seconds faster$/.test(L.rec) && d.earlier.short.join() === '8350',
        `a run of 1 to 5 seconds that beats a record of 0:08.35 is the new record (${d.banked} ms; ${L.title}, “${L.rec}”)`);
      await set(p, ik, { banked: 0, laps: [] }); d = await saved(p, ik);
      L = await stopAt(48550);
      ok(d.records.short === d.banked && d.banked >= 48550 && L.title === 'New record' && L.rec === 'First record', `the first run of 1 second or more sets it: “${L.rec}”, and the title says ${L.title}`);
      await set(p, ik, { banked: 0, laps: [], records: { short: 48550, long: null }, earlier: { short: [], long: [] } });
      d = await saved(p, ik);
      L = await stopAt(42100);
      ok(d.records.short === d.banked && L.title === 'New record' && /^New record \d\.\d\d seconds faster$/.test(L.rec) && d.earlier.short.join() === '48550', `a faster run is a new record: “${L.rec}”`);
      const rec = d.records.short;
      await choose(p, ik, 'resume'); d = await saved(p, ik);
      ok(d.startedAt != null && d.records.short === 48550, `Resume carries on, and the record it set goes back (${d.records.short})`);
      await press(p, ik, 'stop'); d = await saved(p, ik);
      await set(p, ik, { banked: 0, laps: [], records: { short: 42100, long: null }, earlier: { short: [48550], long: [] } });
      d = await saved(p, ik);
      L = await stopAt(45200);
      ok(d.records.short === 42100 && L.title === 'Stopped' && /^Record 0:42\.10 \d\.\d\d seconds slower$/.test(L.rec), `a slower run is a miss, and says how close it came: “${L.rec}”`);
      // A run started with it off never sets a record, even after Resume.
      await set(p, ik, null, C());
      await set(p, ik, { banked: 0, ago: 30000, laps: [], records: d.records, earlier: d.earlier, race: null });
      await choose(p, ik, 'record'); L = await look(p, ik);
      ok(L.rec === 'Next run races 0:42.10', `turned on mid-run: “${L.rec}”`);
      await press(p, ik, 'stop'); await p.waitForTimeout(600); await press(p, ik, 'start'); await p.waitForTimeout(600); await press(p, ik, 'stop');
      d = await saved(p, ik); L = await look(p, ik);
      ok(d.records.short === 42100 && d.banked < 42100 && L.title === 'Stopped', `a run started with it off is faster but never a record, even after Resume (${d.banked} ms, record ${d.records.short})`);
      // A run races the best time chosen at Start: switching to Longest and back before Stop still counts.
      await set(p, ik, { banked: 0, ago: 35000, laps: [], records: d.records, earlier: d.earlier, race: 'short' });
      await choose(p, ik, 'goal:long'); await choose(p, ik, 'goal:short');
      await press(p, ik, 'stop'); d = await saved(p, ik);
      ok(d.records.short === d.banked && d.banked < 42100 && d.earlier.short[0] === 42100, `switching the best time and back before Stop still counts (${d.records.short})`);
      // Bring back, and the two ways a real record used to be lost: a stray record then Clear record, and two stray
      // records in a row. Picking Bring back again and again reaches every record there ever was.
      const round = async () => {
        const seen = [];
        for (let i = 0; i < 6; i++) {
          const items = (await menuOf(p, ik)).split(' | ').filter(x => /^Bring back /.test(x));
          if (items.length !== 1 || !await choose(p, ik, 'restore')) return { seen, rows: items.length };
          seen.push((await saved(p, ik)).records.short);
        }
        return { seen, rows: 1 };
      };
      const real = 42100;
      const base = { banked: 0, laps: [], records: { short: real, long: null }, earlier: { short: [48550], long: [] } };
      await set(p, ik, base); d = await saved(p, ik);
      L = await stopAt(6200);
      ok(d.records.short === d.banked && L.title === 'New record', `(a stray run sets a record: ${d.records.short})`);
      await choose(p, ik, 'clear'); d = await saved(p, ik);
      ok(d.records.short === null && (await look(p, ik)).rec === 'Next run sets the record', 'Clear record clears it');
      // (Each record once, then round again.)
      const carousel = r => r.rows === 1 && r.seen.length === 6 && new Set(r.seen.slice(0, 3)).size === 3 && r.seen.slice(3).join() === r.seen.slice(0, 3).join();
      let r = await round();
      ok(carousel(r) && r.seen.includes(real) && r.seen.includes(48550), `a stray record, then Clear record: one Bring back row brings back the real record, then each in turn (${r.seen.join(', ')})`);
      await set(p, ik, base); d = await saved(p, ik);
      await stopAt(6200); await stopAt(5600);
      ok(d.records.short === d.banked && d.banked < 7000, `(two stray records in a row: ${d.records.short})`);
      r = await round();
      ok(r.rows === 1 && new Set(r.seen.slice(0, 4)).size === 4 && r.seen[4] === r.seen[0] && r.seen.includes(real) && r.seen.includes(48550),
        `two stray records: one Bring back row brings back the real record, then each in turn, and loses none (${r.seen.join(', ')})`);
      // A real run that missed a stray record, and beats the record Bring back brings back, is the new record.
      await set(p, ik, { banked: 0, laps: [], records: { short: 48550, long: null }, earlier: { short: [], long: [] } }); d = await saved(p, ik);
      await stopAt(6200); L = await stopAt(45000);
      ok(d.records.short < 7000 && /^Record 0:06\.\d\d /.test(L.rec), `(a real run misses the stray record: “${L.rec}”)`);
      const run = d.banked;
      await choose(p, ik, 'restore'); d = await saved(p, ik);
      ok(d.records.short === run && d.earlier.short[0] === 48550 && (await look(p, ik)).title === 'New record', `Bring back 0:48.55: the run beat it, so the run is the record (${d.records.short}, ${d.earlier.short.join()})`);
      await set(p, ik, { banked: 0, laps: [], records: { short: real, long: null }, earlier: { short: [48550], long: [] } });
      ok(await choose(p, ik, 'restore') && (await saved(p, ik)).records.short === 48550 && /Bring back 0:42\.10/.test(await menuOf(p, ik)) && await choose(p, ik, 'restore') && (await saved(p, ik)).records.short === real,
        'with two records, Bring back is a swap: picking it again swaps them back');
      ok((await confOf(p, ik)).record === true && !('records' in (await confOf(p, ik))), 'records are content, never config');
      // The record's mark on the track, as the screen shows it from the digits' ink down to the buttons. Each pixel is the
      // mark's color (m), the background's (b), or another. Its rows three times as wide as the post are the flag: how
      // tall the post runs down the mark's left edge, and the flag's four cells, read at their middles.
      // In the flag's rows, the pixels in neither color. Then, in the mark's own box, the share in the success color and
      // the pixels in the text's.
      const markOf = async (p, ik) => {
        const g = await p.evaluate(ik => {
          const f = window.__board21.state.wins.get(ik).iframe, fr = f.getBoundingClientRect(), cw = f.contentWindow, doc = f.contentDocument, k = fr.width / cw.innerWidth;
          const track = doc.getElementById('track'), dot = track.appendChild(doc.createElement('i')), c = doc.createElement('canvas').getContext('2d');
          const color = v => { dot.style.color = v; return cw.getComputedStyle(dot).color.match(/[\d.]+/g).slice(0, 3).map(Number); };
          const C = { mark: color('var(--mark)'), bg: color('var(--b21-bg)'), text: color('var(--b21-text)'), good: color('var(--b21-success)') };
          dot.remove();
          // The digits' ink reaches a little under their line, at the bottom of a round 0.
          const ink = Math.max(...[...doc.querySelectorAll('.slot.dig:not(.off) > i')].map(i => {
            const cs = cw.getComputedStyle(i); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            return i.parentNode.getBoundingClientRect().bottom + c.measureText(i.textContent).actualBoundingBoxDescent;
          }));
          const pole = track.querySelector('.pole'), rs = [pole, ...pole.querySelectorAll('svg')].map(e => e.getBoundingClientRect()).filter(r => r.width);
          const L = Math.min(...rs.map(r => r.left)), T = Math.min(...rs.map(r => r.top)), R = Math.max(...rs.map(r => r.right)), B = Math.max(...rs.map(r => r.bottom));
          const tr = track.getBoundingClientRect(), pr = pole.getBoundingClientRect(), ms = [...doc.querySelectorAll('.slot:not(.off) > i')].map(i => i.textContent).join('').split(/[:.]/).map(Number);
          return { C, trackH: tr.height * k, left: fr.left + tr.left * k, run: fr.left + track.querySelector('.fill').getBoundingClientRect().right * k, post: fr.left + (pr.left + pr.width / 2) * k,
            t: (ms[0] * 60 + ms[1]) * 1000 + ms[2] * 10, rail: fr.top + track.querySelector('.rail').getBoundingClientRect().top * k,
            box: { x: fr.left + L * k, y: fr.top + T * k, w: (R - L) * k, h: (B - T) * k }, ink: fr.top + ink * k, under: fr.top + doc.getElementById('controls').getBoundingClientRect().top * k };
        }, ik);
        const shot = async (x, y, w, h) => p.evaluate(async b64 => {
          const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
          const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
          return { w: cv.width, h: cv.height, d: Array.from(x.getImageData(0, 0, cv.width, cv.height).data) };
        }, (await p.screenshot({ clip: { x, y, width: Math.max(1, w), height: Math.max(1, h) } })).toString('base64'));
        const near = (P, i, rgb) => rgb.every((v, j) => Math.abs(P.d[i * 4 + j] - v) <= 24);
        const X = Math.floor(g.box.x - g.trackH), Y = Math.ceil(g.ink), P = await shot(X, Y, Math.ceil(g.box.w + 2 * g.trackH), Math.floor(g.under) - Y);
        const at = (x, y) => near(P, y * P.w + x, g.C.mark) ? 'm' : near(P, y * P.w + x, g.C.bg) ? 'b' : '';
        const rows = [];
        for (let y = 0; y < P.h; y++) { let a = -1, z = -1; for (let x = 0; x < P.w; x++) if (at(x, y) === 'm') { if (a < 0) a = x; z = x; } if (a >= 0) rows.push({ y, a, z, w: z - a + 1 }); }
        // The post's width: the middle one of the mark's lowest quarter of rows.
        const low = rows.slice(-Math.max(1, Math.floor(rows.length / 4))).map(r => r.w).sort((a, b) => a - b), thin = low[Math.floor(low.length / 2)];
        const wide = rows.filter(r => r.w >= 3 * thin), x0 = Math.min(...rows.map(r => r.a));
        let post = 0;
        for (const r of rows) if (r.a === x0 && at(x0, r.y) === 'm') post++;
        const fl = wide.length ? { t: wide[0].y, b: wide[wide.length - 1].y, l: Math.min(...wide.map(r => r.a)), r: Math.max(...wide.map(r => r.z)) } : null;
        const cell = (fx, fy) => at(Math.round(fl.l + (fl.r - fl.l) * fx), Math.round(fl.t + (fl.b - fl.t) * fy));
        let soft = 0;
        for (const r of wide) for (let x = fl.l; x <= fl.r; x++) if (!at(x, r.y)) soft++;
        const B = await shot(Math.round(g.box.x), Math.round(g.box.y), Math.round(g.box.w), Math.round(g.box.h));
        let good = 0, text = 0;
        for (let i = 0; i < B.w * B.h; i++) { good += near(B, i, g.C.good); text += near(B, i, g.C.text); }
        return { track: Math.round(g.trackH), post, thin, flag: fl && [fl.r - fl.l + 1, fl.b - fl.t + 1], cells: fl ? [cell(0.3, 0.3), cell(0.7, 0.3), cell(0.3, 0.7), cell(0.7, 0.7)].join('') : '', soft,
          above: !!fl && Y + fl.b + 1 <= g.rail + 0.5, gap: rows.length ? +(Y + rows[0].y - g.ink).toFixed(1) : null,
          place: +((g.run - g.left) - (g.post - g.left) * g.t / 8350).toFixed(1), good: +(good / (B.w * B.h)).toFixed(2), text };
      };
      // While racing a record of 0:08.35, the mark is a checkered flag on a post at the record: the run has come its share
      // of the way to the post. The post is narrow and at least as tall as the track. The flag, wider, stands above the
      // track, its cells the mark's color and the background's in turn, crisp on a board at 100%. All of it 6 px or more
      // under the digits on the screen. A new record turns it green, and the line shows the star. At the smallest window,
      // Tyler's, and filling the 16:9 board on a 1366 × 768 Chromebook (zoom 0.57).
      const race = (p, ik) => set(p, ik, { banked: 0, ago: 5000, laps: [], records: { short: 8350, long: null }, earlier: { short: [], long: [] }, race: 'short' }, C({ record: true }));
      const full = await board({}, true);
      await full.p.evaluate(ik => window.__board21.setMaximized(ik, true), full.ik); await full.p.waitForTimeout(600);
      const where = async wh => { if (wh) await size(p, ik, wh[0], wh[1]); return wh ? { p, ik, name: `${wh[0]} × ${wh[1]}` } : { p: full.p, ik: full.ik, name: 'filling the board' }; };
      for (const wh of [[280, 200], [728, 396], null]) {
        const P = await where(wh);
        await race(P.p, P.ik);
        const m = await markOf(P.p, P.ik);
        ok(m.post >= m.track && !!m.flag && m.flag[0] >= 3 * m.thin && m.cells === 'mbbm' && (!wh || m.soft === 0) && m.above && m.gap >= 6 && Math.abs(m.place) <= 4,
          `${P.name}, racing a record: the track's mark is a checkered flag on a narrow post at the record, the post at least as tall as the track, the flag above the track${wh ? ' and crisp' : ''}, and 6 px or more under the digits (${JSON.stringify(m)})`);
        await press(P.p, P.ik, 'stop'); await P.p.waitForTimeout(1200);
        const b = await markOf(P.p, P.ik), title = (await look(P.p, P.ik)).title, star = await F(P.p, P.ik, () => !!document.querySelector('#rec svg.star'));
        ok(title === 'New record' && star && b.good >= 0.25 && !b.text, `${P.name}, a new record: the flag and post take the success color, and the line shows the star (${title}, ${star}, ${JSON.stringify(b)})`);
      }
      // Room all around. Beat the record's face sits balanced: the room over its line and under the buttons within half again
      // of each other. With the Lap line, under the buttons is no more than half again the room over the time. The track's
      // rail sits a quarter of the time's height or more under its ink. At the smallest window, Tyler's, and filling the
      // board.
      const roomOf = (p, ik) => F(p, ik, () => {
        const c = document.createElement('canvas').getContext('2d'), digs = [...document.querySelectorAll('.slot.dig:not(.off)')], rec = document.getElementById('rec');
        const ink = Math.max(...digs.map(s => { const i = s.firstElementChild, cs = getComputedStyle(i); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return s.getBoundingClientRect().bottom + c.measureText(i.textContent).actualBoundingBoxDescent; }));
        const tops = digs.map(s => s.getBoundingClientRect().top).concat(rec.classList.contains('none') ? [] : [rec.getBoundingClientRect().top]), rail = document.querySelector('#track:not(.none) .rail');
        return { above: Math.round(Math.min(...tops)), below: Math.round(innerHeight - Math.max(...[...document.querySelectorAll('.btn.on')].map(b => b.getBoundingClientRect().bottom))),
          cap: Math.round(digs[0].getBoundingClientRect().height), track: rail ? Math.round(rail.getBoundingClientRect().top - ink) : null };
      });
      for (const wh of [[280, 200], [728, 396], null]) {
        const P = await where(wh);
        await race(P.p, P.ik);
        const r = await roomOf(P.p, P.ik);
        await set(P.p, P.ik, { banked: 0, ago: 75000, laps: [20110, 41500], race: null }, C());
        const n = await roomOf(P.p, P.ik);
        ok(Math.max(r.above, r.below) <= 1.5 * Math.min(r.above, r.below) && n.below <= 1.5 * n.above && r.track >= 0.25 * r.cap,
          `${P.name}: Beat the record's face sits balanced, the Lap line's face has no more than half again the room under the buttons as over the time, and the track sits a quarter of the time's height under it (${JSON.stringify({ record: r, laps: n })})`);
      }
      await full.ctx.close();
      await ctx.close();
    });

    // ---- 7. Hide time covers the digits while running and shows them after Stop. Reduced motion runs no animations.
    await part('Hide time', async () => {
      const { ctx, p, ik } = await board();
      await size(p, ik, 600, 380);
      await choose(p, ik, 'hide');
      const tiles = () => F(p, ik, () => {
        const digs = [...document.querySelectorAll('.slot.dig:not(.off)')];
        return { n: digs.length, covered: digs.every(s => getComputedStyle(s, '::after').content !== 'none' && +getComputedStyle(s, '::after').opacity > 0.3 && +getComputedStyle(s.firstChild).opacity === 0),
          hop: document.getAnimations().filter(a => a.animationName === 'hop').length, all: document.getAnimations().length };
      });
      await press(p, ik, 'start'); await p.waitForTimeout(1200);
      let t = await tiles(), L = await look(p, ik);
      ok(L.veiled && t.covered && t.n >= 3 && t.hop === t.n && L.time === 'Time hidden' && L.note === 'Time hidden', `running: a tile covers each digit, and each hops (${JSON.stringify(t)}, ${L.time})`);
      await press(p, ik, 'stop'); await p.waitForTimeout(1500);
      L = await look(p, ik); const d = await saved(p, ik);
      const glyphs = await F(p, ik, () => [...document.querySelectorAll('.slot.dig:not(.off) > i')].every(i => +getComputedStyle(i).opacity === 1));
      ok(!L.veiled && glyphs && /^0:0\d\.\d\d$/.test(L.time) && Math.abs(parseFloat(L.time.slice(2)) * 1000 - d.banked) < 10, `Stop shows the time (${L.time})`);
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await press(p, ik, 'reset'); await p.waitForTimeout(800); await press(p, ik, 'start'); await p.waitForTimeout(1000);
      t = await tiles();
      ok(t.covered && t.all === 0, `with reduced motion the tiles hold still, and nothing animates (${JSON.stringify(t)})`);
      await press(p, ik, 'stop'); await p.waitForTimeout(300);
      ok((await F(p, ik, () => document.getAnimations().length)) === 0 && !(await look(p, ik)).veiled, 'and Stop shows the time without moving');
      await ctx.close();
    });

    // ---- 8. The menu: its rows and order in each mode, and which are greyed out. A greyed row keeps its check.
    await part('Menu', async () => {
      const { ctx, p, ik } = await board();
      // (A heading's id stays in the widget: the SDK sends a heading's label only.)
      const ids = () => p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.filter(i => !i.heading).map(i => i.id).join(' '), ik);
      const cases = [
        [{ banked: 0, laps: [] }, C(), '✓ Hundredths | ✓ Laps | Lap list | Hide time | Beat the record', 'hundredths laps list hide record'],
        [{ banked: 0, ago: 9000, laps: [4000] }, C(), 'Remove last lap | — | ✓ Hundredths | ✓ Laps | Lap list | Hide time | Beat the record', 'unlap line:1 hundredths laps list hide record'],
        [{ banked: 0, laps: [], undo: { banked: 9000, laps: [4000], at: Date.now() } }, C({ list: true }), 'Undo reset | — | ✓ Hundredths | ✓ Laps | ✓ Lap list | Hide time | Beat the record', 'undo line:1 hundredths laps list hide record'],
        [{ banked: 9000, laps: [4000] }, C({ laps: false, list: true }), '✓ Hundredths | Laps | ✓ Lap list (greyed) | Hide time | Beat the record', 'hundredths laps list hide record'],
        [{ banked: 9000, laps: [4000] }, C({ hide: true, list: true }), '✓ Hundredths | ✓ Laps (greyed) | ✓ Lap list (greyed) | ✓ Hide time | Beat the record', 'hundredths laps list hide record'],
        [{ banked: 0, laps: [] }, C({ record: true, hide: true }), '✓ Hundredths | ✓ Laps (greyed) | Lap list (greyed) | ✓ Hide time (greyed) | ✓ Beat the record | — | [Best time] | ✓ Shortest | Longest',
          'hundredths laps list hide record line:2 goal:short goal:long'],
        [{ banked: 6000, laps: [], records: { short: 6000, long: null }, earlier: { short: [48550], long: [] }, race: 'short' }, C({ record: true }),
          'Resume | Bring back 0:48.55 | Clear record | — | ✓ Hundredths | ✓ Laps (greyed) | Lap list (greyed) | Hide time (greyed) | ✓ Beat the record | — | [Best time] | ✓ Shortest | Longest',
          'resume restore clear line:1 hundredths laps list hide record line:2 goal:short goal:long'],
        [{ banked: 0, laps: [], records: { short: 48550, long: null } }, C({ record: true, goal: 'long' }),
          '✓ Hundredths | ✓ Laps (greyed) | Lap list (greyed) | Hide time (greyed) | ✓ Beat the record | — | [Best time] | Shortest | ✓ Longest', 'hundredths laps list hide record line:2 goal:short goal:long']
      ];
      const bad = [];
      for (const [d, c, want, wantIds] of cases) {
        await set(p, ik, d, c); await p.waitForTimeout(200);
        const m = await menuOf(p, ik), i = await ids();
        if (m !== want || i !== wantIds) bad.push(`${m} [${i}]`);
      }
      ok(!bad.length, `the menu's rows, ids, and order in each mode, with the greyed rows, each keeping its check${bad.length ? ': ' + bad.join(' // ') : ''}`);
      await ctx.close();
    });

    // ---- 9. Every button shows its icon at the smallest window, on a Chromebook (zoom 0.57).
    await part('Icons', async () => {
      const { ctx, p, ik } = await board({}, true);
      await size(p, ik, 280, 200);
      const icons = () => F(p, ik, () => {
        const z = Board21.context.window.zoom, out = [];
        for (const b of document.querySelectorAll('.btn.on')) {
          const r = b.getBoundingClientRect(), i = b.querySelector('.ico').getBoundingClientRect(), w = b.querySelector('.bl').getBoundingClientRect();
          const inB = x => x.left >= r.left - 0.5 && x.right <= r.right + 0.5 && x.top >= r.top - 0.5 && x.bottom <= r.bottom + 0.5;
          out.push({ id: b.id, ok: i.width * z >= 6 && inB(i) && inB(w) && w.width > 0 && i.right <= w.left + 0.5 });
        }
        return { z, out };
      });
      const seen = [], bad = [];
      const check = async () => { const r = await icons(); for (const b of r.out) { seen.push(b.id); if (!b.ok) bad.push(b.id); } return r.z; };
      const z = await check();
      await press(p, ik, 'start'); await p.waitForTimeout(400); await check();
      await press(p, ik, 'stop'); await p.waitForTimeout(800); await check();
      await press(p, ik, 'reset'); await p.waitForTimeout(400); await check();
      ok(z < 0.6 && !bad.length && ['start', 'stop', 'reset', 'undo'].every(id => seen.includes(id)), `280 × 200 at zoom ${z.toFixed(2)}: every button shows its icon beside its word (${[...new Set(seen)].join(', ')}${bad.length ? '; without: ' + bad.join(', ') : ''})`);
      await ctx.close();
    });

    // ---- 10. A crafted file, and the window's line in Board history.
    await part('Crafted file and Board history', async () => {
      const { ctx, p, ik } = await board();
      const evil = '"><img src=x onerror="top.document.title=\'PWNED\'">';
      const crafted = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Races' }, instances: [
        { widgetId: 'stopwatch', instance: 1, open: true, z: 1, rect: { x: 20, y: 20, w: 600, h: 420 },
          config: { hundredths: evil, laps: 'yes', list: 1, hide: evil, record: [true], goal: evil },
          data: { startedAt: evil, banked: -5, laps: [evil, 1e20, -1], records: { short: evil, long: 1e30 }, earlier: { short: [evil, 2], long: evil }, beat: { mode: evil, was: evil }, race: evil, undo: evil } }] };
      fs.writeFileSync(OUT + 'crafted-stopwatch.21board', JSON.stringify(crafted));
      await p.setInputFiles('#import-input', OUT + 'crafted-stopwatch.21board'); await p.waitForTimeout(300);
      await p.click('#modal .btn:has-text("Replace this page")');
      ok(await connected(p, 'stopwatch:1'), '(a crafted file opens)');
      await p.waitForTimeout(800);
      const L = await look(p, 'stopwatch:1'), marks = await F(p, 'stopwatch:1', () => document.querySelectorAll('img, [onerror]').length);
      ok(await p.title() !== 'PWNED' && marks === 0 && L.phase === 'idle' && L.time === '0:00.00' && L.mode === 'note' && await menuOf(p, 'stopwatch:1') === '✓ Hundredths | ✓ Laps | Lap list | Hide time | Beat the record',
        `crafted content and config are dropped: an idle Stopwatch with the usual settings (${L.time}, ${await menuOf(p, 'stopwatch:1')})`);
      // A run left running more than 100 hours, such as over a break, comes back stopped at the most it counts, with its laps.
      await set(p, 'stopwatch:1', { banked: 0, ago: 101 * 3600000, laps: [60000, 120000, 180000] });
      const long = await look(p, 'stopwatch:1');
      ok(long.phase === 'stopped' && long.time === '99:59:59' && /^Lap 3 /.test(long.note), `a run left running past 100 hours comes back stopped at 99:59:59, with its laps (${long.phase}, ${long.time}, ${long.note})`);
      // Board history: the time on it and its laps, and a running one comes back stopped at the time it had.
      const H = (fn, a) => p.evaluate(fn, a);
      const lines = await H(() => { const h = window.__board21.history, at = 1795180000000;
        return [h.excerptOf({ banked: 73900, startedAt: null, laps: [24310, 52080] }, 'stopwatch'), h.excerptOf({ banked: 0, startedAt: at - 83470, laps: [24310] }, 'stopwatch', null, new Date(at).toISOString()),
          h.excerptOf({ banked: 73900, laps: [] }, 'stopwatch', { hundredths: false }), h.excerptOf({ banked: 0, laps: [], records: { short: 48550 } }, 'stopwatch'), h.excerptOf({ banked: 'x', laps: 7 }, 'stopwatch')]; });
      ok(lines.join(' | ') === '1:13.90, 2 laps | 1:23.47, 1 lap | 1:13 |  | ', `Board history's line for a Stopwatch: its time and laps (${lines.join(' | ')})`);
      const back = await H(() => window.__board21.history.fix({ instances: [{ widgetId: 'stopwatch', data: { startedAt: 1000, banked: 2000, laps: [500] } }] }, 6000).instances[0].data);
      ok(back.startedAt === null && back.banked === 7000 && back.laps.join() === '500', `going back to a version with it running brings it back stopped at the time it had (${JSON.stringify(back)})`);
      await ctx.close();
    });

    // ---- 11. Start, Stop, and Lap act when the finger lands, before it lifts, and one press is one action. A drag from
    // them never moves the window. One from the time still does.
    await part('Act on press', async () => {
      const { ctx, p, ik } = await board();
      for (const [w, h] of [[600, 380], [280, 200]]) {
        await size(p, ik, w, h); await set(p, ik, { banked: 0, laps: [] }, C()); await spy(p, ik);
        // Down on a button: the run while the finger is down, and after it lifts.
        const hold = async id => {
          const b = await boxOf(p, ik, '#' + id);
          await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await p.waitForTimeout(400);
          const during = await saved(p, ik), down = await F(p, ik, () => window.__down);
          await p.mouse.up(); await p.waitForTimeout(400);
          return { during: during || {}, after: await saved(p, ik) || {}, down };
        };
        const bad = [];
        let r = await hold('start');
        const t0 = r.during.startedAt;
        if (t0 == null || Math.abs(t0 - r.down) > 60) bad.push(`Start: ${t0 == null ? 'not running' : t0 - r.down + ' ms off'} before the lift`);
        if (r.after.startedAt !== t0) bad.push('the lift from Start did more');
        r = await hold('lap');
        if ((r.during.laps || []).length !== 1 || Math.abs(r.during.laps[0] - (r.down - t0)) > 60) bad.push(`Lap: ${(r.during.laps || []).join()} before the lift`);
        if ((r.after.laps || []).length !== 1) bad.push(`${(r.after.laps || []).length} laps after the lift`);
        r = await hold('stop');
        if (r.during.startedAt !== null || Math.abs(r.during.banked - (r.down - t0)) > 60) bad.push(`Stop: ${r.during.startedAt !== null ? 'still running' : r.during.banked - (r.down - t0) + ' ms off'} before the lift`);
        if (r.after.startedAt !== null || r.after.banked !== r.during.banked) bad.push('the lift from Stop did more');
        ok(!bad.length, `${w} × ${h}: Start, Lap, and Stop act when the finger lands, before it lifts, and one press is one action (${bad.join('; ') || 'all three'})`);
        // A drag from each button, then from the time.
        await set(p, ik, { banked: 0, laps: [] });
        const r0 = await rectOf(p, ik), moved = [];
        const drag = async sel => {
          const b = await boxOf(p, ik, sel);
          await p.mouse.move(b.cx, b.cy); await p.mouse.down();
          for (let i = 1; i <= 8; i++) { await p.mouse.move(b.cx + 10 * i, b.cy + 4 * i); await p.waitForTimeout(16); }
          await p.mouse.up(); await p.waitForTimeout(400);
        };
        for (const id of ['start', 'lap', 'stop']) { await drag('#' + id); if (await rectOf(p, ik) !== r0) moved.push(id); }
        const d = await saved(p, ik);
        await drag('#timeWrap');
        ok(!moved.length && d.startedAt === null && d.laps.length === 1 && await rectOf(p, ik) !== r0,
          `${w} × ${h}: a drag from Start, Lap, or Stop acts and never moves the window. One from the time does (${moved.join(', ') || 'none moved'}, ${d.laps.length} laps)`);
        // A pen's side button, or the mouse's right or middle button, does nothing.
        const side = async (id, pointerType, button) => {
          const b = await boxOf(p, ik, '#' + id), cdp = await ctx.newCDPSession(p);
          for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x: b.cx, y: b.cy, button, buttons: type === 'mouseReleased' ? 0 : button === 'right' ? 2 : 4, clickCount: 1, pointerType });
          await cdp.detach(); await p.waitForTimeout(300);
          return (await saved(p, ik)).startedAt != null;
        };
        await set(p, ik, { banked: 0, laps: [] });
        const idle = [await side('start', 'pen', 'right'), await side('start', 'mouse', 'right')];
        await set(p, ik, { ago: 1000, banked: 0, laps: [] });
        const run = [await side('stop', 'pen', 'right'), await side('stop', 'mouse', 'middle')];
        ok(!idle.some(Boolean) && run.every(Boolean), `${w} × ${h}: a pen's side button, or a right or middle click, on Start or Stop does nothing (${JSON.stringify({ started: idle, running: run })})`);
      }
      await ctx.close();
      // By touch on a Chromebook, a tap on the left of a full-width Stop stops the run. Reset, which takes its place under
      // the finger, doesn't act on the lift.
      const T = await board({ hasTouch: true }, true), cdp = await T.ctx.newCDPSession(T.p), bad = [];
      for (const [w, h, name, c] of [[600, 380, 'Laps off', C({ laps: false })], [600, 380, 'Hide time', C({ hide: true })], [280, 200, 'plain', C()]]) {
        await size(T.p, T.ik, w, h); await set(T.p, T.ik, { ago: 7000, banked: 0, laps: [] }, c);
        const s = await boxOf(T.p, T.ik, '#stop'), pt = { x: s.x + s.w * 0.15, y: s.cy, id: 1 };
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] }); await T.p.waitForTimeout(90);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.p.waitForTimeout(500);
        const d = await saved(T.p, T.ik), L = await look(T.p, T.ik);
        if (d.startedAt !== null || d.banked < 7000 || d.undo || L.phase !== 'stopped') bad.push(`${name}, ${w} × ${h}: ${JSON.stringify({ banked: d.banked, undo: !!d.undo, phase: L.phase })}`);
      }
      ok(!bad.length, `Chromebook, by touch: a tap on the left of a full-width Stop stops the run, and Reset under the finger does nothing (${bad.join('; ') || 'Laps off, Hide time, and the smallest window'})`);
      await T.ctx.close();
    });

    // ---- 12. A held Start: past 2 seconds the line under the time says “Let go to stop”, and the lift stops the run. A
    // shorter hold leaves it running. A held Resume, a finger on a Chromebook, and a held Space do the same.
    await part('Held Start', async () => {
      const { ctx, p, ik } = await board();
      await size(p, ik, 600, 380); await spy(p, ik);
      const held = async () => {
        const b = await boxOf(p, ik, '#start');
        await p.mouse.move(b.cx, b.cy); await p.mouse.down(); await p.waitForTimeout(1500);
        const early = await cueOf(p, ik); await p.waitForTimeout(800);
        const late = await cueOf(p, ik), said = await F(p, ik, () => document.getElementById('announce').textContent);
        await p.mouse.up(); await p.waitForTimeout(400);
        const t = await F(p, ik, () => ({ down: window.__down, up: window.__up }));
        return { early, late, said, ms: t.up - t.down, d: await saved(p, ik) };
      };
      let r = await held();
      ok(!r.early && !!r.late && r.said === 'Let go to stop' && r.d.startedAt === null && Math.abs(r.d.banked - r.ms) <= 60,
        `held 2.3 s: “Let go to stop” shows after 2 seconds, not before, and the lift stops the run (${r.early ? 'shown at 1.5 s' : r.late ? 'shown' : 'never shown'}, ${r.d.banked - r.ms} ms off the hold)`);
      const b1 = r.d.banked;
      r = await held();
      ok(!r.early && !!r.late && r.d.startedAt === null && Math.abs(r.d.banked - b1 - r.ms) <= 60, `a held Resume does the same (${r.late ? 'shown' : 'never shown'}, ${r.d.banked - b1 - r.ms} ms off the hold)`);
      await press(p, ik, 'start', 1000);
      ok((await saved(p, ik)).startedAt != null && !await cueOf(p, ik), 'held 1 second: it keeps running');
      // Space, with the time tapped first so the window has the keys. Key repeat never toggles the run.
      await set(p, ik, { banked: 0, laps: [] });
      await tapAt(p, await boxOf(p, ik, '#timeWrap'));
      await p.keyboard.down('Space'); await p.waitForTimeout(300);
      const on = (await saved(p, ik)).startedAt != null;
      for (let i = 0; i < 5; i++) { await p.keyboard.down('Space'); await p.waitForTimeout(100); }
      const still = (await saved(p, ik)).startedAt != null;
      await p.waitForTimeout(1700);
      const cue = !!await cueOf(p, ik);
      await p.keyboard.up('Space'); await p.waitForTimeout(400);
      let d = await saved(p, ik);
      ok(on && still && cue && d.startedAt === null && d.banked >= 2000, `Space held 2.5 s starts at the press, key repeat never stops it, and the release stops it (${JSON.stringify({ on, still, cue, banked: d.banked })})`);
      await F(p, ik, () => document.getElementById('start').focus());
      await p.keyboard.down('Space'); await p.waitForTimeout(400); await p.keyboard.up('Space'); await p.waitForTimeout(400);
      d = await saved(p, ik);
      ok(d.startedAt != null && !await cueOf(p, ik), `a short Space on a focused Resume leaves it running (${d.startedAt != null ? 'running' : 'stopped'})`);
      // L held on the focused Stop: one lap, however long the key repeats.
      for (let i = 0; i < 6; i++) { await p.keyboard.down('l'); await p.waitForTimeout(80); }
      await p.keyboard.up('l'); await p.waitForTimeout(300);
      const laps = (await saved(p, ik)).laps.length;
      ok(laps === 1, `L held with key repeat is one lap (${laps} laps)`);
      // The L key on a Russian or Ukrainian keyboard types д, and still laps.
      await F(p, ik, () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'д', code: 'KeyL', bubbles: true })));
      await F(p, ik, () => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'д', code: 'KeyL', bubbles: true })));
      await p.waitForTimeout(300);
      const laps2 = (await saved(p, ik)).laps.length;
      ok(laps2 === 2, `L on a Russian or Ukrainian keyboard laps too (${laps2} laps)`);
      // After typing in a Note, a click on Start gives the Stopwatch the keys, so Space stops the run.
      const nk = await addNote(p, 'abc'), note = p.frameLocator(`.win[data-ikey="${nk}"] iframe`).locator('#t');
      await p.evaluate(nk => window.__board21.setRect(nk, { x: 700, y: 40, w: 400, h: 300 }), nk); await p.waitForTimeout(600);
      await set(p, ik, { banked: 0, laps: [] });
      await note.click(); await p.keyboard.press('End');
      await press(p, ik, 'start');
      const began = (await saved(p, ik)).startedAt != null;
      await p.keyboard.press('Space'); await p.waitForTimeout(400);
      d = await saved(p, ik);
      const text = await noteOf(p, nk);
      ok(began && d.startedAt === null && text === 'abc', `after typing in a Note, a click on Start gives the Stopwatch the keys: Space stops the run (${JSON.stringify({ began, running: d.startedAt != null, note: text })})`);
      await ctx.close();

      // By touch on a Chromebook: the first finger holds Start and slides 40 px, a second finger laps, and both lift at
      // 2.4 s. No pointercancel, and a long press on Start, Stop, or Lap opens no context menu.
      const T = await board({ hasTouch: true }, true);
      await size(T.p, T.ik, 600, 380);
      await F(T.p, T.ik, () => { window.__cancels = 0; addEventListener('pointercancel', () => window.__cancels++, true); });
      const cdp = await T.ctx.newCDPSession(T.p), s = await boxOf(T.p, T.ik, '#start');
      const one = { x: s.cx, y: s.cy, id: 1 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one] }); await T.p.waitForTimeout(300);
      for (let i = 1; i <= 4; i++) { one.x -= 10; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [one] }); await T.p.waitForTimeout(40); }
      await T.p.waitForTimeout(340);
      const l = await boxOf(T.p, T.ik, '#lap'), two = { x: l.cx, y: l.cy, id: 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [one, two] }); await T.p.waitForTimeout(800);
      const early = await cueOf(T.p, T.ik); await T.p.waitForTimeout(800);
      const late = await cueOf(T.p, T.ik), mid = await saved(T.p, T.ik) || { laps: [] };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.p.waitForTimeout(500);
      d = await saved(T.p, T.ik) || {};
      const cancels = await F(T.p, T.ik, () => window.__cancels);
      const menus = await F(T.p, T.ik, () => ['start', 'stop', 'lap'].map(id => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById(id).dispatchEvent(e); return e.defaultPrevented; }));
      ok(!early && !!late && late.px >= 13.95 && mid.startedAt != null && mid.laps.length === 1 && d.startedAt === null && d.banked >= 2000 && cancels === 0 && menus.every(Boolean),
        `Chromebook, by touch: a second finger laps, “Let go to stop” shows at ${late ? late.px.toFixed(1) : 0} px after 2 seconds, and the lift stops the run, with no pointercancel or context menu (${JSON.stringify({ early: !!early, laps: mid.laps.length, banked: d.banked, cancels, menus })})`);
      await T.ctx.close();
    });

    // ---- 13. “Let go to stop” takes the line under the time, or its place, keeps clear of the time and the buttons, and
    // moves nothing: not the time, the buttons, or the list. At the default size, a short one, and the smallest.
    await part('Let go to stop', async () => {
      const { ctx, p, ik } = await board();
      const box = sel => boxOf(p, ik, sel);
      for (const [w, h] of [[600, 380], [600, 280], [280, 200]]) {
        await size(p, ik, w, h);
        const bad = [];
        for (const [name, c] of [['plain', C()], ['Lap list', C({ list: true })], ['Hide time', C({ hide: true })], ['Beat the record', C({ record: true })]]) {
          await set(p, ik, { banked: 0, laps: [], records: { short: 48550, long: null } }, c); await p.waitForTimeout(400);
          const s = await box('#start');
          await p.mouse.move(s.cx, s.cy); await p.mouse.down(); await p.waitForTimeout(1000);
          const sels = ['#timeWrap', '#controls', '#lap', '#stop'].concat(name === 'Lap list' ? ['#llist'] : []), before = [];
          for (const sel of sels) before.push(await box(sel));
          await p.waitForTimeout(1300);
          const cue = await cueOf(p, ik), L = await look(p, ik);
          for (const [i, sel] of sels.entries()) {
            const now = await box(sel);
            if (!same(before[i], now)) bad.push(`${name}: ${sel} moved`);
            if (near(cue, now)) bad.push(`${name}: it touches ${sel}`);
          }
          if (!cue) bad.push(`${name}: no “Let go to stop”`);
          if (L.note || L.rec) bad.push(`${name}: “${L.note || L.rec}” still shows`);
          await p.mouse.up();
          if (await cueOf(p, ik)) bad.push(`${name}: it still shows after the lift`);
          await p.waitForTimeout(400);
        }
        ok(!bad.length, `${w} × ${h}: “Let go to stop” takes the line under the time in plain, Lap list, Hide time, and Beat the record, touches nothing, moves nothing, and goes at the lift (${bad.join('; ') || 'all four'})`);
      }
      await ctx.close();
      // The smallest window on a Chromebook has no room under the time: the window's title says it.
      const T = await board({}, true);
      await size(T.p, T.ik, 280, 200);
      const s = await boxOf(T.p, T.ik, '#start'), boxes = async () => [await boxOf(T.p, T.ik, '#timeWrap'), await boxOf(T.p, T.ik, '#controls')];
      await T.p.mouse.move(s.cx, s.cy); await T.p.mouse.down(); await T.p.waitForTimeout(1000);
      const before = await boxes();
      await T.p.waitForTimeout(1300);
      const cue = await cueOf(T.p, T.ik), L = await look(T.p, T.ik), after = await boxes();
      await T.p.mouse.up(); await T.p.waitForTimeout(400);
      ok((cue ? cue.px >= 13.95 && !near(cue, after[0]) && !near(cue, after[1]) : L.title === 'Let go to stop') && same(before[0], after[0]) && same(before[1], after[1]) && (await look(T.p, T.ik)).title === 'Stopped',
        `Chromebook, 280 × 200: “Let go to stop” covers nothing, or the window's title says it, and the time and buttons stay put (${cue ? 'in the window' : 'title: ' + L.title})`);
      await T.ctx.close();
    });

    // ---- 14. In Русский, at a fixed time: what a screen reader hears, the record's line, and the buttons' words. Then the
    // record's line where it gets smaller, in Русский and Українська. Every word from the table.
    await part('Russian', async () => {
      const { ctx, p, ik } = await board();
      const T0 = Date.parse('2026-11-20T22:36:00-06:00');
      await p.clock.setFixedTime(T0);
      await size(p, ik, 600, 380);
      ok(await setLanguage(p, ik, 'ru') && p.frames().some(f => f.name() === 'b21-board:stopwatch:1;ru'), 'the Stopwatch switches to Русский from its menu');
      const R = wordsOf('stopwatch', 'ru');
      await set(p, ik, { banked: 0, startedAt: T0 - 61250, laps: [], records: { short: 42100, long: null }, race: 'short' }, C({ record: true }));
      const tapStop = async () => { await p.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('#stop').click(); return settled(p, ik, d => d.startedAt == null); };
      // The record's line: its words, and any whose letters a box cuts off, at the line's ends or the tails of р and у
      // below it. (Each part's box ends at its baseline: its letters reach down by their descent.)
      const rec = () => F(p, ik, () => {
        const r = document.getElementById('rec'), c = document.createElement('canvas').getContext('2d');
        const kids = [...r.children].filter(e => e.tagName !== 'svg' && getComputedStyle(e).display !== 'none');
        const cut = e => {
          const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
          c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const m = c.measureText(e.textContent), top = b.bottom - m.actualBoundingBoxAscent, bottom = b.bottom + m.actualBoundingBoxDescent;
          for (let a = r; a; a = a.parentElement) {
            const s = getComputedStyle(a), x = a.getBoundingClientRect();
            if ((s.overflowX !== 'visible' && (b.left < x.left - 0.5 || b.right > x.right + 0.5)) || (s.overflowY !== 'visible' && (top < x.top - 0.5 || bottom > x.bottom + 0.5))) return true;
          }
          return false;
        };
        return { words: kids.map(e => e.textContent), cut: kids.filter(cut).map(e => e.textContent), px: parseFloat(getComputedStyle(r).fontSize), size: innerWidth + ' × ' + innerHeight };
      });
      const shown = () => F(p, ik, () => ({ said: document.getElementById('announce').textContent, start: document.getElementById('startLbl').textContent,
        name: document.getElementById('start').getAttribute('aria-label'), px: [...document.querySelectorAll('.btn.on .bl')].map(e => parseFloat(getComputedStyle(e).fontSize)) }));
      await tapStop();
      await eventually(() => F(p, ik, () => document.getElementById('announce').textContent !== ''), 3000);   // (it speaks 60 ms after the tap)
      const a = await shown();
      let r = await rec();
      const said = R.t('say.stopped', { time: R.t('unit.minute', { n: 1 }) + ' ' + R.t('unit.secondDec', { n: '1.25' }) });
      ok(a.said === said, `stopped at 1:01.25, a screen reader hears “${said}” (“${a.said}”)`);
      ok(JSON.stringify(r.words) === JSON.stringify([R.t('rec.record'), '0:42.10', R.t('diff.slower.dec', { n: '19.15' })]) && !r.cut.length,
        `600 × 380: the record's line keeps how close the run came, every letter whole (${JSON.stringify(r)})`);
      ok(a.start === R.t('b21.start') && a.name === R.t('start.new') && a.px.length === 2 && a.px.every(x => x >= 15.9),
        `600 × 380: ${R.t('b21.start')}, named “${R.t('start.new')}”, and every button word 16 px or more (${JSON.stringify(a)})`);
      // Where the line gets smaller, it fits its window: a run short of the longest time at 320 × 230, and a Ukrainian
      // run that missed at 600 × 380, where letters snap to whole pixels.
      const fits = (r, want) => r.words.length >= 2 && r.words.every((w, i) => w === want[i]) && r.words.length <= want.length && !r.cut.length;
      await set(p, ik, { banked: 20100, startedAt: null, laps: [], records: { short: null, long: 42100 }, race: 'long' }, C({ record: true, goal: 'long' }));
      await size(p, ik, 320, 230);
      r = await rec();
      const short = [R.t('rec.record'), '0:42.10', R.t('diff.short.dec', { n: '22.00' })];
      ok(fits(r, short), `${r.size}: “${short.join(' ')}”, or the record alone, every letter whole (${JSON.stringify(r)})`);
      await size(p, ik, 600, 380);
      await setLanguage(p, ik, 'uk');
      const U = wordsOf('stopwatch', 'uk');
      await set(p, ik, { banked: 61250, startedAt: null, laps: [], records: { short: 42100, long: null }, race: 'short' }, C({ record: true }));
      r = await rec();
      const missed = [U.t('rec.record'), '0:42.10', U.t('diff.slower.dec', { n: '19.15' })];
      ok(fits(r, missed), `Українська, ${r.size}: “${missed.join(' ')}”, or the record alone, every letter whole (${JSON.stringify(r)})`);
      // With Hundredths off, a run that missed by under a second: English's smallest window keeps how close it came, and
      // so does Spanish's.
      for (const code of ['en', 'es']) {
        await setLanguage(p, ik, code);
        await set(p, ik, { banked: 42600, startedAt: null, laps: [], records: { short: 42100, long: null }, race: 'short' }, C({ record: true, hundredths: false }));
        await size(p, ik, 280, 200);
        r = await rec();
        const W = wordsOf('stopwatch', code), under = [W.t('rec.record'), '0:42', W.t('diff.slower.under')];
        ok(JSON.stringify(r.words) === JSON.stringify(under) && !r.cut.length && r.px >= 11,
          `${code}, Hundredths off, asked for 280 × 200: at ${r.size}, “${under.join(' ')}” at 11 px or more, every letter whole (${JSON.stringify(r)})`);
      }
      await ctx.close();
      // On a Chromebook, the smallest Russian window grows until its button words are as big as English's in the smallest
      // window. English keeps 280 × 200, and a window already bigger keeps its size.
      const B = await board({}, true);
      const px = () => F(B.p, B.ik, () => ({ px: Math.min(...[...document.querySelectorAll('.btn.on .bl')].map(e => parseFloat(getComputedStyle(e).fontSize) * Board21.context.window.zoom)), inner: [innerWidth, innerHeight] }));
      await size(B.p, B.ik, 280, 200);
      const en = await px();
      ok(en.inner.join() === '280,200', `Chromebook, English: the smallest window is 280 × 200 (${en.inner.join(' × ')}, its words ${en.px.toFixed(1)} px on the screen)`);
      await setLanguage(B.p, B.ik, 'ru'); await B.p.waitForTimeout(600);
      await size(B.p, B.ik, 280, 200);
      const ru = await px(), rect = await rectOf(B.p, B.ik);
      ok(ru.inner[0] > 280 && ru.inner[1] > 200 && ru.px >= en.px - 0.05 && JSON.parse(rect).w === 280,
        `Chromebook, Русский at 280 × 200: the window grows to ${ru.inner.join(' × ')}, so its button words are ${ru.px.toFixed(1)} px on the screen, as English's ${en.px.toFixed(1)}, and its saved size stays (${rect})`);
      await size(B.p, B.ik, 600, 380);
      const usual = await px();
      ok(usual.inner.join() === '600,380' && usual.px >= en.px, `Chromebook, Русский at 600 × 380: the window keeps its size (${usual.inner.join(' × ')}, its words ${usual.px.toFixed(1)} px)`);
      await B.ctx.close();
      // With Beat the record on, every record line a Russian window smaller than the usual one shows is 12 px or more on a
      // Chromebook's screen, whatever the gap: a run that missed by over a minute, a ten-minute run beaten by a second,
      // and the next run's race. At the usual 600 × 380, a run that missed keeps how close it came. English keeps 280 × 200.
      const S = await board({}, true);
      const recPx = () => F(S.p, S.ik, () => { const r = document.getElementById('rec'), z = Board21.context.window.zoom;
        return { shown: !r.classList.contains('none') && getComputedStyle(r).display !== 'none', px: parseFloat(getComputedStyle(r).fontSize) * z, inner: [innerWidth, innerHeight],
          words: [...r.children].filter(e => e.tagName !== 'svg' && getComputedStyle(e).display !== 'none').map(e => e.textContent) }; });
      const miss = { banked: 207400, startedAt: null, laps: [], records: { short: 142100, long: null }, race: 'short' };
      await set(S.p, S.ik, miss, C({ record: true }));
      await size(S.p, S.ik, 280, 200);
      const enRec = await recPx();
      ok(enRec.inner.join() === '280,200', `Chromebook, English with Beat the record: the smallest window is 280 × 200 (${enRec.inner.join(' × ')})`);
      await setLanguage(S.p, S.ik, 'ru'); await S.p.waitForTimeout(600);
      for (const [name, d] of [
        ['a run that missed by 1:05.30', miss],
        ['a ten-minute run beaten by a second', { banked: 609700, startedAt: null, laps: [], records: { short: 609700, long: null }, race: 'short', beat: { mode: 'short', was: 610000 } }],
        ['the next run’s race', { banked: 30000, startedAt: null, laps: [], records: { short: 42100, long: null }, race: null }]]) {
        await set(S.p, S.ik, d, C({ record: true }));
        for (const [w, h] of [[280, 200], [510, 364]]) {
          await size(S.p, S.ik, w, h);
          const l = await recPx();
          ok(l.shown && l.px >= 12, `Chromebook, Русский asked for ${w} × ${h} with ${name}: at ${l.inner.join(' × ')}, “${l.words.join(' ')}” is ${l.px.toFixed(1)} px on the screen`);
        }
      }
      await set(S.p, S.ik, { banked: 48550, startedAt: null, laps: [], records: { short: 42100, long: null }, race: 'short' }, C({ record: true }));
      await size(S.p, S.ik, 600, 380);
      const u = await recPx();
      ok(u.inner.join() === '600,380' && u.words.join() === [R.t('rec.record'), '0:42.10', R.t('diff.slower.dec', { n: '6.45' })].join(),
        `Chromebook, Русский at 600 × 380: a run that missed by 6.45 seconds keeps how close it came (“${u.words.join(' ')}”, ${u.px.toFixed(1)} px on the screen)`);
      await S.ctx.close();
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['Timer and Task Timer: two windows of one pin ring once', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // (every frame counts the notes it plays, as the Timer suite does)
    await ctx.addInitScript(() => { const Real = window.AudioContext || window.webkitAudioContext; if (!Real) return; window.__notes = 0; window.AudioContext = function () { const c = new Real(); const mk = c.createOscillator.bind(c); c.createOscillator = () => { window.__notes++; return mk(); }; return c; }; });
    await ctx.clock.install();   // (time runs as usual, and skips to the end)
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const notes = ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(() => window.__notes || 0);
    // A window's end as it holds it, and whether it has ended: the Timer's Time's up!, the Task Timer stopped at its end.
    const endOf = ik => ttIn(page, ik, () => state.endsAt), ended = ik => ttIn(page, ik, () => document.body.classList.contains('done') || (Array.isArray(state.tasks) && !state.running));
    const connected = ik => page.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, ik);
    for (const [id, data, config] of [['timer', { duration: 3000, remaining: 3000, endsAt: null }, { sound: 'chime' }], ['task-timer', null, null]]) {
      const wid = (await page.evaluate(([id, data, config]) => window.__board21.pins.make([{ widgetId: id, name: 'Ring ' + id, data, config }]), [id, data, config]))[0];
      const a = await page.evaluate(w => window.__board21.pins.open(w, { side: 'left' }), wid);
      const b = await page.evaluate(w => window.__board21.pins.open(w, { side: 'right' }), wid);
      const open = await eventually(async () => await connected(a) && await connected(b));
      const n0 = [await notes(a), await notes(b)];
      // Start in one: the pin's content says it ends in 3 s. Both windows have it, then time skips to the end. A window
      // that can't make sound yet asks to ring 1.5 s after, and time skips that too.
      const end = await page.evaluate(() => Date.now() + 3000);
      if (id === 'timer') await page.evaluate(([w, end]) => window.__board21.pins.save(window.__board21.pins.byWid(w), 'data', { duration: 3000, remaining: 3000, endsAt: end }), [wid, end]);
      else await page.evaluate(([w, end]) => window.__board21.pins.save(window.__board21.pins.byWid(w), 'data', { tasks: [{ name: 'Read', minutes: 0.05 }], running: true, current: 0, endsAt: end, secondsLeft: 3, alarm: true, sound: 'chime' }), [wid, end]);
      const had = await eventually(async () => await endOf(a) === end && await endOf(b) === end);
      await ctx.clock.fastForward(end + 200 - await page.evaluate(() => Date.now()));
      const atEnd = await eventually(async () => await ended(a) && await ended(b));
      await ctx.clock.fastForward(1600);
      const rang = await eventually(async () => await notes(a) > n0[0] || await notes(b) > n0[1]);
      await page.waitForTimeout(1000);   // (the other window asks in the same moment: it would ring in this time)
      const n1 = [await notes(a), await notes(b)].map((v, i) => v - n0[i]);
      ok(open && had && atEnd && rang && n1.filter(v => v > 0).length === 1, `${id === 'timer' ? 'Timer' : 'Task Timer'}: two windows of one pin, started in one: at the end one window's alarm plays and the other's doesn't (${n1}${open && had && atEnd ? '' : `; ${JSON.stringify({ open, had, atEnd })}`})`);
      for (const k of [a, b]) await page.evaluate(ik => window.__board21.closeWin(ik, { quiet: true }), k);
      await page.waitForTimeout(400);
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Timer: three big buttons, the pause sign, readable at every size and in every language, keys, and screen readers', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);   // (the Chromebook board: 16:9 at the default Size)
    await setCornerClock(page, 'on');
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const ik = await addWin(page, 'timer');
    const F = (fn, arg, k = ik) => ttIn(page, k, fn, arg);
    const put = (d, k = ik) => ttPut(page, k, d);
    const saved = (k = ik) => ttSaved(page, k).then(s => { if (s) delete s.undo; return s; });   // (the time, without Undo's steps)
    const connected = k => eventually(() => page.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, k));
    const M5 = 300000, SET = { duration: M5, remaining: M5, endsAt: null };
    const run = ms => ({ duration: M5, remaining: M5, endsAt: Date.now() + ms }), paused = ms => ({ duration: M5, remaining: ms, endsAt: null });
    const STATE = { set: () => SET, warn: () => run(30000), run: () => run(276000), paused: () => paused(125000), pausedWarn: () => paused(30000), up: () => ({ duration: M5, remaining: 0, endsAt: null }) };
    const show = async (st, k = ik) => { await put(STATE[st](), k); await page.waitForTimeout(300); };
    const W = { en: wordsOf('timer', 'en'), es: wordsOf('timer', 'es'), ru: wordsOf('timer', 'ru'), uk: wordsOf('timer', 'uk') };
    // The sizes: the smallest, the usual, and filling the board (null).
    const SIZES = [[300, 240], [520, 360], null], sizeName = s => (s ? `${s[0]} × ${s[1]}` : 'filling the board');
    let filled = false;
    const size = async (s, k = ik) => {
      if (!s) { await page.evaluate(k => window.__board21.setMaximized(k, true), k); filled = true; }
      else {
        if (filled) { await page.evaluate(k => window.__board21.setMaximized(k, false), k); filled = false; }
        await page.evaluate(([k, w, h]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + 400, y: v.y + 300, w, h: h + 40 }); }, [k, s[0], s[1]]);
      }
      await eventually(() => ttIn(page, k, s => (s ? innerWidth === s[0] && innerHeight === s[1] : innerWidth > 1000), s), 3000);
      await page.waitForTimeout(250);
    };
    // What the window shows, measured here: each part's box in its CSS px (the time by its ink, the chips and buttons by
    // their boxes), the size of every text, any other words on the face, the pause sign (null while it's hidden: its box,
    // its color and alpha, and whether it lies behind the digits) and the accent, the time's row, the time's
    // letter-spacing ls, the zoom k (screen px for each CSS px), and the window's place on the board's screen.
    const look = (k = ik) => page.evaluate(k => {
      const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), fr = f.getBoundingClientRect(), d = f.contentDocument, w = f.contentWindow;
      const vis = e => { if (!e) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = w.getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
      const box = r => ({ x: r.left, y: r.top, w: r.width, h: r.height });
      // (A text's box on screen is its font's full height: the ink sits inside it, the font's ascent down to the baseline.)
      const ink = e => {
        const g = d.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(), cs = w.getComputedStyle(e);
        const c = d.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const m = c.measureText(e.textContent), base = b.top + m.fontBoundingBoxAscent;
        return { x: b.left, y: base - m.actualBoundingBoxAscent, w: b.width, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
      };
      const parts = [], time = d.getElementById('display');
      if (vis(time)) parts.push(['time', ink(time)]);
      d.querySelectorAll('#chips button').forEach(b => { if (vis(b)) parts.push(['chip ' + (b.dataset.min || 'type'), box(b.getBoundingClientRect())]); });
      for (const id of ['reset', 'go', 'plus']) { const b = d.getElementById(id); if (vis(b)) parts.push([id, box(b.getBoundingClientRect())]); }
      const sizes = [], words = [];
      d.querySelectorAll('body *').forEach(e => {
        if (!vis(e) || e.closest('[role="status"]')) return;
        let own = ''; for (const c of e.childNodes) if (c.nodeType === 3) own += c.nodeValue;
        if (!own.trim()) return;
        sizes.push([e.id || e.tagName.toLowerCase(), parseFloat(w.getComputedStyle(e).fontSize)]);
        if (!e.closest('#display, #chips, #btns')) words.push(`${e.id || e.tagName.toLowerCase()}: ${own.trim()}`);
      });
      const sg = d.getElementById('sign'), shape = sg && sg.querySelector('rect, path');
      let op = 1; for (let x = sg; x && x.nodeType === 1; x = x.parentElement) op *= +w.getComputedStyle(x).opacity;
      let sign = null;
      if (vis(sg) && op > 0) {
        sign = Object.assign(box(sg.getBoundingClientRect()), { hidden: sg.getAttribute('aria-hidden') });
        sign.color = shape ? w.getComputedStyle(shape).fill : '';
        sign.alpha = op * (shape ? +w.getComputedStyle(shape).fillOpacity : 1);
        // (Behind the digits: what the window paints at the sign's middle, the topmost first, with the sign hit-tested.)
        sg.style.pointerEvents = 'auto';
        const at = d.elementsFromPoint(sign.x + sign.w / 2, sign.y + sign.h / 2);
        sg.style.pointerEvents = '';
        const iT = at.indexOf(time), iS = at.findIndex(e => sg.contains(e));
        sign.behind = iT >= 0 && iS > iT;
      }
      const probe = d.createElement('i'); probe.style.color = 'var(--b21-accent)'; d.body.appendChild(probe);
      const accent = w.getComputedStyle(probe).color; probe.remove();
      const go = d.getElementById('go');
      return { W: w.innerWidth, H: w.innerHeight, k: fr.width / f.clientWidth, fr: { x: fr.left, y: fr.top }, parts, sizes, words, sign, accent, row: box(time.getBoundingClientRect()), timeSize: parseFloat(w.getComputedStyle(time).fontSize), ls: parseFloat(w.getComputedStyle(time).letterSpacing) || 0, bar: box(d.getElementById('barWrap').getBoundingClientRect()),
        goWord: go.textContent.trim(), goIcon: (go.querySelector('svg') || {}).innerHTML || '',
        scrollX: d.documentElement.scrollWidth - d.documentElement.clientWidth, cut: w.Board21.__audit().cut, time: time.textContent,
        chips: Array.from(d.querySelectorAll('#chips button[data-min]')).filter(vis).map(b => b.textContent.trim()), names: Array.from(d.querySelectorAll('#chips button[data-min]'), b => b.getAttribute('aria-label')) };
    }, k);
    const apart = (a, b) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    const group = n => (/^(reset|go|plus)$/.test(n) ? 'buttons' : n.split(' ')[0]);
    // What's wrong with a look: a button or chip under 48 × 48, text under 14 px, a part outside the window, two parts
    // of different kinds within 4 screen px, words cut off, or a sideways scroll.
    const faults = L => {
      const bad = [];
      for (const [n, b] of L.parts) if (n !== 'time' && (b.w < 47.5 || b.h < 47.5)) bad.push(`${n} is ${Math.round(b.w)} × ${Math.round(b.h)}`);
      for (const [n, s] of L.sizes) if (s < 14) bad.push(`${n} at ${s} px`);
      for (const [n, b] of L.parts) if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > L.W + 0.5 || b.y + b.h > L.H + 0.5) bad.push(`${n} outside`);
      for (let i = 0; i < L.parts.length; i++) for (let j = i + 1; j < L.parts.length; j++) {
        const [a, A] = L.parts[i], [b, B] = L.parts[j];
        if (group(a) !== group(b) && apart(A, B) * L.k < 4) bad.push(`${a} and ${b} ${(apart(A, B) * L.k).toFixed(1)} px apart`);
      }
      if (L.cut.length) bad.push('cut: ' + L.cut.join('; '));
      if (L.scrollX > 0) bad.push('scrolls sideways');
      return bad;
    };
    const btnBoxes = L => Object.fromEntries(L.parts.filter(([n]) => /^(reset|go|plus)$/.test(n)));
    const lit = () => F(() => ({ reset: document.getElementById('reset').getAttribute('aria-disabled'), go: document.getElementById('go').getAttribute('aria-label') }));

    await part('Set and running', async () => {
      await size([520, 360]); await show('set');
      let L = await look(), b = await lit();
      const before = JSON.stringify(await saved());
      await ttFrame(page, ik).locator('#reset').click({ force: true });   // (greyed: a tap still lands on it)
      await page.waitForTimeout(300);
      const L2 = await look();
      ok(L.time === '5:00' && L.chips.length > 0 && b.reset === 'true' && b.go === W.en.t('b21.start') && L.parts.some(([n]) => n === 'plus') &&
        !await F(() => !!document.getElementById('minus')) && JSON.stringify(await saved()) === before && L2.time === '5:00',
        `set: 5:00, the chips, Reset greyed (aria-disabled) and a tap on it changes nothing, ▶ Start, +1:00, and no −1:00 (${JSON.stringify([L.time, L.chips.length, b, L2.time])})`);
      // Balanced: as much room above the digits' ink, to the bar, as below it, to the presets.
      const ink = L.parts.find(([n]) => n === 'time')[1], chipTop = Math.min(...L.parts.filter(([n]) => n.startsWith('chip')).map(([, q]) => q.y));
      const above = ink.y - (L.bar.y + L.bar.h), below = chipTop - (ink.y + ink.h);
      ok(Math.abs(above - below) <= 8, `set at 520 × 360: the time balanced between the bar and the presets (${above.toFixed(1)} px above its digits, ${below.toFixed(1)} px below)`);
      await show('run');
      L = await look(); b = await lit();
      ok(!L.chips.length && b.go === W.en.t('b21.pause') && b.reset !== 'true' && /^[1-9]?\d:\d\d$/.test(L.time) && !/^0/.test(L.time), `running: the chips step aside, ⏸ Pause, Reset works, and the time has no leading zero (${L.time}, ${JSON.stringify(b)})`);
      await ttFrame(page, ik).locator('#reset').click();
      ok(await eventually(async () => JSON.stringify(await saved()) === JSON.stringify(SET) && (await look()).time === '5:00', 2000), `Reset goes back to 5:00 (${JSON.stringify(await saved())})`);
      await put({ duration: 65 * 60000, remaining: 65 * 60000, endsAt: null }); await page.waitForTimeout(300);
      ok((await look()).time === '1:05:00', `a 65-minute Timer reads 1:05:00 (${(await look()).time})`);
    });

    await part('Paused and the warning', async () => {
      // No words on the face but the time, the chips, and the buttons, in every state. The presets only while set, and
      // the time one size from Start to the end. The pause sign only while paused: behind the digits, in the accent,
      // plainly visible, 1.2 times as tall as their ink and centered on it, and never past the bar or the row below.
      const words = [], sign = [], bad = [], presets = [], one = [];
      for (const s of SIZES) {
        await size(s);
        const px = {};
        for (const st of ['set', 'run', 'warn', 'paused', 'pausedWarn', 'up']) {
          await show(st);
          const L = await look(), g = L.sign, at = `${sizeName(s)}, ${st}`;
          px[st] = L.timeSize;
          if (L.words.length) words.push(`${at}: ${L.words.join(', ')}`);
          if (!!g !== st.startsWith('paused')) sign.push(`${at}: ${g ? 'shown' : 'hidden'}`);
          if ((L.chips.length > 0) !== (st === 'set')) presets.push(`${at}: ${L.chips.length} shown`);
          if (!st.startsWith('paused')) continue;
          if (!g) { bad.push(`${at}: no sign`); continue; }
          // (Across, the digits run from their box's left to its right less the letter-spacing after the last one.)
          const t = L.parts.find(([n]) => n === 'time')[1], below = Math.min(L.H, ...L.parts.filter(([n]) => n !== 'time').map(([, q]) => q.y));
          const dx = (g.x + g.w / 2) - (t.x + (t.w - L.ls) / 2), dy = (g.y + g.h / 2) - (t.y + t.h / 2);
          if (g.hidden !== 'true') bad.push(`${at}: aria-hidden is ${g.hidden}`);
          if (Math.abs(dx) > 4 || Math.abs(dy) > 4) bad.push(`${at}: ${dx.toFixed(1)}, ${dy.toFixed(1)} px off the digits' middle`);
          if (Math.abs(g.h - 1.2 * t.h) > 1.2 * t.h * 0.1) bad.push(`${at}: ${g.h.toFixed(1)} px tall, the digits ${t.h.toFixed(1)}`);
          if (g.y < L.bar.y + L.bar.h - 0.5 || g.y + g.h > below + 0.5) bad.push(`${at}: past the bar or the row below`);
          if (!g.behind) bad.push(`${at}: over the digits`);
          if (g.color !== L.accent) bad.push(`${at}: ${g.color}, the accent ${L.accent}`);
          if (!(g.alpha > 0.15)) bad.push(`${at}: alpha ${g.alpha}`);
        }
        const run = ['run', 'warn', 'paused', 'pausedWarn', 'up'].map(st => px[st]);
        if (run.some(v => v !== run[0])) one.push(`${sizeName(s)}: ${run.join(', ')}`);
      }
      ok(!words.length, `no line under the time, and no words on the face but the time, the chips, and the buttons: set, running, in the warning, paused, paused in the warning, and at time's up, at 300 × 240, at 520 × 360, and filling the board${words.length ? ': ' + words.join(' | ') : ''}`);
      ok(!presets.length && !one.length, `the presets show only while set, and hide while running, paused, and at time's up, and the time is one size from Start to the end, at 300 × 240, at 520 × 360, and filling the board${presets.length || one.length ? ': ' + presets.concat(one).join(' | ') : ''}`);
      ok(!sign.length, `the pause sign shows while paused, in the warning too, and never while set, running, or at time's up${sign.length ? ': ' + sign.join(' | ') : ''}`);
      ok(!bad.length, `paused, and paused in the warning, at 300 × 240, at 520 × 360, and filling the board: the pause sign is hidden from screen readers, centered on the digits within 4 px (their ink top to bottom, their box across), 1.2 times as tall as them within 10%, never past the bar or the row below, behind the digits, in the accent, and plainly visible (alpha over 0.15)${bad.length ? ': ' + bad.join(' | ') : ''}`);
      await size([520, 360]); await show('set');
      const S = await look();
      await show('paused');
      const L = await look(), go = (await lit()).go;
      ok(go === W.en.t('resume') && L.goWord === W.en.t('resume') && L.goIcon === S.goIcon && S.goWord === W.en.t('b21.start'),
        `paused partway: ▶ Resume, and screen readers hear Resume; set: ▶ Start (${S.goWord}; ${L.goWord}, named ${go})`);
      const hue = c => hslOf(hexOf(c));
      const setAccent = async a => { await openSettings(page, ['bg']); await page.click(`#settings [data-act="accent"][data-val="${a}"]`); await page.keyboard.press('Escape'); await page.waitForTimeout(400); };
      const over = [];
      for (const theme of ['light', 'dark']) {
        if (theme === 'dark') await setTheme(page, 'dark');
        await show('warn');
        const c = await F(() => {
          const probe = document.createElement('i'); probe.style.color = 'var(--b21-warning)'; document.body.appendChild(probe);
          const amber = getComputedStyle(probe).color; probe.remove();
          return { amber, digits: getComputedStyle(document.getElementById('display')).color, bar: getComputedStyle(document.getElementById('bar')).backgroundColor, bg: getComputedStyle(document.body).backgroundColor };
        });
        const near = x => hueGap(hue(x).h, hue(c.amber).h) <= 10 && hue(x).s > 0.3;
        ok(near(c.digits) && contrast(c.digits, c.bg) >= 4.5 && c.bar === c.amber,
          `${theme}, running at 0:30: the digits in the warning's hue at 4.5:1 or more, and the bar in the warning color (${JSON.stringify(c)}, ${contrast(c.digits, c.bg).toFixed(2)}:1)`);
        // Over the pause sign, the digits keep 4.5:1 against the sign over the window, in the text color and in amber.
        for (const accent of ['blue', 'green']) {
          await setAccent(accent);
          for (const st of ['paused', 'pausedWarn']) {
            await show(st);
            const L = await look(), u = await F(() => ({ digits: getComputedStyle(document.getElementById('display')).color, bg: getComputedStyle(document.body).backgroundColor }));
            const back = L.sign ? rgbOf(mixOf(hexOf(u.bg), hexOf(L.sign.color || u.bg), L.sign.alpha)) : u.bg, cu = contrast(u.digits, back);
            over.push(`${theme} ${accent} ${st === 'paused' ? 'text' : 'amber'} ${cu.toFixed(2)}:1${L.sign && cu >= 4.5 ? '' : ' ✗'}`);
          }
        }
      }
      ok(!over.some(x => x.endsWith('✗')), `paused, the digits over the pause sign at 4.5:1 or more, in the text color and in amber, light and dark, in Blue and Green (${over.join(', ')})`);
      await setAccent('blue'); await setTheme(page, 'light');
    });

    await part('Time\'s up', async () => {
      await put({ duration: M5, remaining: M5, endsAt: Date.now() + 400 });
      ok(await eventually(() => F(() => document.body.classList.contains('done')), 3000), '(the time is up)');
      const L = await look(), b = await lit();
      ok(!L.chips.length && b.go === W.en.t('startOver'), `time's up: no chips, and Start over (${L.chips.length} chips, ${b.go})`);
      await ttFrame(page, ik).locator('#go').click();
      ok(await eventually(async () => { const s = await saved(); return !!s && typeof s.endsAt === 'number' && Math.abs(s.endsAt - Date.now() - M5) < 2000; }, 2000), `▶ Start runs the same 5 minutes again (${JSON.stringify(await saved())})`);
      await put({ duration: M5, remaining: 0, endsAt: null }); await page.waitForTimeout(300);
      await ttFrame(page, ik).locator('#reset').click();
      ok(await eventually(async () => JSON.stringify(await saved()) === JSON.stringify(SET) && (await look()).chips.length > 0, 2000), 'Reset goes back to set, with the chips');
    });

    await part('Menu', async () => {
      const menu = () => page.evaluate(k => window.__board21.state.wins.get(k).menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]` : i.choices ? i.choices.map(c => (c.checked ? '✓ ' : '') + c.label).join(', ') : (i.checked ? '✓ ' : '') + i.label).join(' | '), ik);
      await show('set');
      const m = await menu();
      const flyout = () => page.evaluate(k => { const i = window.__board21.state.wins.get(k).menuItems.find(x => x.id === 'sound'); return i ? `${i.value}: ` + i.sub.map(x => x.separator ? '—' : (x.checked ? '✓ ' : '') + x.label).join(' | ') : ''; }, ik);
      const f = await flyout();
      ok(m === 'Undo | Subtract one minute | End time | — | Sound | — | [Warning] | Off, ✓ 1m, 2m, 5m, 10m | Warning sound' && f === 'Beep: ✓ Beep | Chime | Bell | Marimba | Gentle | Alarm | No sound | — | Rings for | Once | ✓ 10 seconds | 30 seconds',
        `the menu at 5:00, with the sounds and Rings for in Sound’s flyout, and no Play sound (${m}; ${f})`);
      await put(paused(45000)); await page.waitForTimeout(300);
      const m2 = await menu();
      ok(m2.startsWith('Undo | End time | — | Sound |'), `at 0:45: no Subtract one minute (${m2})`);
      await show('set');
      ok(await ttChoose(page, ik, 'minus') && await eventually(async () => JSON.stringify(await saved()) === JSON.stringify({ duration: 240000, remaining: 240000, endsAt: null }), 2000), `Subtract one minute at 5:00 sets 4:00 (${JSON.stringify(await saved())})`);
      const r = run(200000);
      await put(r); await page.waitForTimeout(300);
      ok(await ttChoose(page, ik, 'minus') && await eventually(async () => ((await saved()) || {}).endsAt === r.endsAt - 60000, 2000), `running, it ends 60 s sooner (${((await saved()) || {}).endsAt - r.endsAt} ms)`);
      // (1:01 running is 60 to 61 s left: a minute less would end it at once.)
      const r1 = run(60900);
      await put(r1); await page.waitForTimeout(300);
      const m3 = await menu();
      await ttFrame(page, ik).locator('#display').click(); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(250);
      const end = await F(() => state.endsAt);
      ok(!m3.includes('Subtract one minute') && end === r1.endsAt, `running at 1:01: no Subtract one minute, and ↓ changes nothing (${m3.split(' | ').slice(0, 3).join(' | ')}; ${end - r1.endsAt} ms)`);
      ok(await ttChoose(page, ik, 'warn:2') && await eventually(async () => ((await page.evaluate(k => window.__board21.state.conf.get(k) || null, ik)) || {}).warn === 2, 2000), 'tapping 2m saves warn: 2');
      await ttChoose(page, ik, 'warn:0'); await page.waitForTimeout(300);
      const m4 = await menu();
      await ttChoose(page, ik, 'warn:1'); await page.waitForTimeout(300);
      await page.evaluate(k => { const S = window.__board21.state; S.wins.get(k).post('config', { config: Object.assign({}, S.conf.get(k), { sound: 'off' }) }); }, ik); await page.waitForTimeout(300);
      const m5 = await menu(), f5 = await flyout();
      ok(!m4.includes('Warning sound') && !m5.includes('Warning sound') && !f5.includes('Play sound'), `Warning sound only with a warning and a sound, and no Play sound (${m4}; ${m5}; ${f5})`);
      await page.evaluate(k => { const S = window.__board21.state; S.wins.get(k).post('config', { config: Object.assign({}, S.conf.get(k), { sound: 'beep' }) }); }, ik); await page.waitForTimeout(300);
    });

    await part('Drawn once a second', async () => {
      await size([520, 360]); await show('run'); await page.waitForTimeout(500);
      await F(() => {
        window.__writes = 0; window.__titles = 0;
        new MutationObserver(r => { window.__writes += r.length ? 1 : 0; }).observe(document.getElementById('display'), { childList: true, characterData: true, subtree: true });
        const real = Board21.window.setTitle; Board21.window.setTitle = function () { window.__titles++; return real.apply(this, arguments); };
      });
      await page.waitForTimeout(3000);   // (3 s running: the writes in it are what's counted)
      const n = await F(() => [window.__writes, window.__titles]);
      ok(n[0] <= 4 && n[1] === 0, `running for 3 s: the time is written ${n[0]} times, and the title bar's words ${n[1]} times`);
    });

    await part('Screen readers', async () => {
      const listen = () => F(() => { window.__said = []; const s = document.getElementById('said'); new MutationObserver(() => { const t = s.textContent.trim(); if (t) window.__said.push(t); }).observe(s, { childList: true, characterData: true, subtree: true }); });
      const a = await F(() => { const s = document.getElementById('said') || document.createElement('i'); return [s.getAttribute('role'), s.getAttribute('aria-live'), s.getAttribute('aria-atomic'), document.getElementById('display').getAttribute('role')].join(); });
      ok(a === 'status,polite,true,timer', `#said is a polite status, read whole, and the time has role timer (${a})`);
      // Opening says nothing, even running.
      const r = run(200000);
      await F(d => Board21.save(d), r);
      await page.evaluate(k => window.__board21.state.wins.get(k).reload(), ik); await connected(ik); await page.waitForTimeout(1500);   // (it would say something by now)
      ok(await F(() => (document.getElementById('said') || {}).textContent) === '', 'opening a running Timer says nothing');
      // Each change once: Paused, Running, Almost done as the warning starts, and Time's up! at the end.
      const sequence = async (w, from) => {
        await listen();
        await ttFrame(page, ik).locator('#go').click(); await page.waitForTimeout(400);
        await ttFrame(page, ik).locator('#go').click(); await page.waitForTimeout(400);
        await put(run(61200));
        await eventually(() => F(a => window.__said[window.__said.length - 1] === a, w.t('almost')), 3000);
        await put({ duration: M5, remaining: M5, endsAt: Date.now() + 800 });
        await eventually(() => F(() => document.body.classList.contains('done')), 3000);
        await page.waitForTimeout(2200);   // (two ticks more: a word said every second would show)
        const said = await F(() => window.__said);
        const want = (from === 'run' ? ['paused', 'running', 'almost', 'timesUp'] : ['running', 'paused', 'running', 'almost', 'timesUp']).map(x => w.t(x));
        return { said, want, ok: JSON.stringify(said) === JSON.stringify(want) };
      };
      let s = await sequence(W.en, 'run');
      ok(s.ok, `then each change once, never every second: ${s.said.join(' | ')} (want ${s.want.join(' | ')})`);
      ok(await setLanguage(page, ik, 'es'), '(the window in Español)');
      await page.waitForTimeout(1200);   // (it would say something by now)
      ok(await F(() => document.getElementById('said').textContent) === '', 'opening it again in Español says nothing');
      s = await sequence(W.es, 'up');
      ok(s.ok, `in Español: ${s.said.join(' | ')} (want ${s.want.join(' | ')})`);
      ok(await setLanguage(page, ik, 'en'), '(back in English)');
    });

    await part('Focus', async () => {
      await show('set');
      await ttFrame(page, ik).locator('#go').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      const a = await F(() => [document.activeElement.id, document.getElementById('go').getAttribute('aria-label')]);
      await ttFrame(page, ik).locator('#reset').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      const b = await F(() => [document.activeElement.id, document.getElementById('reset').getAttribute('aria-disabled')]);
      ok(a[0] === 'go' && a[1] === W.en.t('b21.pause') && b[0] === 'reset' && b[1] === 'true', `the main button keeps the keyboard focus from Start to Pause, and Reset keeps it as it greys (${a}; ${b})`);
    });

    await part('Keys', async () => {
      const T2 = await addWin(page, 'timer'); await connected(T2);
      await size([520, 360]);
      await page.evaluate(([a, b]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(a, { x: v.x + 300, y: v.y + 300, w: 520, h: 400 }); B.setRect(b, { x: v.x + 900, y: v.y + 300, w: 520, h: 400 }); }, [ik, T2]);
      await page.waitForTimeout(400);
      await show('set'); await show('set', T2);
      await ttFrame(page, ik).locator('#display').click(); await page.waitForTimeout(200);
      const t = async (k = ik) => (await look(k)).time, key = async (k, o) => { await page.keyboard.press(k); await page.waitForTimeout(o || 250); };
      const s0 = await t(T2), got = [];
      await key('Space'); const s1 = await saved();
      got.push(!!s1 && typeof s1.endsAt === 'number');
      await key('Space'); const s2 = await saved();
      got.push(!!s2 && s2.endsAt === null && s2.remaining > 0 && s2.remaining < M5);
      await key('ArrowUp'); const s3 = await saved();
      got.push(!!s3 && s3.remaining === s2.remaining + 60000);
      await key('ArrowDown'); const s4 = await saved();
      got.push(!!s4 && s4.remaining === s2.remaining);
      await put(paused(50000)); await page.waitForTimeout(250);
      await key('ArrowDown'); got.push(await t() === '0:50');
      await key('KeyR'); got.push(await t() === '5:00' && ((await saved()) || {}).endsAt === null);
      ok(got.every(Boolean), `Timer 1 chosen: Space runs, Space pauses, ↑ adds 60 s, ↓ takes 60 s, ↓ with 0:50 left does nothing, and R resets (${got})`);
      ok(await t(T2) === s0 && s0 === '5:00', `Timer 2 beside it doesn't change (${await t(T2)})`);
      await page.keyboard.down('Alt'); await key('ArrowUp'); await page.keyboard.up('Alt');
      const alt = await t();
      await page.keyboard.down('ArrowUp'); await page.waitForTimeout(100); await page.keyboard.down('ArrowUp'); await page.keyboard.down('ArrowUp'); await page.keyboard.up('ArrowUp'); await page.waitForTimeout(300);
      ok(alt === '5:00' && await t() === '6:00', `Alt+↑ changes nothing, and a held ↑ adds one minute, not one for each repeat (${alt}, ${await t()})`);
      await show('set');
      await ttFrame(page, ik).locator('#plus').focus();
      await page.keyboard.down('Enter'); await page.waitForTimeout(100); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter'); await page.waitForTimeout(300);
      const held = await t();
      await show('set');
      await ttFrame(page, ik).locator('#go').focus(); await key('Control+Space');
      const ctrl = await saved();
      ok(held === '6:00' && !!ctrl && ctrl.endsAt === null, `Enter held on a focused +1:00 adds one minute, and Ctrl+Space on a focused Start does nothing (${held}, ${JSON.stringify(ctrl)})`);
      await put(paused(120000)); await page.waitForTimeout(250);
      await ttFrame(page, ik).locator('#reset').focus(); await key('Space');
      const s5 = await saved();
      ok(await t() === '5:00' && !!s5 && s5.endsAt === null && s5.remaining === s5.duration, `with Reset focused at 2:00 paused, Space resets once and doesn't start (${await t()}, ${JSON.stringify(s5)})`);
      await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), T2); await page.waitForTimeout(300);
    });

    // Every size, every language, set, running in the warning, and paused. The buttons' boxes and words, the type sizes,
    // the chips, and the corners are read from the same looks.
    const boxes = {}, goWords = {}, chipLooks = {};
    await part('Sizes and languages', async () => {
      for (const lang of ['en', 'es', 'ru', 'uk']) {
        if (lang !== 'en') ok(await setLanguage(page, ik, lang), `(the window in ${lang})`);
        const bad = [];
        for (const s of SIZES) {
          await size(s);
          for (const st of ['set', 'warn', 'paused']) {
            await show(st);
            const L = await look();
            bad.push(...faults(L).map(x => `${sizeName(s)}, ${st}: ${x}`));
            boxes[`${lang} ${sizeName(s)} ${st}`] = btnBoxes(L);
            goWords[`${lang} ${sizeName(s)} ${st}`] = L.goWord;
            if (st === 'set') chipLooks[`${lang} ${sizeName(s)}`] = L;
          }
        }
        ok(!bad.length, `${lang}: every button and chip 48 × 48 or more, no text under 14 px, nothing outside the window, nothing within 4 screen px of another part, nothing cut, and no sideways scroll, at 300 × 240, 520 × 360, and filling the board${bad.length ? ': ' + bad.join(' | ') : ''}`);
      }
      ok(await setLanguage(page, ik, 'en'), '(back in English)');
      const moved = [], bare = [];
      for (const lang of ['en', 'ru']) for (const s of SIZES.slice(0, 2)) {
        const ref = boxes[`${lang} ${sizeName(s)} set`];
        for (const st of ['warn', 'paused']) {
          const b = boxes[`${lang} ${sizeName(s)} ${st}`];
          for (const id of ['reset', 'go', 'plus']) if (!ref[id] || !b[id] || ['x', 'y', 'w', 'h'].some(q => Math.abs(ref[id][q] - b[id][q]) > 1)) moved.push(`${lang} ${sizeName(s)} ${st}: ${id}`);
        }
      }
      ok(!moved.length, `Reset, the main button, and +1:00 keep their boxes across Start, Pause, and Resume, at 300 × 240 and 520 × 360, in English and Русский${moved.length ? ': ' + moved.join(', ') : ''}`);
      for (const lang of ['en', 'es', 'ru', 'uk']) for (const s of SIZES.slice(0, 2)) for (const st of ['set', 'warn', 'paused']) if (!goWords[`${lang} ${sizeName(s)} ${st}`]) bare.push(`${lang} ${sizeName(s)} ${st}`);
      ok(!bare.length, `the main button shows its word set, running, and paused, at 300 × 240 and 520 × 360, in all four languages${bare.length ? ': icon alone ' + bare.join(', ') : ''}`);
      const en = chipLooks['en 520 × 360'], small = chipLooks['en 300 × 240'], N = [1, 2, 3, 5, 10, 15];
      const words = N.map(n => W.en.t('chip.min', { n })), names = N.map(n => W.en.t('chip.label', { n }));
      const allWords = small.chips.every(c => words.includes(c)), allNumbers = small.chips.every(c => /^\d+$/.test(c));
      const has = n => small.chips.includes(String(n)) || small.chips.includes(W.en.t('chip.min', { n }));
      ok(JSON.stringify(en.chips) === JSON.stringify(words) && (allWords || allNumbers) && has(1) && has(5) && JSON.stringify(small.names) === JSON.stringify(names),
        `English: 1m to 15m at 520 × 360; at 300 × 240 all words or all numbers, with 1 and 5, and each named "N minutes" (${en.chips.join(' ')}; ${small.chips.join(' ')})`);
      // Spanish and Russian need more room beside the dial pad: 15 steps aside before the words give way to bare numbers.
      const kept = ['es', 'ru'].map(lang => {
        const L = chipLooks[`${lang} 520 × 360`], want = [1, 2, 3, 5, 10].map(n => W[lang].t('chip.min', { n })), type = L.parts.some(([n]) => n === 'chip type');
        const good = JSON.stringify(L.chips) === JSON.stringify(want) && type && !L.cut.length;
        return `${lang}: ${L.chips.join(' ')}${type ? ' ⌨' : ''}${L.cut.length ? ', cut: ' + L.cut.join('; ') : ''}${good ? '' : ' ✗'}`;
      });
      ok(!kept.some(x => x.endsWith('✗')), `Español and Русский at 520 × 360: the presets keep their words beside ⌨, with 15 stepping aside, and nothing cut (${kept.join(' | ')})`);
    });

    await part('Type sizes', async () => {
      const floor = { '300 × 240': 60, '520 × 360': 100, 'filling the board': 400 }, got = [];
      for (const s of SIZES) {
        await size(s); await show('run');
        const L = await look(), px = L.timeSize * L.k, top = Math.max(...L.sizes.filter(([n]) => n !== 'display').map(([, v]) => v));
        got.push(`${sizeName(s)}: ${Math.round(px)} px${px >= floor[sizeName(s)] && top <= L.timeSize ? '' : ' ✗'}`);
      }
      ok(!got.some(x => x.endsWith('✗')), `running, the time's type is at least 60 screen px at 300 × 240, 100 at 520 × 360, and 400 filling the board, and nothing in the window is bigger (${got.join(', ')})`);
    });

    await part('Corners', async () => {
      const screen = L => L.parts.concat([['bar', L.bar]], L.sign ? [['sign', L.sign]] : []).map(([n, b]) => [n, { x: L.fr.x + b.x * L.k, y: L.fr.y + b.y * L.k, w: b.w * L.k, h: b.h * L.k }]);
      const boxesOf = sel => page.evaluate(sel => Array.from(document.querySelectorAll(sel), e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x: r.left, y: r.top, w: r.width, h: r.height })), sel);
      const under = async sel => {
        const c = await boxesOf(sel), hits = [];
        for (const st of ['set', 'run', 'paused']) { await show(st); for (const [n, b] of screen(await look())) if (c.some(y => meets(b, y))) hits.push(`${st}: ${n}`); }
        return { c: c.length, hits };
      };
      await size(null);
      const low = await under('.picker-btn:not([hidden]), .corner-clock:not([hidden])');
      ok(low.c >= 3 && !low.hits.length, `filling the board with the corner clock on: nothing under ▦ or the clock (${low.c} buttons${low.hits.length ? ': ' + low.hits.join(', ') : ''})`);
      await lockBoard(page, 'widgets');
      const pads = await under('.lock-pad:not([hidden]), .picker-btn:not([hidden]), .corner-clock:not([hidden])');
      ok(pads.c >= 4 && !pads.hits.length, `locked with Widgets still work: nothing under the padlocks, ▦, or the clock (${pads.c}${pads.hits.length ? ': ' + pads.hits.join(', ') : ''})`);
      await unlockBoard(page);
      await size([520, 360]);
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Timer: one tile, several side by side, and a saved 21Timer window becomes a Timer', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const fromTile = async p => { await p.click('.picker-btn.left'); await p.click('#panel [data-widget="timer"]'); await p.waitForTimeout(700); };
    const rects = p => p.evaluate(() => Array.from(window.__board21.state.insts.entries()).filter(([k, i]) => k.startsWith('timer:') && i.open).map(([k, i]) => Object.assign({ k }, i.rect)));
    const overlapping = list => list.some((a, i) => list.some((b, j) => j > i && meets(a, b)));
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.route(/^https?:\/\/([^/]*\.)?ccsd21\.org(:\d+)?\//, r => r.abort());   // (never the district's own sites)
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);

    await part('One tile, four side by side', async () => {
      await page.click('.picker-btn.left'); await page.waitForTimeout(250);
      const tiles = await page.evaluate(() => Array.from(document.querySelectorAll('#panel .widget-tile'), t => [t.dataset.widget || '', t.textContent.trim()]));
      ok(tiles.filter(([id]) => id === 'timer').length === 1 && tiles.filter(([, n]) => n === 'Timer').length === 1 && !tiles.some(([id, n]) => id === '21timer' || n === '21Timer'),
        `the Widget Picker has one Timer tile and no 21Timer (${tiles.map(t => t[1]).join(', ')})`);
      await page.keyboard.press('Escape');
      for (let i = 0; i < 4; i++) await fromTile(page);
      const r = await rects(page);
      ok(r.length === 4 && r.every(x => x.w === 520 && x.h === 400) && !overlapping(r), `on a Chromebook board, four Timers from the tile open at 520 × 360, none overlapping (${r.map(x => `${x.k} ${x.w} × ${x.h - 40} at ${Math.round(x.x)}, ${Math.round(x.y)}`).join('; ')})`);
      const fit = await page.evaluate(() => { const B = window.__board21; B.setRect('timer:1', Object.assign({}, B.state.insts.get('timer:1').rect, { w: 200, h: 150 })); const d = B.state.wins.get('timer:1').disp; return [d.w, d.h - 40]; });
      ok(fit.join() === '300,240', `a Timer won't go smaller than 300 × 240 (${fit.join(' × ')})`);
    });

    await part('Two on the panel', async () => {
      const c2 = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
      const p2 = await c2.newPage(); p2.on('pageerror', e => errors.push('panel: ' + e.message));
      await p2.goto(BASE); await boardUp(p2);
      await p2.evaluate(() => window.__board21.setBoardScale(2)); await p2.waitForTimeout(400);
      await fromTile(p2); await fromTile(p2);
      const r = await rects(p2), v = await p2.evaluate(() => window.__board21.boundsRect());
      const [a, b] = r.sort((x, y) => x.k < y.k ? -1 : 1);
      const whole = x => x.x >= v.x - 0.5 && x.y >= v.y - 0.5 && x.x + x.w <= v.x + v.w + 0.5 && x.y + x.h <= v.y + v.h + 0.5;
      ok(r.length === 2 && r.every(x => x.w <= v.w / 2) && !meets(a, b) && (b.x >= a.x + a.w || b.x + b.w <= a.x) && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0 && r.every(whole),
        `on the panel, two Timers from the tile: each at most half the board wide, the second beside the first, no overlap, both whole on the board (${r.map(x => `${Math.round(x.w)} × ${Math.round(x.h)} at ${Math.round(x.x)}, ${Math.round(x.y)}`).join('; ')} on ${v.w} × ${v.h})`);
      await c2.close();
    });

    // Records as an older release saved them, put in before the board starts again.
    const b1 = await page.evaluate(() => window.__board21.state.boardId);
    await page.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await page.waitForTimeout(800);
    const b2 = await page.evaluate(() => window.__board21.state.boardId);
    await page.evaluate(b => window.__board21.pages.go(b), b1); await page.waitForTimeout(800);
    const C1 = 1794460416170, C2 = 1794460417170;
    const rec = (key, value) => ({ key, type: key.split(':')[0], rev: Date.now(), updatedAt: Date.now(), by: 'older', value });
    await page.goto(BASE + 'sw.js');   // (the board closed, so nothing of it writes meanwhile)
    await page.evaluate(([b, recs]) => new Promise((res, rej) => {
      const o = indexedDB.open('21Board');
      o.onerror = () => rej(o.error);
      o.onsuccess = () => {
        const t = o.result.transaction('records', 'readwrite'), s = t.objectStore('records');
        for (const k of ['timer:1', 'timer:2', 'timer:3', 'timer:4']) for (const kind of ['inst', 'data', 'conf']) s.delete(`${kind}:${b}:${k}`);
        for (const r of recs) s.put(r);
        t.oncomplete = () => { o.result.close(); res(); }; t.onerror = () => rej(t.error);
      };
    }), [b1, [
      rec(`inst:${b1}:21timer:1`, { widgetId: '21timer', n: 1, open: true, rect: { x: 1300, y: 600, w: 420, h: 330 }, z: 9, maximized: false, createdAt: C1, wid: `21timer@${C1}`, copyOf: { wid: 'x@1', from: 'abc', name: 'the laptop', at: 1 } }),
      rec(`data:${b1}:21timer:1`, { from: '21Timer' }), rec(`conf:${b1}:21timer:1`, { sound: 'bell' }),
      rec(`inst:${b1}:timer:1`, { widgetId: 'timer', n: 1, open: true, rect: { x: 100, y: 100, w: 380, h: 300 }, z: 2, maximized: false, createdAt: 1, wid: 'timer@1' }),
      rec(`inst:${b1}:timer:2`, { widgetId: 'timer', n: 2, open: true, rect: { x: 600, y: 100, w: 240, h: 210 }, z: 3, maximized: false, createdAt: 2, wid: 'timer@2' }),
      rec(`inst:${b2}:21timer:1`, { widgetId: '21timer', n: 1, open: false, rect: { x: 200, y: 200, w: 400, h: 340 }, z: 1, maximized: false, createdAt: C2, wid: `21timer@${C2}` })
    ]]);
    await page.goto(BASE); await boardUp(page);

    await part('Saved 21Timer windows', async () => {
      const recs = await page.evaluate(async () => Object.fromEntries((await window.__board21.store.getAll()).map(r => [r.key, r.value])));
      const t3 = recs[`inst:${b1}:timer:3`], p2 = recs[`inst:${b2}:timer:1`];
      ok(!!t3 && t3.open && t3.wid === `timer@${C1}.21timer` && JSON.stringify(t3.rect) === JSON.stringify({ x: 1300, y: 600, w: 420, h: 330 }) && t3.z === 9 && !t3.copyOf && !recs[`data:${b1}:timer:3`] && !recs[`conf:${b1}:timer:3`] &&
        !!p2 && !p2.open && p2.wid === `timer@${C2}.21timer` && !Object.keys(recs).some(k => k.includes(':21timer:')),
        `after the start, a Timer in each 21Timer's place, open and closed as they were, with its wid made by the rule, and no 21timer record left on any page (${JSON.stringify([t3, p2, Object.keys(recs).filter(k => /timer/.test(k))])})`);
      await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('timer:3'); return !!w && w.connected; }));
      await page.waitForTimeout(500);
      ok(await ttIn(page, 'timer:3', () => document.getElementById('display').textContent) === '5:00', 'the converted Timer shows 5:00');
      const d = await page.evaluate(() => ['timer:1', 'timer:2'].map(k => { const x = window.__board21.state.wins.get(k).disp; return `${x.w} × ${x.h - 40}`; }));
      ok(d.join() === '380 × 260,300 × 240', `a board saved with a 380 × 260 Timer opens it at 380 × 260, and one saved at 240 × 170 at 300 × 240 (${d.join(', ')})`);
    });

    await part('Follow timers', async () => {
      const L = await addWin(page, 'traffic-light');
      await eventually(() => page.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, L));
      await ttChoose(page, L, 'follow');
      const s = { duration: 300000, remaining: 300000, endsAt: Date.now() + 200000 };
      await page.evaluate(async s => { const w = window.__board21.state.wins.get('timer:3'); await w.iframe.contentWindow.Board21.save(s); w.post('data', { data: s, reason: 'remote' }); }, s);
      ok(await eventually(() => ttIn(page, L, () => { const l = document.querySelector('.lamp.on'); return !!l && l.dataset.c === 'green'; }), 4000), 'a Traffic Light on Follow timers follows the converted Timer when it runs: green');
      await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), L);
    });

    const T21 = (o = {}) => Object.assign({ widgetId: '21timer', instance: 1, open: true, maximized: false, z: 20, rect: { x: 1500, y: 700, w: 420, h: 330 }, config: null, data: null, createdAt: C1 + 5, wid: `21timer@${C1 + 5}` }, o);
    await part('A file', async () => {
      const file = await page.evaluate(() => window.__board21.buildExport('full'));
      file.instances.push(T21());
      await page.evaluate(f => window.__board21.applyImport(f, 'replace'), file);   // (it answers once the page is rebuilt)
      let insts = await page.evaluate(() => Array.from(window.__board21.state.insts.values()));
      const t = insts.find(i => i.wid === `timer@${C1 + 5}.21timer`);
      ok(!!t && t.widgetId === 'timer' && Math.abs(t.rect.x - 1500) <= 1 && Math.abs(t.rect.y - 700) <= 1 && !insts.some(i => i.widgetId === '21timer'), `Replace this page with a file holding a 21Timer: a Timer in its place, with that wid (${JSON.stringify(t)})`);
      const n0 = insts.filter(i => i.widgetId === 'timer').length;
      await page.evaluate(f => window.__board21.applyImport(f, 'add'), { format: '21board', formatVersion: 1, kind: 'full', viewport: file.viewport, board: file.board, instances: [T21({ rect: { x: 100, y: 100, w: 420, h: 330 } })] });
      insts = await page.evaluate(() => Array.from(window.__board21.state.insts.values()));
      const ts = insts.filter(i => i.widgetId === 'timer');
      ok(ts.length === n0 + 1 && new Set(ts.map(i => i.wid)).size === ts.length && !insts.some(i => i.widgetId === '21timer'), `Add to this page adds a Timer beside what's there, with a new wid (${ts.map(i => i.wid).join(', ')})`);
    });

    await part('Board history', async () => {
      const exp = await page.evaluate(() => window.__board21.buildExport('full'));
      exp.instances = exp.instances.filter(i => i.widgetId !== 'timer').concat([T21({ wid: '21timer@42', createdAt: 42 })]);
      await page.evaluate(exp => window.__board21.history.restore({ exp }), exp);
      let insts = [];
      const gave = await eventually(async () => { insts = await page.evaluate(() => Array.from(window.__board21.state.insts.values())); return insts.some(i => i.widgetId === 'timer' && i.wid === 'timer@42.21timer') && !insts.some(i => i.widgetId === '21timer'); }, 5000);
      ok(gave, `going back to a Board history version with a 21Timer window gives a Timer (${insts.map(i => i.wid).join(', ')})`);
      // The same version as an older release kept it: its list of windows names the 21Timer.
      const vid = await page.evaluate(async exp => {
        const B = window.__board21, H = B.history, b = B.state.boardId, at = Date.now() - 3600000, id = `${b}:${String(at).padStart(13, '0')}:older`;
        const meta = { v: 1, id, b, at, kind: 'manual', reason: null, label: 'Older', sig: 'older', uid: B.state.board.uid || null, name: B.state.board.name, bytes: 1, photo: null,
          thumb: H.thumbOf(exp), wins: H.winsOf(exp), target: null, beforeBig: false, keepUntil: 0, manual: true, folder: null, tab: 'older' };
        await H.tx(['meta', 'body'], 'readwrite', o => { o.meta.put(meta); o.body.put({ id, exp }); });
        await H.reload(); return id;
      }, exp);
      await openSettings(page);
      await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row');
      await page.locator(`#history .hist-row[data-val="${vid}"]`).click(); await page.waitForSelector('#history-detail.open .inst');
      const rows = await page.$$eval('#history-detail.open .inst', els => els.map(e => [e.querySelector('b').textContent, e.querySelector('.meta span').textContent, e.querySelector('.pill').textContent]));
      ok(rows.some(([n, , s]) => /^Timer( \d+)?$/.test(n) && s !== 'Not on the board now') && !rows.some(([n, x]) => /21timer/i.test(n) || x === 'Widget not installed'),
        `Board history lists the version's 21Timer as a Timer, matched to the one on the board (${rows.map(r => r.join(' · ')).join(' | ')})`);
      for (let k = 0; k < 4 && await page.locator('#settings.open, #history.open, #history-detail.open').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- Time's up and the next morning. Every frame notes each note it plays: its start and stop on the sound's clock,
  // from when it was set, and the wall-clock time it was set (window.__audio, one entry for each AudioContext).
  ['Timer: a calm Time’s up, 10 seconds of sound at first, Start over, one ring at a time, and ready the next morning', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(RING_SPY);
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const M5 = 300000, W = { en: wordsOf('timer', 'en'), uk: wordsOf('timer', 'uk') };
    const B21 = (fn, arg) => page.evaluate(fn, arg);
    const F = (ik, fn, arg) => ttIn(page, ik, fn, arg);
    const connected = ik => eventually(() => B21(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, ik));
    const place = (ik, x, y, w = 520, h = 360) => B21(([k, x, y, w, h]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + x, y: v.y + y, w, h: h + 40 }); }, [ik, x, y, w, h]);
    const ending = (ik, ms) => ttPut(page, ik, { duration: M5, remaining: M5, endsAt: Date.now() + ms });   // (as another tab starts it)
    const up = ik => eventually(() => F(ik, () => document.body.classList.contains('done')), 6000);
    const ringing = ik => F(ik, () => (typeof alarm === 'undefined' || !alarm ? null : { more: !!alarm.more }));
    const tap = async ik => { await ttFrame(page, ik).locator('#display').click(); await page.waitForTimeout(150); };   // (the window can make sound once tapped)
    const z = ik => B21(k => { const S = window.__board21.state, i = S.insts.get(k); return { z: i.z, top: Math.max(...Array.from(S.insts.values()).filter(x => x.open).map(x => x.z)), focused: S.focused }; }, ik);
    const notesSince = (ik, t0) => F(ik, t0 => (window.__audio || []).flatMap(r => r.notes).filter(n => n.wall >= t0), t0);
    const closeAll = () => B21(async () => { const B = window.__board21; for (const k of Array.from(B.state.insts.keys())) await B.closeWin(k, { quiet: true }); });
    const T1 = await addWin(page, 'timer'); await connected(T1); await place(T1, 60, 40);

    await part('Time’s up, calm and in the window’s language', async () => {
      await tap(T1);
      await ending(T1, 800);
      await up(T1);
      const was = await B21(k => document.querySelector(`.win[data-ikey="${k}"]`).classList.contains('attention'), T1);
      const look = () => F(T1, () => {
        const b = document.body, cs = getComputedStyle(b), probe = document.createElement('i'); probe.style.color = 'var(--b21-bg)'; b.appendChild(probe);
        const bg = getComputedStyle(probe).color; probe.remove();
        const go = document.getElementById('go'), d = document.getElementById('display'), g = document.createRange(); g.selectNodeContents(d); const r = g.getBoundingClientRect();
        return { text: d.textContent.trim(), bg: cs.backgroundColor, want: bg, anims: document.getAnimations().filter(a => a.playState === 'running' && a.animationName).map(a => a.animationName),
          go: go.textContent.trim(), icon: !!go.querySelector('svg'), goW: go.getBoundingClientRect().width, size: parseFloat(getComputedStyle(d.querySelector('span') || d).fontSize),
          cut: Board21.__audit().cut, inside: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5, label: go.getAttribute('aria-label') };
      });
      const title = await ttTitle(page, T1), L = await look();
      ok(L.text === W.en.t('timesUp') && L.bg === L.want && !L.anims.length && was && title === W.en.table.board['title.timesUp'].en,
        `Time’s up! takes the time’s place, the window keeps the board’s colors, nothing flashes, and the title bar pulses and reads Time’s up (${JSON.stringify([L.text, L.bg, L.want, L.anims, was, title])})`);
      // At the smallest, the usual, and filling the board, in English and Українська: the words whole, Start over or its
      // icon alone in the main button, as wide as it is for Start.
      const bad = [];
      for (const lang of ['en', 'uk']) {
        if (lang !== 'en') ok(await setLanguage(page, T1, lang), '(the window in Українська)');
        for (const s of [[300, 240], [520, 360], null]) {
          if (s) { await B21(k => window.__board21.setMaximized(k, false), T1); await place(T1, 60, 40, s[0], s[1]); } else await B21(k => window.__board21.setMaximized(k, true), T1);
          await page.waitForTimeout(400);
          await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null }); await page.waitForTimeout(300);
          const set = await look();
          await ttPut(page, T1, { duration: M5, remaining: 0, endsAt: null, endedAt: Date.now() }); await page.waitForTimeout(300);
          const u = await look(), at = `${lang} ${s ? s.join(' × ') : 'filling the board'}`;
          if (u.text !== W[lang].t('timesUp')) bad.push(`${at}: “${u.text}”`);
          if (u.cut.length || !u.inside || u.size < 14) bad.push(`${at}: cut ${u.cut.join('; ')}, inside ${u.inside}, ${u.size} px`);
          if (!(u.go === W[lang].t('startOver') && !u.icon) && !(u.go === '' && u.icon)) bad.push(`${at}: the main button “${u.go}”${u.icon ? ' with an icon' : ''}`);
          if (u.label !== W[lang].t('startOver') || Math.abs(u.goW - set.goW) > 1) bad.push(`${at}: named ${u.label}, ${u.goW} px wide, ${set.goW} for Start`);
        }
      }
      ok(!bad.length, `at 300 × 240, 520 × 360, and filling the board, in English and Українська: Time’s up! whole, at 14 px or more, and Start over, or its icon alone, as wide as Start${bad.length ? ': ' + bad.join(' | ') : ''}`);
      ok(await setLanguage(page, T1, 'en'), '(back in English)');
      await B21(k => window.__board21.setMaximized(k, false), T1); await place(T1, 60, 40);
    });

    await part('10 seconds of sound at first', async () => {
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null }); await tap(T1);
      const t0 = Date.now(), end = t0 + 1500;
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: end });
      await up(T1); await page.waitForTimeout(800);
      const n = (await notesSince(T1, t0)).map(x => ({ s: (x.wall - end) / 1000 + x.s, e: (x.wall - end) / 1000 + x.e }));
      const first = Math.min(...n.map(x => x.s)), last = Math.max(...n.map(x => x.e)), late = Math.max(...n.map(x => x.s));
      ok(n.length > 3 && Math.abs(first) < 0.8 && late > 7 && last <= 10.5 && await F(T1, () => document.getElementById('display').textContent.trim()) === W.en.t('timesUp'),
        `at the end, with no ring length saved, the sound rings again and again for 10 seconds, then stops, and Time’s up! stays (${n.length} notes from ${first.toFixed(1)} s to ${last.toFixed(1)} s)`);
    });

    const T2 = await addWin(page, 'timer'); await connected(T2); await place(T2, 640, 40);
    await part('One ring at a time', async () => {
      for (const k of [T1, T2]) { await ttPut(page, k, { duration: M5, remaining: M5, endsAt: null }); await tap(k); }
      const t0 = Date.now();
      await ending(T1, 1200); await ending(T2, 2600);
      await up(T2); await page.waitForTimeout(700);
      const r1 = await ringing(T1), r2 = await ringing(T2), rang = (await notesSince(T1, t0)).length;
      await page.mouse.click(683, 690);   // (the board, below the windows)
      ok(!!r2 && r2.more && await eventually(async () => !(await ringing(T1)) && !(await ringing(T2)), 2000), 'a tap anywhere on the board stops it');
      // (Another window rings for the very same end, and its id comes after every other: T1 rings once.)
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null }); await tap(T1);
      const end = Date.now() + 1000;
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: end });
      await B21(at => new BroadcastChannel('21Board timer ringing').postMessage({ kind: 'ring', at, id: '~' }), end);
      await up(T1); await page.waitForTimeout(300);
      const tie = await ringing(T1);
      await page.mouse.click(683, 690);
      ok(rang > 0 && (!r1 || !r1.more) && !!r2 && r2.more && !!tie && !tie.more, `two Timers end together: the newer rings on, and the other rang once, and for the same end, the one with the later id rings on (${JSON.stringify([rang, r1, r2, tie])})`);
      for (const k of [T1, T2]) { await ttPut(page, k, { duration: M5, remaining: M5, endsAt: null }); await tap(k); }
      await ttFrame(page, T2).locator('#go').click(); await page.waitForTimeout(300);   // (T2 runs, started there: its sound is ready)
      await ending(T1, 1000); await up(T1); await page.waitForTimeout(300);
      const before = await ringing(T1), other = await F(T2, () => phase() + ' ' + (audio && audio.state));
      await ttFrame(page, T2).locator('#display').click();
      ok(!!before && before.more && other === 'run running' && await eventually(async () => !(await ringing(T1)), 2000), `and so does a tap in another window, a running Timer’s too (${JSON.stringify([before, other])})`);
      await ttPut(page, T2, { duration: M5, remaining: M5, endsAt: null });
    });

    await part('To the front', async () => {
      const N = await addNote(page, 'Line up quietly.'); await place(N, 100, 80, 520, 360);
      await B21(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') a.blur(); });   // (done typing)
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null });
      await B21(k => window.__board21.focusWin(k), N);
      await ending(T1, 900); await up(T1); await page.waitForTimeout(300);
      const a = await z(T1);
      await B21(k => window.__board21.focusWin(k), N);
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null });
      await page.click(`.win[data-ikey="${N}"] .win-label`); await page.waitForSelector('#menu.open');
      await ending(T1, 900); await up(T1); await page.waitForTimeout(300);
      const b = await z(T1), menu = await page.locator('#menu.open').count();
      await page.keyboard.press('Escape');
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null });
      await page.frameLocator(`.win[data-ikey="${N}"] iframe`).locator('#view').click().catch(() => {});
      await page.frameLocator(`.win[data-ikey="${N}"] iframe`).locator('#t').click();
      await ending(T1, 900); await up(T1); await page.waitForTimeout(300);
      const c = await z(T1), keys = await B21(k => { const a = document.activeElement, f = document.querySelector(`.win[data-ikey="${k}"] iframe`); return a === f && f.contentDocument.activeElement.id; }, N);
      ok(a.z === a.top && a.focused === T1 && b.z < b.top && menu === 1 && c.z < c.top && keys === 't',
        `at time’s up the window comes to the front, but not while a menu is open or someone types in another window, and the keyboard stays there (${JSON.stringify([a, b, menu, c, keys])})`);
      await B21(k => window.__board21.closeWin(k, { quiet: true }), N); await page.waitForTimeout(300);
    });

    await part('A new Timer takes the last one’s sound and warning', async () => {
      await page.click(`.win[data-ikey="${T2}"] .win-label`); await page.waitForSelector('#menu.open');
      await page.click('#menu [data-act="sub"][data-sub="sound"]', { timeout: 3000 }); await page.waitForSelector('#menu-sub.open', { timeout: 3000 });
      await page.click('#menu-sub [data-id="sound:off"]', { timeout: 3000 }); await page.waitForTimeout(300);
      ok(await ttChoose(page, T2, 'warn:2'), '(Warning 2m)');
      await page.waitForTimeout(300);
      const T3 = await addWin(page, 'timer'); await connected(T3);
      const c = await B21(k => window.__board21.state.conf.get(k) || null, T3);
      ok(!!c && c.sound === 'off' && c.warn === 2, `a new Timer starts with No sound and a 2-minute warning, as the Timer changed last (${JSON.stringify(c)})`);
      await B21(k => window.__board21.closeWin(k, { quiet: true }), T3); await page.waitForTimeout(300);
    });

    await part('A sound more than a minute late', async () => {
      await ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null }); await page.waitForTimeout(200);
      await ttFrame(page, T1).locator('#chips button[data-min="1"]').click();
      await ttFrame(page, T1).locator('#go').click(); await page.waitForTimeout(300);
      const set = await ringing(T1);
      const t0 = Date.now();
      await ttPut(page, T1, { duration: 60000, remaining: 60000, endsAt: Date.now() - 90000 });   // (the laptop slept through its end)
      await up(T1); await page.waitForTimeout(800);
      const after = await ringing(T1), played = (await notesSince(T1, t0)).length;
      ok(!!set && !after && !played, `a Timer whose end passed 90 seconds ago, as after a laptop slept, shows Time’s up! and doesn’t ring (${JSON.stringify([set, after, played])})`);
    });

    await part('Ready the next morning', async () => {
      const y = new Date(); y.setDate(y.getDate() - 1); y.setHours(15, 10, 0, 0);
      const opened = async content => {
        await F(T1, d => Board21.save(d), content); await page.waitForTimeout(300);
        await B21(k => window.__board21.state.wins.get(k).reload(), T1); await connected(T1); await page.waitForTimeout(900);
        return F(T1, () => ({ time: document.getElementById('display').textContent.trim(), chips: !!document.querySelector('#chips button:not([hidden])') && getComputedStyle(document.getElementById('chips')).display !== 'none', reset: document.getElementById('reset').getAttribute('aria-disabled') }));
      };
      const a = await opened({ duration: M5, remaining: 0, endsAt: null, endedAt: y.getTime() });
      const listed = await B21(k => window.__board21.timers.list().some(t => t.id === k), T1);
      const b = await opened({ duration: M5, remaining: M5, endsAt: y.getTime() });
      // (A laptop that slept through yesterday's end, with the window open: it wakes to the Timer still running.)
      await B21(([k, t]) => { window.__board21.focusWin(t); document.querySelector(`.win[data-ikey="${k}"]`).classList.remove('attention'); }, [T1, T2]);
      await F(T1, at => { state = { duration: 300000, remaining: 300000, endsAt: at }; }, y.getTime());
      await page.waitForTimeout(600);
      const woke = { time: await F(T1, () => document.getElementById('display').textContent.trim()), pulse: await B21(k => document.querySelector(`.win[data-ikey="${k}"]`).classList.contains('attention'), T1), focused: (await z(T1)).focused };
      ok(a.time === '5:00' && a.chips && a.reset === 'true' && !listed && b.time === '5:00' && b.chips && woke.time === '5:00' && !woke.pulse && woke.focused === T2,
        `a Timer at Time’s up since yesterday, or left running past yesterday’s end, opens ready at 5:00, and the Traffic Light leaves it out. Left open overnight, it wakes ready, with no pulse, and stays behind (${JSON.stringify([a, listed, b, woke])})`);
      await F(T1, d => Board21.save(d), { duration: M5, remaining: 0, endsAt: null, endedAt: Date.now() - 5000 }); await page.waitForTimeout(300);
      await B21(k => window.__board21.closeWin(k, { quiet: true }), T1); await page.waitForTimeout(400);
      await page.click('.picker-btn.left'); await page.click('#panel [data-widget="timer"]'); await page.waitForTimeout(900);
      await connected(T1);
      const c = await F(T1, () => document.getElementById('display').textContent.trim());
      const wid = (await B21(() => window.__board21.pins.make([{ widgetId: 'timer', name: 'Clean up', data: { duration: 120000, remaining: 0, endsAt: null, endedAt: Date.now() - 5000 } }])))[0];
      const P = await B21(w => window.__board21.pins.open(w), wid); await connected(P); await page.waitForTimeout(600);
      const d = await F(P, () => document.getElementById('display').textContent.trim());
      ok(c === '5:00' && d === '2:00', `a Timer closed at Time’s up opens ready from the Widget Picker, from its tile or a pin’s (${c}, ${d})`);
    });
    await closeAll();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- How long the sound rings: Rings for, under Sound, in the Timer and the Task Timer.
  ['Timer and Task Timer: Rings for under Sound (Once, 10 seconds, or 30 seconds), greyed under No sound, changed while running, a new Timer, and the flyout at every Size', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(RING_SPY);
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const part = async (name, fn) => { try { await shut(); await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };   // (each part starts with no menu open)
    const B21 = (fn, arg) => page.evaluate(fn, arg);
    const place = (ik, x, y, w, h) => B21(([k, x, y, w, h]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + x, y: v.y + y, w, h: h + 40 }); }, [ik, x, y, w, h]);
    const conf = ik => B21(k => window.__board21.state.conf.get(k) || null, ik);
    // The notes played or set since t0, in seconds from end (a wall-clock time): how many, the first's start, the last
    // start, and the last stop.
    const heardFrom = async (ik, t0, end) => {
      const n = (await ttIn(page, ik, t0 => (window.__audio || []).flatMap(r => r.notes).filter(n => n.wall >= t0), t0)).map(x => ({ s: (x.wall - end) / 1000 + x.s, e: (x.wall - end) / 1000 + x.e }));
      return { n: n.length, first: n.length ? +Math.min(...n.map(x => x.s)).toFixed(2) : null, late: n.length ? +Math.max(...n.map(x => x.s)).toFixed(2) : null, last: n.length ? +Math.max(...n.map(x => x.e)).toFixed(2) : null };
    };
    const tap = async ik => { await ttFrame(page, ik).locator(ik.startsWith('timer') ? '#display' : '#clock-task-time').click({ force: true }); await page.waitForTimeout(150); };   // (a window can make sound once tapped)
    // The Sound flyout as the board draws it, opened if it isn't: — a line, # a heading, ✓ a check, (off) a greyed row.
    const flyout = async ik => {
      if (!await page.locator('#menu-sub.open').count()) {
        await page.click(`.win[data-ikey="${ik}"] .win-label`); await page.waitForSelector('#menu.open');
        await page.click('#menu [data-act="sub"][data-sub="sound"]'); await page.waitForSelector('#menu-sub.open');
      }
      await page.waitForTimeout(250);
      return B21(() => Array.from(document.querySelectorAll('#menu-sub .menu-sep, #menu-sub .menu-heading, #menu-sub .menu-item'), e => e.classList.contains('menu-sep') ? '—'
        : e.classList.contains('menu-heading') ? '# ' + e.textContent.trim() : (e.getAttribute('aria-checked') === 'true' ? '✓ ' : '') + e.querySelector('.label').textContent.trim() + (e.getAttribute('aria-disabled') === 'true' ? ' (off)' : '')).join(' | '));
    };
    const pick = async (ik, id) => { await flyout(ik); await page.click(`#menu-sub [data-id="${id}"]`); await page.waitForTimeout(350); };
    const shut = async () => { for (let i = 0; i < 3 && await page.locator('#menu.open').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); } };
    const subOpen = () => page.locator('#menu-sub.open').count();
    // The flyout as it should read: the sounds, a line, Rings for, and its three rows, greyed under No sound.
    const want = (W, keys, sound, ring) => keys.concat('off').map(k => (k === sound ? '✓ ' : '') + W.ui('sound.' + k)).concat('—', '# ' + W.ui('ring'),
      ...[[0, 'ring.once'], [10, 'ring.ten'], [30, 'ring.thirty']].map(([n, key]) => (n === ring ? '✓ ' : '') + W.ui(key) + (sound === 'off' ? ' (off)' : ''))).join(' | ');
    const M5 = 300000, WT = wordsOf('timer', 'en'), WK = wordsOf('task-timer', 'en');
    const T1 = await addWin(page, 'timer'); await place(T1, 40, 40, 520, 360);
    const TT = await addWin(page, 'task-timer'); await ttUp(page, TT); await place(TT, 640, 40, 560, 420);
    await ttStop(page, TT);   // (time's up waits for Start)
    // Each kind: its sounds, its sound with none saved, how many notes that sound has and when the last one stops, how to
    // get it ready, run it out from another tab, start it here, and when it ends.
    const KINDS = [
      { ik: T1, name: 'the Timer', W: WT, keys: ['beep', 'chime', 'bell', 'marimba', 'gentle', 'alarm'], sound: 'beep', notes: 3, len: 0.98,
        ready: () => ttPut(page, T1, { duration: M5, remaining: M5, endsAt: null }), run: end => ttPut(page, T1, { duration: M5, remaining: M5, endsAt: end }),
        up: () => eventually(() => ttIn(page, T1, () => document.body.classList.contains('done')), 6000), start: () => ttFrame(page, T1).locator('#go').click(), endsAt: async () => ((await ttSaved(page, T1)) || {}).endsAt },
      { ik: TT, name: 'the Task Timer', W: WK, keys: ['chime', 'beep', 'bell', 'marimba', 'gentle', 'alarm'], sound: 'chime', notes: 2, len: 2.05,
        ready: () => ttPut(page, TT, ttPlan()), run: end => ttPut(page, TT, ttRun(0, 0, TT_RWC, { endsAt: end })),
        up: () => eventually(() => ttIn(page, TT, () => state.alarm === true), 6000), start: () => ttFrame(page, TT).locator('#btn-playpause').click(), endsAt: async () => ((await ttSaved(page, TT)) || {}).endsAt }];
    // One time's up, 1.5 s away, as another tab starts it: the notes it plays.
    const ringOut = async k => {
      await k.ready(); await page.waitForTimeout(200); await tap(k.ik);
      const t0 = Date.now(), end = t0 + 1500;
      await k.run(end); await k.up(); await page.waitForTimeout(800);
      const h = await heardFrom(k.ik, t0, end);
      await k.ready(); await page.waitForTimeout(200);
      return h;
    };

    for (const k of KINDS) {
      await part(`${k.name}: the rows, and Once`, async () => {
        const at = await flyout(k.ik);
        ok(at === want(k.W, k.keys, k.sound, 10), `${k.name}: the Sound flyout has its sounds, a line, then Rings for with Once, 10 seconds, and 30 seconds, and 10 seconds is checked with nothing saved (${at})`);
        const t0 = Date.now();
        await pick(k.ik, 'ring:0');
        const after = await flyout(k.ik), c = await conf(k.ik), quiet = await heardFrom(k.ik, t0, t0);
        ok(after === want(k.W, k.keys, k.sound, 0) && await subOpen() === 1 && (c || {}).ring === 0 && quiet.n === 0, `${k.name}: Once is checked, saved as ring: 0, the flyout stays open, and nothing plays (${after}; ${JSON.stringify(c)}; ${quiet.n} notes)`);
        await shut();
        const h = await ringOut(k);
        ok(h.n === k.notes && Math.abs(h.first) < 0.8 && h.last <= k.len + 0.8, `${k.name}: Once plays the sound one time through (${JSON.stringify(h)})`);
      });
      await part(`${k.name}: 30 seconds`, async () => {
        await pick(k.ik, 'ring:30'); await shut();
        const h = await ringOut(k);
        ok(((await conf(k.ik)) || {}).ring === 30 && h.n > 6 && h.late > 25 && h.last <= 30.5, `${k.name}: 30 seconds rings again and again for 30 seconds, then stops (${JSON.stringify(h)})`);
      });
      await part(`${k.name}: greyed under No sound`, async () => {
        await pick(k.ik, 'sound:off');
        const off = await flyout(k.ik);
        await page.click('#menu-sub [data-id="ring:0"]', { force: true }); await page.waitForTimeout(350);   // (greyed: a tap anyway)
        const kept = ((await conf(k.ik)) || {}).ring;
        await pick(k.ik, 'sound:' + k.sound);
        const back = await flyout(k.ik);
        ok(off === want(k.W, k.keys, 'off', 30) && kept === 30 && back === want(k.W, k.keys, k.sound, 30), `${k.name}: under No sound, Rings for’s rows are greyed and a tap does nothing; a sound brings them back (${off} | ring ${kept} | ${back})`);
        await shut();
      });
      await part(`${k.name}: changed while it runs`, async () => {
        await k.ready(); await page.waitForTimeout(200);
        await k.start();
        let end = null;
        for (let i = 0; i < 30 && typeof end !== 'number'; i++) { await page.waitForTimeout(100); end = await k.endsAt(); }
        await page.waitForTimeout(300);
        const t0 = Date.now();
        await pick(k.ik, 'ring:10'); await shut();
        const h = await heardFrom(k.ik, t0, end);
        ok(typeof end === 'number' && h.n > 3 && Math.abs(h.first) < 0.8 && h.late > 7 && h.last <= 10.5, `${k.name}: running, 10 seconds picked: its sound is set again to ring for 10 seconds at the end (${JSON.stringify(h)})`);
        await k.ready(); await page.waitForTimeout(300);
      });
    }

    await part('A new Timer takes the last one’s ring length', async () => {
      await pick(T1, 'ring:30'); await shut();
      const T2 = await addWin(page, 'timer'); await place(T2, 40, 420, 420, 300);
      const c = await conf(T2), rows = await flyout(T2);
      ok((c || {}).ring === 30 && rows === want(WT, KINDS[0].keys, 'beep', 30), `a new Timer starts with 30 seconds, as the Timer changed last (${JSON.stringify(c)}; ${rows})`);
      await shut();
      await B21(k => window.__board21.closeWin(k, { quiet: true }), T2); await page.waitForTimeout(300);
    });

    await part('The flyout fits at every Size', async () => {
      const bad = [];
      for (const [w, h, size] of [[1366, 768, 0.5], [1600, 900, 1], [1366, 768, 2]]) {
        await page.setViewportSize({ width: w, height: h }); await B21(s => window.__board21.setBoardScale(s), size); await page.waitForTimeout(500);
        await place(T1, 40, 40, 420, 300); await page.waitForTimeout(300);
        await flyout(T1);
        const f = await B21(() => {
          const s = document.getElementById('menu-sub'), r = s.getBoundingClientRect();
          const cut = Array.from(s.querySelectorAll('.menu-item .label, .menu-heading')).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.trim());
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight, rows: s.querySelectorAll('.menu-item').length, scrolls: s.scrollHeight > s.clientHeight + 1, cut };
        });
        if (f.rows !== 10 || f.top < -1 || f.bottom > f.vh + 1 || f.left < -1 || f.right > f.vw + 1 || f.scrolls || f.cut.length) bad.push(`${w} × ${h} at ${size * 100}%: ${JSON.stringify(f)}`);
        await shut();
      }
      await page.setViewportSize({ width: 1366, height: 768 }); await B21(() => window.__board21.setBoardScale(1));
      ok(!bad.length, `the Sound flyout’s 10 rows fit on the board, nothing to scroll or cut off, at 1366 × 768 at Size 50% and 200%, and 1600 × 900 at 100%${bad.length ? ': ' + bad.join(' | ') : ''}`);
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Timer: one ring with Board Sync, and a Timer on another page', async (browser) => {
    const { syncDev, linkFolder, deliver, exchange, winList, ikOf, saveData } = T;
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const played = (p, ik) => ttIn(p, ik, () => (window.__audio || []).reduce((n, r) => n + r.notes.length, 0));

    await part('Board Sync rings on the smartboard, else where Start was tapped', async () => {
      const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the desktop', errors);
      for (const d of [A, B]) await d.c.addInitScript(RING_SPY);
      await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
      const tA = await addWin(A.p, 'timer');
      await exchange(A, B);
      const wid = (await winList(A.p)).find(x => x.ikey === tA).wid, tB = await ikOf(B.p, wid);
      const devA = await A.p.evaluate(() => window.__board21.link.dev()), devB = await B.p.evaluate(() => window.__board21.link.dev());
      const told = sb => Promise.all([[A.p, tA], [B.p, tB]].map(([p, ik]) => eventually(() => ttIn(p, ik, sb => { const r = Board21.context.ring; return !!r && !!r.device && r.smartboard === sb; }, sb), 15000))).then(r => r.every(Boolean));
      // Start on the laptop, then its end 12 s away on both devices: what the laptop saved, and the notes each plays.
      const rings = async () => {
        await A.p.frameLocator(`.win[data-ikey="${tA}"] iframe`).locator('#go').click(); await A.p.waitForTimeout(400);
        const s = await ttSaved(A.p, tA);
        await B.p.mouse.click(640, 690);   // (someone has tapped the other device today)
        const n0 = [await played(A.p, tA), await played(B.p, tB)];
        const ends = { duration: 60000, remaining: 60000, endsAt: Date.now() + 12000, startedOn: devA };
        await saveData(A.p, tA, ends); await ttPut(A.p, tA, ends);   // (as the laptop's Timer saves it)
        await exchange(A, B);
        const done = await eventually(() => ttIn(B.p, tB, () => document.body.classList.contains('done')), 20000);
        await B.p.waitForTimeout(1500);   // (both devices have rung by now, or never will)
        return { done, saved: s, notes: [await played(A.p, tA) - n0[0], await played(B.p, tB) - n0[1]] };
      };
      ok(!!tB && await told(null), '(both Timers know there’s no smartboard)');
      const a = await rings();
      ok(a.done && !!a.saved && a.saved.startedOn === devA && a.notes[0] > 0 && a.notes[1] === 0, `with no smartboard, Start on the laptop saves where it was tapped, and it rings on the laptop only (${JSON.stringify(a)})`);
      await B.p.evaluate(() => window.__board21.link.rename('the smartboard')); await exchange(A, B);
      ok(await told(devB), '(the desktop is renamed the smartboard, and both Timers know it)');
      const b = await rings();
      ok(b.done && b.notes[0] === 0 && b.notes[1] > 0, `started on the laptop, it rings on the smartboard only (notes: laptop ${b.notes[0]}, smartboard ${b.notes[1]}${b.done ? '' : ', never Time’s up'})`);
      await A.c.close(); await B.c.close();
    });

    await part('A Timer on another page', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(RING_SPY);
      await ctx.clock.install();   // (time runs as usual, and skips to the end)
      const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page);
      const b1 = await page.evaluate(() => window.__board21.state.boardId);
      await page.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await page.waitForTimeout(800);
      const b2 = await page.evaluate(() => window.__board21.state.boardId);
      await addWin(page, 'timer'); const ik = await addWin(page, 'timer');
      await page.evaluate(([k, c]) => { const B = window.__board21; B.writer.put(`conf:${B.state.boardId}:${k}`, 'conf', c); }, [ik, { sound: 'chime' }]);
      const end = await page.evaluate(() => Date.now() + 6000);
      await saveData(page, ik, { duration: 60000, remaining: 60000, endsAt: end });
      await page.evaluate(b => window.__board21.pages.go(b), b1); await page.waitForTimeout(600);
      await hear(page);
      await ctx.clock.fastForward(Math.max(0, end + 200 - await page.evaluate(() => Date.now())));
      const board = () => page.evaluate(() => (window.__audio || []).reduce((n, r) => n + r.notes.length, 0));
      ok(await eventually(async () => (await heard(page)).includes('Timer 2 · Time’s up'), 8000), `at its end the board says “Timer 2 · Time’s up” (${(await heard(page)).join(' | ')})`);
      if (await eventually(async () => await board() >= 2, 4000)) await page.waitForTimeout(1000);   // (a second ring would come in this time)
      const notes = await board(), btn = page.locator('#toasts .toast', { hasText: 'Timer 2 · Time’s up' }).locator('button', { hasText: 'Go to page' });
      ok(notes === 2 && await btn.count() === 1, `it plays the Timer’s sound once, and the notice has Go to page (${notes} notes)`);
      await page.reload(); await boardUp(page);
      const again = await eventually(() => btn.count().then(n => n === 1), 4000);
      await page.waitForTimeout(1000);   // (a second ring would come in this time)
      ok(again && await board() === 0, `the board loaded again within the minute: the notice comes back, and the sound doesn’t (${await board()} notes)`);
      await btn.click();
      ok(await eventually(() => page.evaluate(b => window.__board21.state.boardId === b, b2), 4000), 'Go to page goes to its page');
      await page.waitForTimeout(1500);   // (its window opens and catches up, and would ring in this time)
      ok(await ttIn(page, ik, () => document.getElementById('display').textContent.trim()) === wordsOf('timer', 'en').t('timesUp') && await played(page, ik) === 0, 'where it shows Time’s up! and doesn’t ring again');
      await ctx.close();
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  // ---- Undo, typing a time, and End time, each changed as a teacher changes it: on the face, with keys, and in the menu.
  ['Timer: Undo, typing a time on a keypad, and End time', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await setCornerClock(page, 'on');
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const ik = await addWin(page, 'timer');
    const F = (fn, arg) => ttIn(page, ik, fn, arg);
    const saved = () => ttSaved(page, ik);
    const put = async d => { await ttPut(page, ik, d); await page.waitForTimeout(300); };
    const conf = () => page.evaluate(k => window.__board21.state.conf.get(k) || null, ik);
    const connected = () => eventually(() => page.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!w && w.connected; }, ik));
    const M5 = 300000, SET = { duration: M5, remaining: M5, endsAt: null };
    const tap = async sel => { await ttFrame(page, ik).locator(sel).click(); await page.waitForTimeout(200); };
    const keys = async list => { for (const k of list) await tap(`#keys [data-k="${k}"]`); };
    const press = async k => { await page.keyboard.press(k); await page.waitForTimeout(150); };
    const shown = () => F(() => document.getElementById('display').textContent.trim());
    const typing = () => F(() => { const k = document.getElementById('keys'); return !!k && getComputedStyle(k).display !== 'none' && k.getBoundingClientRect().height > 0; });
    const undo = async () => { await ttChoose(page, ik, 'undo'); await page.waitForTimeout(300); };
    const W = { en: wordsOf('timer', 'en'), es: wordsOf('timer', 'es'), uk: wordsOf('timer', 'uk') };
    // The sizes: the smallest, the usual, and filling the board (null).
    let filled = false;
    const size = async s => {
      if (!s) { await page.evaluate(k => window.__board21.setMaximized(k, true), ik); filled = true; }
      else {
        if (filled) { await page.evaluate(k => window.__board21.setMaximized(k, false), ik); filled = false; }
        await page.evaluate(([k, w, h]) => { const B = window.__board21, v = B.boundsRect(); B.setRect(k, { x: v.x + 400, y: v.y + 200, w, h: h + 40 }); }, [ik, s[0], s[1]]);
      }
      await eventually(() => F(s => (s ? innerWidth === s[0] && innerHeight === s[1] : innerWidth > 1000), s), 3000);
      await page.waitForTimeout(250);
    };
    const choose = async () => { await ttFrame(page, ik).locator('#display').click(); await page.waitForTimeout(150); };   // (the window chosen, the keyboard in it)

    await part('Undo', async () => {
      await size([520, 360]);
      const m0 = await ttMenu(page, ik);
      ok(m0.startsWith('Undo (off) |'), `a new Timer’s menu starts with Undo, greyed (${m0})`);
      // Each kind of change, then Undo: back to what it was, one step each.
      const got = [], is = d => s => !!s && s.duration === d.duration && s.remaining === d.remaining && s.endsAt === d.endsAt;
      const back = async (what, change, want) => {
        await change(); const mid = await saved();
        await undo(); const s = await saved();
        got.push(`${what}: ${mid && mid.duration / 1000} s, then ${s && [s.duration, s.remaining, s.endsAt].join('/')}${want(s) ? '' : ' ✗'}`);
      };
      await back('a picked time', () => tap('#chips button[data-min="10"]'), is(SET));
      await back('a typed time', async () => { await tap('#typeChip'); await keys(['7', '3', '0']); await press('Escape'); }, is(SET));
      await back('+1:00', () => tap('#plus'), is(SET));
      await back('Subtract one minute', async () => { await ttChoose(page, ik, 'minus'); await page.waitForTimeout(300); }, is(SET));
      await put({ duration: M5, remaining: 125000, endsAt: null });
      await back('Reset', () => tap('#reset'), is({ duration: M5, remaining: 125000, endsAt: null }));
      const end = Date.now() - 5000;
      await put({ duration: M5, remaining: 0, endsAt: null, endedAt: end });
      await back('Start over', () => tap('#go'), s => !!s && s.remaining === 0 && s.endsAt === null && s.endedAt === end);
      const quiet = await F(() => document.body.classList.contains('done') && !alarm);
      ok(!got.some(x => x.endsWith('✗')) && quiet, `Undo takes back each kind of change: ${got.join('; ')}; and Start over taken back shows Time’s up! again, with no sound (${quiet})`);
      // 22 changes keep the last 20, newest last, each without Undo's steps inside.
      await put(SET);
      await choose();
      for (let i = 0; i < 22; i++) await press('ArrowUp');
      const s22 = await saved(), list = (s22 && s22.undo) || [];
      ok(!!s22 && s22.duration === 27 * 60000 && list.length === 20 && list[0].duration === 7 * 60000 && list[19].duration === 26 * 60000 && !list.some(u => 'undo' in u),
        `22 changes: Undo keeps the last 20 in the content, newest last, none with Undo inside (${list.length}: ${list.map(u => u.duration / 60000).join(', ')} minutes)`);
      await page.evaluate(k => window.__board21.state.wins.get(k).reload(), ik); await connected(); await page.waitForTimeout(800);
      await undo();
      const r1 = ((await saved()) || {}).duration;
      ok(r1 === 26 * 60000, `Undo lives through a reload (${r1 / 60000} minutes)`);
    });

    await part('Time that ran never comes back', async () => {
      const r = { duration: M5, remaining: M5, endsAt: Date.now() + 180000 };
      await put(r);
      await tap('#plus'); await page.waitForTimeout(1500);   // (time runs on: Undo mustn't give it back)
      await undo();
      const a = await saved();
      await put(SET);
      await tap('#chips button[data-min="10"]'); await tap('#go'); await page.waitForTimeout(1500);   // (time runs on: Undo mustn't give it back)
      await undo();
      const b = await saved(), leftB = b && typeof b.endsAt === 'number' ? b.endsAt - Date.now() : null;
      const r2 = { duration: M5, remaining: M5, endsAt: Date.now() + 180000 };
      await put(r2);
      await tap('#reset'); await page.waitForTimeout(2000);   // (time runs on: Undo mustn't give it back)
      await undo();
      const c = await saved(), offC = c && typeof c.endsAt === 'number' ? c.endsAt - r2.endsAt : null;
      ok(!!a && Math.abs(a.endsAt - r.endsAt) < 100 && !!b && b.duration === M5 && leftB !== null && leftB < M5 - 1000 && leftB > M5 - 10000 && offC !== null && Math.abs(offC) < 100,
        `running, +1:00 then Undo ends when it would have (${a && a.endsAt - r.endsAt} ms off); 10m, Start, then Undo runs on, 5 minutes less the time that ran (${leftB === null ? 'not running' : Math.round(leftB / 1000) + ' s left'}); running, Reset, then Undo 2 s later ends when it would have (${offC === null ? 'not running' : offC + ' ms off'})`);
      // Running, Reset, Start, and Pause, 3 s apart, then Undo 3 s later: paused, it has no more than 4:00 less the time
      // that ran; running, it ends when it would have.
      const r3 = { duration: M5, remaining: M5, endsAt: Date.now() + 240000 };
      await put(r3);
      for (const sel of ['#reset', '#go', '#go']) { await tap(sel); await page.waitForTimeout(3000); }   // (3 s apart: time runs, and Undo mustn't give it back)
      await undo();
      const d = await saved(), runD = !!d && typeof d.endsAt === 'number', leftD = d ? (runD ? d.endsAt - Date.now() : d.remaining) : null, most = runD ? r3.endsAt - Date.now() : 237000;
      ok(leftD !== null && leftD <= most + 300, `running, Reset, Start, and Pause, 3 s apart, then Undo: the time that passed doesn’t come back (${leftD === null ? 'nothing' : (leftD / 1000).toFixed(1) + ' s left, ' + (runD ? 'running' : 'paused')}; at most ${(most / 1000).toFixed(1)} s)`);
      await tap('#reset');
    });

    await part('The keypad', async () => {
      // (the time in the time's place, all faint, and the presets ringed)
      const faint = () => F(() => { const d = document.getElementById('display'); return `${d.textContent.trim()}${d.querySelectorAll('.dim').length === d.textContent.trim().length ? ' faint' : ''}, ringed ${Array.from(document.querySelectorAll('#chips button.on'), b => b.dataset.min || b.id).join() || 'none'}${document.getElementById('sign').classList.contains('on') ? ', pause sign' : ''}`; });
      await put(SET);
      await tap('#typeChip');
      const open = await typing(), f0 = await faint();
      await keys(['7', '3', '0']);
      const t730 = await shown(), s730 = await saved();
      await keys(['del', '5']);
      const t735 = await shown();
      await keys(['del', 'del', 'del', '2', '3', '5', '9', '5', '9', '9']);
      const tMax = await shown(), sMax = await saved();
      await keys(['del', 'del', 'del', 'del', 'del', 'del', '9', '9', '9', '9', '9', '9', '9']);
      const t9 = await shown(), s9 = await saved();
      ok(open && f0 === '5:00 faint, ringed typeChip' && t730 === '7:30' && s730.duration === 450000 && t735 === '7:35' && tMax === '23:59:59' && sMax.duration === 86399000 && t9 === '23:59:59' && s9.duration === 86399000,
        `⌨ opens the keypad on the time it has, faint, with only ⌨ ringed: 7 3 0 is 7:30, Delete takes the last digit back, and it stops at 23:59:59 (${[open, f0, t730, s730 && s730.duration, t735, tMax, sMax && sMax.duration, t9, s9 && s9.duration].join(', ')})`);
      // Keys tapped, then Enter on the keyboard closes the keypad, and Space starts.
      await press('Escape');
      await tap('#typeChip'); await keys(['7', '3', '0']); await press('Enter');
      const enter = `${await shown()}${await typing() ? ', open' : ''}`;
      if (await typing()) await press('Escape');
      await tap('#typeChip'); await keys(['2', '0', '0']); await press(' ');
      const sp = await saved(), space = `${sp && sp.duration / 1000} s${sp && typeof sp.endsAt === 'number' ? ', running' : ''}${await typing() ? ', open' : ''}`;
      ok(enter === '7:30' && space === '120 s, running', `keys tapped, then Enter closes the keypad, and Space starts (${enter}; ${space})`);
      if (await typing()) await press('Escape');
      // With the window chosen, number keys type a time straight away, and Backspace takes a digit back. Paused, the
      // keypad opens on the time left, with no pause sign.
      await put({ duration: M5, remaining: 125000, endsAt: null });
      await choose();
      await press('0');
      const p0 = await faint();
      await press('4'); await press('5');
      const o45 = await typing(), t45 = await shown();
      await press('Backspace');
      const t4 = await shown(), s4 = await saved();
      await press('Escape');
      ok(p0 === '2:05 faint, ringed typeChip' && o45 && t45 === '0:45' && t4 === '0:04' && !!s4 && s4.duration === 4000 && !(await typing()), `with the window chosen, 0 opens the keypad on a paused 2:05, faint, with no pause sign; 4 5 types 0:45 straight away, and Backspace takes the 5 back (${[p0, o45, t45, t4, s4 && s4.duration]})`);
      // A small window grows while the keypad is open, and gives its size back when it closes. Its 12 keys are 48 × 48 or
      // more, inside the window and clear of the presets and the buttons, and nothing is cut.
      const kp = () => F(() => {
        const keys = Array.from(document.querySelectorAll('#keys button')).map(b => b.getBoundingClientRect());
        const others = Array.from(document.querySelectorAll('#chips button:not([hidden]), #btns button')).map(b => b.getBoundingClientRect());
        const inside = r => r.width > 0 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5;
        const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        return { W: innerWidth, H: innerHeight, n: keys.length, small: keys.filter(r => r.width < 47.5 || r.height < 47.5).length, key: Math.floor(Math.min(...keys.map(r => Math.min(r.width, r.height)))), out: keys.concat(others).filter(r => !inside(r)).length,
          hit: keys.filter(k => others.some(o => meet(k, o))).length, cut: Board21.__audit().cut };
      });
      const bad = [];
      for (const [lang, s] of [['uk', [300, 240]], ['en', [520, 360]], ['en', [344, 600]], ['en', null]]) {
        if (lang !== 'en') ok(await setLanguage(page, ik, lang), `(the window in ${lang})`);
        await size(s);
        const rect0 = await page.evaluate(k => JSON.stringify(window.__board21.state.insts.get(k).rect), ik);
        await tap('#typeChip'); await page.waitForTimeout(500);
        const a = await kp();
        await press('Escape'); await page.waitForTimeout(500);
        const b = await F(() => [innerWidth, innerHeight]), rect1 = await page.evaluate(k => JSON.stringify(window.__board21.state.insts.get(k).rect), ik);
        const at = `${lang} ${s ? s.join(' × ') : 'filling the board'}`;
        if (a.n !== 12 || a.small || a.out || a.hit || a.cut.length) bad.push(`${at}: ${JSON.stringify(a)}`);
        if (s && s[0] === 300 && !(a.W > 300 && a.H > 240)) bad.push(`${at}: didn’t grow (${a.W} × ${a.H})`);
        if (s && s[1] === 600 && a.key < 80) bad.push(`${at}: keys ${a.key} px`);
        if (s && (b[0] !== s[0] || b[1] !== s[1] || rect1 !== rect0)) bad.push(`${at}: ${b.join(' × ')} after, saved ${rect1}, was ${rect0}`);
        if (lang !== 'en') ok(await setLanguage(page, ik, 'en'), '(back in English)');
      }
      ok(!bad.length, `the keypad at 300 × 240 in Українська, 520 × 360, 344 × 600, and filling the board: the smallest window grows to fit, 12 keys of 48 × 48 or more, 80 or more in the tall window, inside the window and clear of the presets and buttons, nothing cut, and the window back at its size once it closes${bad.length ? ': ' + bad.join(' | ') : ''}`);
      await size([520, 360]);
    });

    await part('End time', async () => {
      const row = () => page.evaluate(k => { const i = window.__board21.state.wins.get(k).menuItems.find(x => x.id === 'endtime'); return i ? (i.checked ? '✓ ' : '') + i.label : 'none'; }, ik);
      ok(await ttChoose(page, ik, 'endtime') && await eventually(async () => ((await conf()) || {}).endTime === true, 2000) && await row() === '✓ End time', `End time is saved with the Timer as endTime: true, and checked (${JSON.stringify(await conf())})`);
      const ends = () => F(() => {
        const e = document.getElementById('ends'), on = !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0, r = e && e.getBoundingClientRect();
        const btns = ['reset', 'go', 'plus'].map(id => document.getElementById(id).getBoundingClientRect());
        return { on, text: on ? e.textContent.trim() : '', px: on ? parseFloat(getComputedStyle(e).fontSize) : 0, time: parseFloat(getComputedStyle(document.getElementById('display')).fontSize),
          inside: btns.concat(on ? [r] : []).every(b => b.left >= -0.5 && b.top >= -0.5 && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5), cut: Board21.__audit().cut,
          want: state.endsAt === null ? '' : Board21.format.date(state.endsAt, { hour: 'numeric', minute: '2-digit' }) };
      });
      const running = () => put({ duration: M5, remaining: M5, endsAt: Date.now() + 276000 });
      const got = [];
      for (const [lang, s] of [['en', [520, 360]], ['es', [520, 360]], ['uk', [300, 240]], ['uk', null]]) {
        if (lang !== 'en') ok(await setLanguage(page, ik, lang), `(the window in ${lang})`);
        await size(s); await running();
        const e = await ends(), want = W[lang].t('endsAt', { time: e.want }), at = `${lang} ${s ? s.join(' × ') : 'filling the board'}`;
        got.push(`${at}: “${e.text}”${e.on && e.text === want && e.px < e.time && e.inside && !e.cut.length ? '' : ` ✗ (want “${want}”, ${e.px} px under ${e.time} px, inside ${e.inside}, cut ${e.cut.join('; ')})`}`);
      }
      ok(!got.some(x => x.includes('✗')), `running with End time on: “Ends at …” under the time, smaller than it, in the window’s language, the buttons inside the window and nothing cut, at 520 × 360, 300 × 240, and filling the board (${got.join('; ')})`);
      ok(await setLanguage(page, ik, 'en'), '(back in English)');
      await size([520, 360]);
      await put({ duration: M5, remaining: 125000, endsAt: null });
      const paused = (await ends()).on;
      await put({ duration: M5, remaining: 0, endsAt: null, endedAt: Date.now() });
      const up = (await ends()).on;
      await running();
      const on = (await ends()).on;
      await ttChoose(page, ik, 'endtime'); await page.waitForTimeout(300);
      const off = (await ends()).on;
      ok(on && !paused && !up && !off, `End time hides when paused, at time’s up, and when off (${JSON.stringify({ on, paused, up, off })})`);
      await tap('#reset');
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
