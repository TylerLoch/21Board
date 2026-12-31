// Live sync in real time (board.js sections 8b and 13f): windows move on the other device as they're dragged, a tap shows
// there at once, and an edit shows only once it's done. Two devices, paired with a code as a teacher does. 21Cast's
// matching service is a stand-in in Node (lib.js, matchServer).
'use strict';
module.exports = T => {
  const { ok, addWin, ikOf, eventually, matchServer, liveDev, liveState, pairLive, openSettings, linkFolder, liveSwitch, shownBoard, deliver, syncNow, stubWeather, ttPlan, ttRun, ytShow, autoWaits,
    liveRecord, liveName, ownFile } = T;

  const F = (d, ik) => d.p.frameLocator(`.win[data-ikey="${ik}"] iframe`);
  const data = (d, ik) => d.p.evaluate(ik => JSON.stringify([window.__board21.state.data.get(ik) || null, window.__board21.state.conf.get(ik) || null]), ik);
  const box = (d, ik) => d.p.evaluate(ik => { const b = window.__board21.state.wins.get(ik).disp; return [b.x, b.y, b.w, b.h].map(v => Math.round(v)).join(); }, ik);
  const kept = (d, ik) => d.p.evaluate(ik => { const r = window.__board21.state.insts.get(ik).rect; return [r.x, r.y, r.w, r.h].map(v => Math.round(v)).join(); }, ik);
  const winsOf = d => d.p.evaluate(() => [...window.__board21.state.insts.values()].filter(i => i.open).length);
  const menu = async (d, ik, id) => { await d.p.click(`.win[data-ikey="${ik}"] .win-label`); await d.p.waitForSelector('#menu.open'); await d.p.click(`#menu [data-id="${id}"]`); await d.p.waitForTimeout(400); };
  const toasts = d => d.p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent.trim()).filter(t => /^Updated from/.test(t)));
  const closeSettings = async (...ds) => { for (const d of ds) { await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250); } };
  // Two live devices, with the times teachers have: no short waits for a busy window.
  const pair = async (browser, errors, windows, opts = {}) => {
    const server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server, opts.b || {});
    const a = []; for (const w of windows) a.push(await addWin(A.p, w));
    if (opts.before) await opts.before(A, a);
    await pairLive(A, B); await closeSettings(A, B);
    for (const d of [A, B]) await d.p.evaluate(() => Object.assign(window.__board21.link.waits, { busy: 12000, focus: 60000, race: 1500 }));
    const b = []; for (const ik of a) b.push(await ikOf(B.p, await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik)));
    await A.p.waitForTimeout(900);
    return { A, B, a, b, server, end: async () => { ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : '')); for (const d of [A, B]) await d.c.close(); } };
  };
  // A press on a window's title bar (or its bottom right corner), held: move() goes on, up() lets go. A window that's
  // still growing or settling is let finish first, or a slow computer's press misses it.
  const grab = async (d, ik, how = 'title') => {
    if (!await eventually(() => d.p.evaluate(ik => !window.__board21.state.wins.get(ik).el.getAnimations().length, ik), 3000)) throw new Error('the window never settled');
    const at = await d.p.evaluate(([ik, how]) => { const r = window.__board21.state.wins.get(ik).el.getBoundingClientRect(); return how === 'title' ? [r.right - 60, r.y + 12] : [r.right - 2, r.bottom - 2]; }, [ik, how]);
    await d.p.mouse.move(...at); await d.p.mouse.down();
    return { move: async (dx, dy, steps = 8) => { await d.p.mouse.move(at[0] + dx, at[1] + dy, { steps }); }, up: () => d.p.mouse.up() };
  };

  return [
  ['Live sync in real time: a drag and a resize show as they’re made, on both devices at once, and only the drop is saved', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['traffic-light', 'stopwatch'], { b: { viewport: { width: 1600, height: 900 } } });
    const same = async (i, ms = 400) => eventually(async () => await box(A, a[i]) === await box(B, b[i]), ms);
    ok(await same(0, 3000), 'both start with the same window in the same place');
    const was = await kept(B, b[0]);
    let g = await grab(A, a[0]);
    await g.move(-80, 60);
    ok(await same(0) && await box(B, b[0]) !== was, `mid-drag, the smartboard shows it under the laptop’s pointer (${await box(B, b[0])}, from ${was})`);
    ok(await kept(B, b[0]) === was, 'and saves nothing yet');
    // counted over a slow drag: the smartboard moves it at nearly every step
    await B.p.evaluate(ik => { const w = window.__board21.state.wins.get(ik), f = w.applyRect; window.__steps = 0; w.applyRect = function (r, an) { window.__steps++; return f.call(this, r, an); }; }, b[0]);
    for (let i = 1; i <= 20; i++) { await g.move(-80 - i * 6, 60 + i * 4, 1); await A.p.waitForTimeout(30); }
    const steps = await B.p.evaluate(() => window.__steps);
    ok(steps >= 12, `it moves there as the pointer does, not in jumps (${steps} of 20 steps)`);
    // held still for a while, the drag goes on
    await A.p.waitForTimeout(3600);   // (held still, longer than the rest a drop gets)
    ok(await same(0) && await kept(B, b[0]) === was, 'held still for 3.6 s, it stays where the hand is');
    await g.up();
    ok(await eventually(async () => await kept(B, b[0]) === await kept(A, a[0]), 1500) && await same(0) && await kept(B, b[0]) !== was, 'let go, it’s saved there on both');
    // a resize
    const size = await box(B, b[0]);
    g = await grab(A, a[0], 'corner'); await g.move(60, 90);
    ok(await same(0) && await box(B, b[0]) !== size, `mid-resize, the smartboard shows the new size (${await box(B, b[0])}, from ${size})`);
    await g.up();
    ok(await eventually(async () => await kept(B, b[0]) === await kept(A, a[0]), 1500) && await same(0), 'and keeps it');
    // both devices drag at once, each its own window
    const gA = await grab(A, a[0]), gB = await grab(B, b[1]);
    await gA.move(-60, -30); await gB.move(90, 40);
    ok(await same(0) && await same(1), 'a window dragged on each device at once: each shows the other’s');
    await gA.up(); await gB.up();
    ok(await eventually(async () => await kept(A, a[0]) === await kept(B, b[0]) && await kept(A, a[1]) === await kept(B, b[1]), 3000), 'and both drops are kept on both');
    // a window someone here holds stays under their hand
    const hB = await grab(B, b[0]); await hB.move(30, 30); const mine = await box(B, b[0]);
    const hA = await grab(A, a[0]); await hA.move(-120, 0); await A.p.waitForTimeout(150);
    ok(await box(B, b[0]) === mine, 'both hold the same window: here it stays under the hand here');
    await hA.up(); await A.p.waitForTimeout(100); await hB.up();
    ok(await eventually(async () => await kept(A, a[0]) === await kept(B, b[0]) && await same(0), 4000) && await winsOf(A) === 2 && await winsOf(B) === 2, 'and both end with it in one place, with no copy');
    await end();
  }],
  ['Live sync in real time: a drag that’s called off, a window that fills the board, another page, a lost connection, and an older 21Board', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['traffic-light', 'stopwatch']);
    const was = await kept(B, b[0]);
    const call = off => A.p.evaluate(([ik, off]) => { const I = window.__board21; return I.live.near() && off; }, [a[0], off]);
    ok(await call(true) === true, 'both are live');
    // called off: the press is cancelled, as when a menu or a call takes a touch
    let g = await grab(A, a[0]); await g.move(-90, 70); await A.p.waitForTimeout(120);
    const mid = await box(B, b[0]);
    await A.p.evaluate(ik => { const bar = window.__board21.state.wins.get(ik).el.querySelector('.titlebar') || window.__board21.state.wins.get(ik).el.firstElementChild; bar.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, pointerType: 'mouse', bubbles: true })); }, a[0]);
    ok(mid !== was && await eventually(async () => await box(B, b[0]) === was && await box(A, a[0]) === was, 1500), `called off mid-drag, it goes back on both (${mid} to ${await box(B, b[0])})`);
    await g.up(); await A.p.waitForTimeout(300);
    // filling the board, dragged off by its title bar
    await A.p.evaluate(ik => window.__board21.state.wins.get(ik).windowOp('maximize', []), a[1]);
    ok(await eventually(() => B.p.evaluate(ik => window.__board21.state.insts.get(ik).maximized, b[1]), 1500), 'a window that fills the board fills it there too');
    g = await grab(A, a[1]); await g.move(-200, 160);
    ok(await eventually(async () => await box(A, a[1]) === await box(B, b[1]), 1500) && await B.p.evaluate(ik => !window.__board21.state.wins.get(ik).el.classList.contains('maximized'), b[1]), 'dragged off the edges, it shows its own size there at once');
    await g.up();
    ok(await eventually(async () => await kept(A, a[1]) === await kept(B, b[1]) && await B.p.evaluate(ik => !window.__board21.state.insts.get(ik).maximized, b[1]), 1500), 'and keeps it');
    // the smartboard shows another page, as when it waits for someone (its turns aren't said here): nothing moves there, and
    // the drop is saved for that page
    await B.p.evaluate(() => { const T = window.__board21.twins; window.__turned = T.turned; T.turned = () => {}; });
    await B.p.evaluate(() => window.__board21.pages.add ? window.__board21.pages.add() : null); await B.p.waitForTimeout(900);
    const uid = await A.p.evaluate(() => window.__board21.state.board.uid), away = await B.p.evaluate(() => window.__board21.state.board.uid);
    if (away !== uid) {
      g = await grab(A, a[0]); await g.move(70, 40); await A.p.waitForTimeout(150); await g.up();
      const wid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, a[0]);
      ok(await eventually(async () => { const w = (await shownBoard(B.p))[uid].wins[wid], v = (await shownBoard(A.p))[uid].wins[wid]; return JSON.stringify(w) === JSON.stringify(v); }, 3000), 'on another page there, the drop is kept for this one');
      await B.p.evaluate(async uid => { const W = window.__board21; for (const [k, i] of W.pages.info) if (i.uid === uid) await W.pages.go(k); W.twins.turned = window.__turned; }, uid); await B.p.waitForTimeout(600);
      b[0] = await ikOf(B.p, wid);
    }
    // the connection drops mid-drag
    const saved = await kept(B, b[0]);
    g = await grab(A, a[0]); await g.move(-60, 50); await A.p.waitForTimeout(150);
    const moving = await box(B, b[0]);
    await B.p.evaluate(() => window.__board21.live.lost());
    ok(moving !== saved && await box(B, b[0]) === saved, 'the connection drops mid-drag: the window goes back to its saved place');
    await g.up();
    ok(await eventually(async () => await liveState(A.p) === 'live' && await liveState(B.p) === 'live', 15000) && await eventually(async () => await kept(A, a[0]) === await kept(B, b[0]), 5000), 'and once they’re live again, the drop is there');
    // the second channel gone, or an older 21Board that knows none: the drop still comes
    await A.p.evaluate(() => { const c = window.__board21.live.conn; if (c.quick) c.quick.close(); c.quick = null; });
    g = await grab(A, a[0]); await g.move(80, -20); await g.up();
    ok(await eventually(async () => await kept(A, a[0]) === await kept(B, b[0]) && await box(A, a[0]) === await box(B, b[0]), 1500), 'with no second channel, a window moves once it’s dropped');
    await A.p.evaluate(() => { window.__board21.live.conn.theirHello.now = 0; });
    g = await grab(A, a[0]); await g.move(-50, 30); await g.up();
    ok(await eventually(async () => await kept(A, a[0]) === await kept(B, b[0]), 1500), 'and the same with an older 21Board there');
    await end();
  }],
  ['Live sync in real time: a tap shows at once, the two take turns, a menu holds only its own window, and nothing pops up', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['this-or-that', 'traffic-light', 'notes']);
    const votes = (d, ik) => d.p.evaluate(ik => { const v = window.__board21.state.data.get(ik) || {}; return `${v.a || 0}-${v.b || 0}`; }, ik);
    const vote = (d, ik, side) => F(d, ik).locator(`#face .card[data-side="${side}"] .tap`).click();
    const took = [];
    // (each device's own clock is this computer's. 1 s is a slow test computer's worst: about 0.06 s on a desktop)
    const see = async (d, ik, want) => { const t0 = Date.now(), y = await eventually(async () => await votes(d, ik) === want, 5000); took.push(Date.now() - t0); return y; };
    await vote(A, a[0], 'a'); ok(await see(B, b[0], '1-0'), 'a vote on the laptop is on the smartboard');
    await vote(B, b[0], 'b'); ok(await see(A, a[0], '1-1'), 'the next one, on the smartboard, right after, is on the laptop');
    for (let i = 0; i < 3; i++) { await vote(A, a[0], 'a'); ok(await see(B, b[0], `${2 + i}-${1 + i}`), `turn ${i + 1}: the laptop’s`); await vote(B, b[0], 'b'); ok(await see(A, a[0], `${2 + i}-${2 + i}`), `turn ${i + 1}: the smartboard’s`); }
    const mid = took.slice().sort((x, y) => x - y)[took.length >> 1];
    ok(mid < 1000, `each within a moment (${took.join(', ')} ms)`);
    // both at the very same moment: the later one wins, with no copy of the window
    await Promise.all([vote(A, a[0], 'a'), vote(B, b[0], 'b')]);
    ok(await eventually(async () => await votes(A, a[0]) === await votes(B, b[0]), 4000) && await winsOf(A) === 3 && await winsOf(B) === 3, `both tap at the same moment: both show the same votes (${await votes(A, a[0])}), and no copy of the window`);
    // Show votes, chosen on the laptop: the counts climb on the smartboard too, for the class that watches it
    const count = d => F(d, d === A ? a[0] : b[0]).locator('#face .card .n').allInnerTexts().then(l => l.join('-'));
    await menu(A, a[0], 'votes');   // (off: a new one shows them)
    ok(await eventually(async () => await data(A, a[0]) === await data(B, b[0]) && (await data(B, b[0])).includes('"showVotes":false'), 2000), 'Show votes off goes over');
    await B.p.evaluate(ik => { const w = window.__board21.state.wins.get(ik).iframe.contentWindow, seen = window.__climb = [], t = () => { const n = [...w.document.querySelectorAll('#face .card .n')].map(x => x.textContent).join('-'); if (n !== seen[seen.length - 1]) seen.push(n); requestAnimationFrame(t); }; t(); }, b[0]);
    await menu(A, a[0], 'votes');
    ok(await eventually(async () => await count(B) === await count(A) && (await B.p.evaluate(() => window.__climb.length)) >= 4, 4000), `Show votes: the counts climb on both (${(await B.p.evaluate(() => window.__climb)).slice(0, 8).join(', ')})`);
    // an open menu on the smartboard holds its own window, and no other
    await B.p.click(`.win[data-ikey="${b[0]}"] .win-label`); await B.p.waitForSelector('#menu.open');
    const before = await votes(B, b[0]), light = await data(B, b[1]);
    await F(A, a[1]).locator('button, [role="button"], .lamp, .light').first().click(); await vote(A, a[0], 'a');
    ok(await eventually(async () => await data(B, b[1]) === await data(A, a[1]) && await data(B, b[1]) !== light, 2000), 'a menu open on This or That there: the Traffic Light still changes');
    ok(await votes(B, b[0]) === before, 'This or That waits under its menu');
    await B.p.keyboard.press('Escape');
    ok(await eventually(async () => await votes(B, b[0]) === await votes(A, a[0]), 1500), 'and catches up once it’s closed');
    // typed in Notes: as it's typed
    await F(A, a[2]).locator('body').click({ position: { x: 60, y: 60 } });
    await A.p.keyboard.type('Bring a pencil', { delay: 25 });
    ok(await eventually(async () => (await data(B, b[2])).includes('Bring a pencil'), 1500), 'a note shows there as it’s typed');
    ok((await toasts(A)).length === 0 && (await toasts(B)).length === 0, 'no “Updated from …” message on either');
    await end();
  }],
  // Every edit interface that saves as it goes. open and done are taps, change is what's typed or picked, and has is what
  // the other device must not hear of before Done.
  ['Live sync in real time: an edit shows on the other device only once it’s done (Picker, Absent, This or That, Task Timer, Timer, First/Then, Zones, To Do, and Calendar)', async browser => {
    const seed = (d, ik, v, c) => d.p.evaluate(async ([ik, v, c]) => { const W = window.__board21, w = W.state.wins.get(ik); if (c) { W.state.conf.set(ik, c); await W.writer.put(`conf:${W.state.boardId}:${ik}`, 'conf', c); w.post('config', { config: c, reason: 'remote' }); } W.state.data.set(ik, v); await W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', v); w.post('data', { data: v, reason: 'remote' }); }, [ik, v, c]);
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['name-picker', 'this-or-that', 'task-timer', 'timer', 'first-then-board', 'zones-check-in', 'todo', 'calendar'], {
      before: async (A, a) => { await seed(A, a[0], { names: ['Ava', 'Ben', 'Cam'] }); await seed(A, a[6], { title: '', items: [{ id: 'a', name: 'Bus', emoji: '', done: false }] }); }
    });
    const n = await winsOf(A), day = await F(A, a[7]).locator('[data-d]').nth(17).getAttribute('data-d').catch(() => null);
    const top = (d, ik) => d.p.evaluate(ik => { const W = window.__board21, i = W.state.insts.get(ik), w = W.state.wins.get(ik); w.windowOp('focus', []); return !!i; }, ik);
    const cases = [
      ['Picker’s names', 0, async f => { await menu(A, a[0], 'edit'); }, async f => { await f.locator('#list').fill('Ava\nBen\nCam\nDana'); }, async f => { await f.locator('#done').click(); }, 'Dana'],
      ['Picker’s Absent', 0, async f => { await menu(A, a[0], 'absent'); }, async f => { await f.locator('#tiles .tile').nth(1).click(); }, async f => { await f.locator('#absent-done').click(); }, null],
      ['This or That', 1, async f => { await menu(A, a[1], 'edit'); }, async f => { await f.locator('#edit .card[data-side="a"] .word').fill('Tacos'); }, async f => { await f.locator('#done').click(); }, 'Tacos'],
      ['Task Timer', 2, async f => { await menu(A, a[2], 'open_edit'); }, async f => { if (await f.locator('#sheet:not(.hidden)').count()) await f.locator('#sheet-type').click(); else { await f.locator('.editor-footer button.primary').click(); await f.locator('#sheet-type').click(); } await f.locator('.task-name').last().fill('Silent reading'); await f.locator('#view-edit .edit-header').click({ position: { x: 5, y: 5 } }); }, async f => { await f.locator('#view-edit .edit-header button').click(); }, 'Silent reading'],
      ['Timer’s keypad', 3, async f => { await f.locator('#typeChip').click(); }, async f => { for (const k of ['7', '3', '0']) { await f.locator('#keys button', { hasText: new RegExp(`^${k}$`) }).first().click(); } }, async f => { await f.locator('#typeChip').click(); }, null],
      ['First/Then', 4, async f => { await f.locator('.pen[data-pen="first"]').click(); }, async f => { await f.locator('#aac-grid button, .aac-grid button, .aac-card').nth(2).click(); }, async f => { await f.locator('#picker-close').click(); }, null],
      ['Zones', 5, async f => { await menu(A, a[5], 'edit'); }, async f => { await f.locator('#rows input').first().fill('7'); }, async f => { await A.p.waitForTimeout(500); await f.locator('#edit-done').click(); }, null],
      ['To Do', 6, async f => { await f.locator('#list .name').first().click(); }, async f => { await A.p.keyboard.press('End'); await A.p.keyboard.type(' riders', { delay: 20 }); }, async f => { await A.p.keyboard.press('Escape'); }, 'riders'],
      ['Calendar', 7, async f => { await menu(A, a[7], 'edit'); await f.locator(`[data-d="${day}"]`).click(); }, async f => { await f.locator('.kind[data-kind="event"]').click(); await f.locator('#mk-name').fill('Field trip'); }, async f => { await f.locator('#mk-done').click(); }, 'Field trip']
    ];
    for (const [name, i, open, change, done, has] of cases) {
      const f = F(A, a[i]);
      try {
        await top(A, a[i]); await A.p.waitForTimeout(500);
        const was = await data(B, b[i]);
        await open(f); await A.p.waitForTimeout(300); await change(f);
        ok(await eventually(async () => await data(A, a[i]) !== was, 3000), `${name}: the laptop saves it as it goes`);
        await A.p.waitForTimeout(1300);   // (many rounds: a tap elsewhere takes 0.1 s)
        const during = await data(B, b[i]);
        ok(during === was, `${name}: the smartboard shows nothing of it yet` + (during === was ? '' : ` (${during.slice(0, 200)})`));
        await done(f);
        ok(await eventually(async () => await data(B, b[i]) === await data(A, a[i]) && await data(B, b[i]) !== was && (!has || (await data(B, b[i])).includes(has)), 2500), `${name}: once done, it’s there`);
      } catch (e) { ok(false, `${name}: ${String(e.message).split('\n')[0]}`); await A.p.keyboard.press('Escape').catch(() => {}); }
    }
    ok(await winsOf(A) === n && await winsOf(B) === n, 'and no copy of any window came of it');
    await end();
  }],
  ['Live sync in real time: while a window is edited here, news for it waits and the edit wins, other windows go on, and an edit left open lets go', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['this-or-that', 'traffic-light', 'name-picker']);
    const votes = (d, ik) => d.p.evaluate(ik => { const v = window.__board21.state.data.get(ik) || {}; return `${v.a || 0}-${v.b || 0}`; }, ik);
    const vote = (d, ik, side) => F(d, ik).locator(`#face .card[data-side="${side}"] .tap`).click();
    const f = F(A, a[0]);
    // opened and closed with nothing changed: the votes made meanwhile are all there
    await menu(A, a[0], 'edit');
    await vote(B, b[0], 'a'); await B.p.waitForTimeout(500); await vote(B, b[0], 'a'); await B.p.waitForTimeout(500);
    ok(await votes(B, b[0]) === '2-0' && await votes(A, a[0]) === '0-0', 'Edit open on the laptop: two votes on the smartboard wait there');
    const g = await grab(B, b[0]); await g.move(-170, -120); await B.p.waitForTimeout(150);
    ok((await box(A, a[0])).split(',').slice(0, 2).join() !== (await box(B, b[0])).split(',').slice(0, 2).join(), `and the window stays put under the teacher who edits it (${await box(A, a[0])} here, ${await box(B, b[0])} there)`);
    await g.up();
    await F(B, b[1]).locator('button, [role="button"], .lamp, .light').nth(1).click();
    ok(await eventually(async () => await data(A, a[1]) === await data(B, b[1]), 1500), 'another window goes on as ever');
    await f.locator('#done').click();
    ok(await eventually(async () => await votes(A, a[0]) === '2-0' && await box(A, a[0]) === await box(B, b[0]), 2500), 'Done with nothing changed: the votes and the new place are here');
    // changed, while votes came later than the last key: the edit wins, Board history has the votes, and no copy comes
    await menu(A, a[0], 'edit'); await f.locator('#edit .card[data-side="a"] .word').fill('Tacos');
    await A.p.waitForTimeout(700); await vote(B, b[0], 'b'); await B.p.waitForTimeout(700);
    await f.locator('#done').click();
    ok(await eventually(async () => (await data(B, b[0])).includes('Tacos') && await data(B, b[0]) === await data(A, a[0]), 2500), 'changed here, with a vote there meanwhile: the edit is on both');
    ok(await winsOf(A) === 3 && await winsOf(B) === 3, 'with no copy of the window');
    // an edit ends when the widget restarts (a new language), and after a while with nothing saved
    await menu(A, a[0], 'edit'); await f.locator('#edit .card[data-side="a"] .word').fill('Soup'); await A.p.waitForTimeout(800);
    ok(!(await data(B, b[0])).includes('Soup'), 'half done, it waits');
    await A.p.evaluate(ik => window.__board21.state.wins.get(ik).reload(), a[0]);
    ok(await eventually(async () => (await data(B, b[0])).includes('Soup'), 2500), 'the widget restarts: what was typed goes over');
    await A.p.waitForTimeout(800);
    await menu(A, a[0], 'edit'); await f.locator('#edit .card[data-side="a"] .word').fill('Rice'); await A.p.waitForTimeout(500);
    const left = await A.p.evaluate(() => { const E = window.__board21.edits; E.idle = 1000; E.tick(); return E.map.size; });
    ok(left === 1 && !(await data(B, b[0])).includes('Rice'), 'just typed: still held');
    ok(await eventually(async () => { await A.p.evaluate(() => window.__board21.edits.tick()); return (await data(B, b[0])).includes('Rice'); }, 5000), 'left open with nothing typed for a while: it goes over');
    // a new, empty Picker opens its own list on both. Names typed on one reach the other
    ok(await F(B, b[2]).locator('#edit.on').count() === 1 && await B.p.evaluate(() => window.__board21.edits.map.size) === 0, 'a new Picker opens its list by itself, and no one is editing it yet');
    await F(A, a[2]).locator('#list').fill('Ava\nBen'); await A.p.waitForTimeout(800);
    ok(!(await data(B, b[2])).includes('Ben'), 'names typed there wait for Done');
    await F(A, a[2]).locator('#done').click();
    ok(await eventually(async () => (await data(B, b[2])).includes('Ben') && await F(B, b[2]).locator('#pick.on').count() === 1, 2500), 'and then the smartboard has them, its own empty list closed');
    await end();
  }],
  ['Live sync in real time: an edit without Live sync goes to the folder as before, and one begun before going live is held from then on', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'ACDE'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const ik = await addWin(A.p, 'this-or-that'), f = F(A, ik), wid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik);
    await linkFolder(A.p); await liveSwitch(A.p, false); await closeSettings(A);
    await deliver(A.p, B.p); await linkFolder(B.p); await liveSwitch(B.p, false); await closeSettings(B);
    await menu(A, ik, 'edit'); await f.locator('#edit .card[data-side="a"] .word').fill('Tacos'); await A.p.waitForTimeout(600);
    await syncNow(A.p); await deliver(A.p, B.p); await syncNow(B.p);
    const ikb = await ikOf(B.p, wid);
    ok(await eventually(async () => (await data(B, ikb)).includes('Tacos'), 4000), 'Board Sync alone: a half-done edit goes to the folder, as before');
    await pairLive(A, B); await closeSettings(A, B); await A.p.waitForTimeout(500);
    await f.locator('#edit .card[data-side="a"] .word').fill('Tacos and rice'); await A.p.waitForTimeout(1200);   // (many rounds: nothing must come of it)
    ok(!(await data(B, ikb)).includes('rice'), 'live now, with Edit still open: the rest waits');
    // a Wi-Fi drop doesn't let it out
    await A.p.evaluate(() => window.__board21.live.lost());
    ok(await eventually(async () => await liveState(A.p) === 'live' && await liveState(B.p) === 'live', 15000), 'the connection drops, and comes back');
    await A.p.waitForTimeout(1200);   // (many rounds)
    ok(!(await data(B, ikb)).includes('rice'), 'the edit still waits');
    await f.locator('#done').click();
    ok(await eventually(async () => (await data(B, ikb)).includes('Tacos and rice'), 3000), 'and goes over at Done');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],
  // A video and a website are each device's own: only which one, and how it's shown, goes over. What someone does with
  // another window, or this one's place, never loads it again. Every site is a stand-in here.
  ['Live sync in real time: Player and Mini Browser (each device loads its own once, a move or a change elsewhere never reloads it, Zoom and Crop wait for Done, and a new address goes over)', async browser => {
    const errors = [], loads = { A: [], B: [] }, server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    for (const [n, d] of [['A', A], ['B', B]]) await d.c.route(/^https:\/\/([^/]*\.example|www\.youtube(-nocookie)?\.com)\//, r => {
      const u = new URL(r.request().url()), page = r.request().isNavigationRequest();
      if (page) loads[n].push(u.hostname + u.pathname);
      return r.fulfill({ status: page || /oembed/.test(u.pathname) ? 200 : 404, headers: { 'Content-Type': page ? 'text/html' : 'application/json', 'Access-Control-Allow-Origin': '*' }, body: page ? `<!doctype html><title>${u.hostname}</title><body style="height:3000px"><h1 id="at">${u.pathname}</h1>` : JSON.stringify({ title: 'A video' }) });
    });
    const mb = await addWin(A.p, 'mini-browser'), yt = await addWin(A.p, 'youtube-player');
    await pairLive(A, B); await closeSettings(A, B); await A.p.waitForTimeout(1500);   // (the first meeting settles)
    const twin = async i => ikOf(B.p, await A.p.evaluate(i => window.__board21.state.insts.get(i).wid, i)), mbB = await twin(mb), ytB = await twin(yt);
    const top = (d, i) => d.p.evaluate(i => window.__board21.focusWin(i), i), same = async (i, j) => await data(A, i) === await data(B, j);
    // a video
    await top(A, yt); await ytShow(A.p, 'https://youtu.be/dQw4w9WgXcQ', yt);
    ok(await eventually(async () => loads.B.some(x => /embed/.test(x)), 5000), `a video shown on the laptop shows on the smartboard (${loads.B.join(', ')})`);
    // a website
    await top(A, mb); const go = async (d, i, a) => { if (await F(d, i).locator('#typed').isHidden()) await F(d, i).locator('#shown').click(); await F(d, i).locator('#typed').fill(a); await F(d, i).locator('#typed').press('Enter'); };
    await go(A, mb, 'maps.example/one');
    ok(await eventually(async () => loads.B.includes('maps.example/one'), 5000), 'and so does a website');
    await A.p.waitForTimeout(3500);   // (titles and icons come, and are saved)
    const n = JSON.stringify([loads.A.length, loads.B.length]);
    ok(await same(mb, mbB) && await same(yt, ytB), 'both devices agree on both windows');
    // moved, resized, and changes elsewhere: nothing loads again
    for (const [i, how] of [[yt, 'title'], [mb, 'title'], [mb, 'corner']]) { await top(A, i); const g = await grab(A, i, how); await g.move(-70, how === 'title' ? 40 : -60, 14); await A.p.waitForTimeout(150); await g.up(); await A.p.waitForTimeout(500); }
    const note = await addWin(A.p, 'notes'); await F(A, note).locator('body').click({ position: { x: 60, y: 60 } }); await A.p.keyboard.type('Watch to 2:10', { delay: 20 });
    ok(await eventually(async () => (await data(B, await twin(note) || 'x')).includes('2:10'), 3000), 'a note taken meanwhile is there');
    ok(JSON.stringify([loads.A.length, loads.B.length]) === n, `no video or website loaded again on either (${n}, then ${JSON.stringify([loads.A.length, loads.B.length])})`);
    // Zoom waits for Done, and never loads the website again
    await top(A, mb); const was = await data(B, mbB);
    await F(A, mb).locator('#zoom').click(); await A.p.waitForTimeout(500);
    const z = await F(A, mb).locator('#glass, #stage').first().boundingBox(); await A.p.mouse.move(z.x + z.width / 2, z.y + z.height / 2); await A.p.keyboard.down('Control'); await A.p.mouse.wheel(0, -300); await A.p.keyboard.up('Control'); await A.p.waitForTimeout(1200);   // (many rounds, once the wheel’s own 250 ms is over)
    ok(await data(A, mb) !== was && await data(B, mbB) === was, 'Zoom: the laptop saves it as it goes, and the smartboard keeps its view');
    await F(A, mb).locator('#zdone').click();
    ok(await eventually(async () => await same(mb, mbB) && await data(B, mbB) !== was, 2500) && JSON.stringify([loads.A.length, loads.B.length]) === n, 'Done: the zoom is there, and the website stayed where it was');
    // while the smartboard zooms, news from the laptop doesn't end it
    await top(B, mbB); await F(B, mbB).locator('#zoom').click(); await B.p.waitForTimeout(500);
    await go(A, mb, 'maps.example/two'); await A.p.waitForTimeout(1200);   // (many rounds: nothing must come of it)
    ok(await F(B, mbB).locator('#zdone').isVisible() && !loads.B.includes('maps.example/two'), 'the smartboard is in Zoom: a website opened on the laptop waits');
    await F(B, mbB).locator('#zdone').click();
    ok(await eventually(async () => loads.B.includes('maps.example/two'), 4000) && await eventually(() => same(mb, mbB), 2500), 'and opens there at Done');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],
  // Some widgets save by themselves: a Timer at time's up, a Task Timer's activity that ends, a To Do that follows it, the
  // weather, a new widget's first settings. Two live devices each do it, and hear the other's at once: it must settle.
  ['Live sync in real time: every widget on both devices, a Timer and a Task Timer that end on both, a To Do that follows, and a pick: each settles, and nothing saves in a loop', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    for (const d of [A, B]) await stubWeather(d.c);
    const ik = {}, all = await A.p.evaluate(() => window.__board21.catalog().filter(w => !w.external && !w.devOnly && !w.dev).map(w => w.id));
    for (const w of all) ik[w] = await addWin(A.p, w);
    await pairLive(A, B); await closeSettings(A, B); await A.p.waitForTimeout(3000);   // (every widget starts, and saves its first settings)
    const look = d => d.p.evaluate(async () => [window.__board21.live.stats.sent, Object.fromEntries((await window.__board21.store.getAll()).filter(r => /^(data|conf|inst|pin|pdata|pconf|board):/.test(r.key)).map(r => [r.key, r.rev]))]);
    const quiet = async (what, ms = 3000) => {
      const a0 = await look(A), b0 = await look(B); await A.p.waitForTimeout(ms); const a1 = await look(A), b1 = await look(B);
      const by = (x, y) => Object.keys(y[1]).filter(k => x[1][k] !== y[1][k]).join(' ') || 'nothing';
      ok(by(a0, a1) === 'nothing' && by(b0, b1) === 'nothing' && a1[0] - a0[0] <= 1 && b1[0] - b0[0] <= 1, `${what}: then quiet (saved: ${by(a0, a1)} on the laptop, ${by(b0, b1)} on the smartboard)`);
    };
    const save = (d, i, src) => F(d, i).locator('html').evaluate((_, src) => Board21.save(new Function('return ' + src)()), src).then(() => d.p.evaluate(i => { const W = window.__board21; W.state.wins.get(i).post('data', { data: W.state.data.get(i), reason: 'remote' }); }, i));
    const twin = async i => ikOf(B.p, await A.p.evaluate(i => window.__board21.state.insts.get(i).wid, i)), same = async i => await data(A, i) === await data(B, await twin(i));
    ok(all.length > 12, `${all.length} widgets open on both`); await quiet('all opened');   // (nothing for 3 s)
    await save(A, ik.timer, '({ duration: 60000, remaining: 60000, endsAt: Date.now() + 1500 })'); await A.p.waitForTimeout(3000);   // (the Timer ends 1.5 s on)
    ok(await eventually(() => same(ik.timer), 3000), 'a Timer ends on both, and both agree'); await quiet('a Timer ended');   // (nothing for 3 s)
    const four = [['📚', 'Reading', 20, '#4f8ef7'], ['🔢', 'Math', 10, '#a78bfa']], tt = ik['task-timer'], todo = ik.todo;
    await save(A, tt, `(${JSON.stringify(ttPlan(four))})`);
    if (!await eventually(() => A.p.evaluate(i => window.__board21.state.wins.get(i).menuItems.some(m => m.id === 'follow'), todo), 4000)) throw new Error('To Do has no Follow Task Timer row');
    await A.p.evaluate(i => window.__board21.focusWin(i), todo); await menu(A, todo, 'follow');
    ok(await eventually(async () => (await data(A, todo)).includes('Reading') && await same(todo), 3000), 'a To Do follows a Task Timer, on both');
    await save(A, tt, `(${JSON.stringify(ttRun(2500, 0, four))})`);
    ok(await eventually(async () => { const v = JSON.parse(await data(A, tt))[0]; return (v.alarm || v.activeIndex === 1) && await same(tt) && await same(todo); }, 8000), `its first activity ends on both, and both agree (${(await data(A, tt)).replace(/.*"activeIndex"/, '"activeIndex"').slice(0, 120)})`);
    await A.p.waitForTimeout(1500); await quiet('the activity ended');   // (the next activity starts, then nothing for 3 s)
    await save(A, ik['name-picker'], `({ names: ['Ava', 'Ben', 'Cam', 'Dee'] })`); await A.p.evaluate(i => window.__board21.focusWin(i), ik['name-picker']); await A.p.waitForTimeout(600);
    await F(A, ik['name-picker']).locator('#go').click(); await A.p.waitForTimeout(300);
    ok(await eventually(() => same(ik['name-picker']), 1500), 'a pick is on both at once, so both screens play it'); await A.p.waitForTimeout(7000); await quiet('a pick');   // (the show plays to its end, then nothing for 3 s)
    // Carrots: Start, and then each step, show on both.
    const car = async d => F(d, d === A ? ik.carrots : await twin(ik.carrots)).locator('html').evaluate(() => { const s = window.__carrots && window.__carrots.state(); return s && s.up ? `${s.mode} ${s.count} of ${s.goal}` : 'nothing'; }).catch(() => 'nothing');
    const both = (want, ms = 4000) => eventually(async () => await car(A) === want && await car(B) === want, ms), tapCar = async d => { const i = d === A ? ik.carrots : await twin(ik.carrots); await d.p.evaluate(i => window.__board21.focusWin(i), i); await F(d, i).locator('#win').click(); };
    await F(A, ik.carrots).locator('html').evaluate(() => { Carrots.host.begin({ mode: 'volcano', goal: 5 }, 'new'); });
    ok(await both('volcano 0 of 5', 10000), `a Carrot started on the laptop starts on both (${await car(A)}, ${await car(B)})`);
    await tapCar(A); const one = await both('volcano 1 of 5'); await A.p.waitForTimeout(900); await tapCar(B);
    ok(one && await both('volcano 2 of 5'), `a step on either one shows on both (${await car(A)}, ${await car(B)})`); await quiet('steps in Carrots');   // (nothing for 3 s)
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],
  ['Live sync in real time: a second tab on the laptop (its edit held, also one open before going live, its drags, its end, and a page replaced under it)', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] }), long = d => d.p.evaluate(() => Object.assign(window.__board21.link.waits, { busy: 12000, focus: 60000, race: 1500 }));
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const a = await addWin(A.p, 'this-or-that'), t = await addWin(A.p, 'traffic-light'), n = await addWin(A.p, 'name-picker'); await A.p.waitForTimeout(600);
    const tab = async () => { const p = await A.c.newPage(); p.on('pageerror', e => errors.push('tab 2: ' + e.message)); await p.goto(A.p.url()); await p.waitForFunction(() => window.__board21 && window.__board21.store.loaded && window.__board21.live.started, null, { timeout: 15000 }); await p.waitForTimeout(900); const d = { c: A.c, p, label: 'tab 2' }; await long(d); return d; };
    const twin = async i => ikOf(B.p, await A.p.evaluate(i => window.__board21.state.insts.get(i).wid, i)), word = (d, i) => F(d, i).locator('#edit .card[data-side="a"] .word');
    // Edit opened in the second tab, then the first goes live
    let C = await tab(); await menu(C, a, 'edit');
    await pairLive(A, B); await closeSettings(A, B); await long(A); await long(B); await A.p.waitForTimeout(900);
    const b = await twin(a), tb = await twin(t);
    await word(C, a).fill('Tacos'); await A.p.waitForTimeout(1200);   // (many rounds: nothing must come of it)
    ok((await data(A, a)).includes('Tacos') && !(await data(B, b)).includes('Tacos'), 'an edit in the second tab, open before the first went live, is held');
    await F(C, a).locator('#done').click();
    ok(await eventually(async () => (await data(B, b)).includes('Tacos'), 2500), 'and goes over at Done');
    // the second tab closes with Edit open
    await menu(C, a, 'edit'); await word(C, a).fill('Soup'); await A.p.waitForTimeout(700);
    ok(!(await data(B, b)).includes('Soup'), 'held again');
    await C.p.close();
    ok(await eventually(async () => (await data(B, b)).includes('Soup'), 4000), 'that tab closes: what it saved goes over');
    await F(B, b).locator('#face .card[data-side="b"] .tap').click();
    ok(await eventually(async () => await data(A, a) === await data(B, b), 2500), 'and the smartboard’s votes come again');
    // a drag there, and a reload in the middle of it
    C = await tab(); const saved = await kept(B, tb), g = await grab(C, t); await g.move(-170, 90); await A.p.waitForTimeout(250);
    const mid = await box(B, tb); await C.p.reload();
    ok(mid !== saved && await eventually(async () => await box(B, tb) === saved, 2500), `a drag in the second tab shows too, and its page reloading calls it off (${mid}, then ${await box(B, tb)})`);
    // a page replaced in the first tab, with an edit open in the second
    await C.p.waitForFunction(() => window.__board21 && window.__board21.live && window.__board21.live.started, null, { timeout: 15000 }); await C.p.waitForTimeout(900);
    await menu(C, n, 'edit'); await F(C, n).locator('#list').fill('Half\nTyped'); await A.p.waitForTimeout(800);
    await A.p.evaluate(async () => { const W = window.__board21, x = await W.buildExport(); x.instances.find(i => i.widgetId === 'name-picker').data = { names: ['Ava', 'Ben', 'Cam'] }; await W.applyImport(x, 'replace'); });
    await A.p.waitForTimeout(1500);   // (the second tab reads the board again)
    const names = d => d.p.evaluate(async () => (await window.__board21.store.getAll()).filter(r => /^data:.*name-picker/.test(r.key)).map(r => (r.value.names || []).join()).join(' | '));
    ok(await names(A) === 'Ava,Ben,Cam' && await eventually(async () => await names(B) === 'Ava,Ben,Cam', 3000), `a file opened in the first tab: the second’s half-typed names never save over it (${await names(A)})`);
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [A, B]) await d.c.close();
  }],
  ['Live sync in real time: an editor let go holds again at the next key, a move that comes late is dropped, news waiting costs nothing, and two people in one note get one copy', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['this-or-that', 'traffic-light', 'notes']);
    // let go after 5 minutes, then typed in again
    await menu(A, a[0], 'edit'); const word = F(A, a[0]).locator('#edit .card[data-side="a"] .word'); await word.fill('Rice');
    await A.p.evaluate(() => { const E = window.__board21.edits, was = E.idle; E.idle = -1; E.tick(); E.idle = was; });
    ok(await eventually(async () => (await data(B, b[0])).includes('Rice'), 2500), 'an editor left alone lets go');
    await word.fill('Rice and beans'); await A.p.waitForTimeout(900);
    ok(!(await data(B, b[0])).includes('beans'), 'typed in again, it’s held again');
    // news waits for the edit, and costs no rounds meanwhile
    // (counted from the vote: one round left from the typing, one as the vote comes, and one a second later, then none)
    await A.p.evaluate(() => { const L = window.__board21.link, f = L.attempt; window.__n = 0; L.attempt = function () { window.__n++; return f.apply(this, arguments); }; });
    await F(B, b[0]).locator('#face .card[data-side="b"] .tap').click();
    await A.p.waitForTimeout(5000);   // (long enough to tell: it was a round a second, so 5 or more)
    const rounds = await A.p.evaluate(() => window.__n);
    ok(rounds >= 1 && rounds <= 3, `a vote waits for the open edit: ${rounds} rounds in 5 s`);
    await F(A, a[0]).locator('#done').click();
    ok(await eventually(async () => (await data(B, b[0])).includes('beans') && await data(A, a[0]) === await data(B, b[0]), 2500), 'and both agree at Done');
    // a move that comes after the drag was called off: the second channel has no order
    const was = await kept(B, b[1]), late = await A.p.evaluate(ik => { const W = window.__board21, w = W.state.wins.get(ik), n = Date.now(), m = (n, e, x) => ({ op: 'move', p: W.state.board.uid, w: w.inst.wid, s: W.state.board.scale || 0.8, r: [x, 90, 170, 420], n, e }); return [m(n, 0, 60), m(n + 2, 2, 80), m(n + 1, 0, 70)]; }, a[1]);
    await B.p.evaluate(l => { for (const m of l) window.__board21.live.gotNow(m); }, late); await B.p.waitForTimeout(400);
    ok(await box(B, b[1]) === was, `called off, then a late move: it stays at its saved place (${await box(B, b[1])})`);
    // both type in one note at once, stop, and type on; then both leave it
    for (const [d, ik] of [[A, a[2]], [B, b[2]]]) { await d.p.evaluate(ik => window.__board21.focusWin(ik), ik); await F(d, ik).locator('body').click({ position: { x: 60, y: 60 } }); }
    for (let i = 0; i < 3; i++) { await Promise.all([A.p.keyboard.type(` laptop${i}`, { delay: 40 }), B.p.keyboard.type(` board${i}`, { delay: 40 })]); await A.p.waitForTimeout(2200); }   // (longer than the 1.5 s a typed window waits)
    ok(await winsOf(A) === 3 && await winsOf(B) === 3 && (await data(B, b[2])).includes('board0 board1 board2') && (await data(A, a[2])).includes('laptop0 laptop1 laptop2'), 'both type in one note at once, on and off: each keeps their own words, and no window comes up');
    for (const d of [A, B]) await d.p.mouse.click(640, 700);
    const notes = d => d.p.evaluate(() => [...window.__board21.state.insts].filter(([, i]) => i.widgetId === 'notes' && i.open).map(([k]) => (window.__board21.state.data.get(k) || {}).text).sort().join(' | '));
    ok(await eventually(async () => await winsOf(A) === 4 && await winsOf(B) === 4 && await notes(A) === await notes(B), 8000) && /board2/.test(await notes(A)) && /laptop2/.test(await notes(A)), `once they leave it, both notes are on both, one of them a copy (${await notes(A)})`);
    await end();
  }],
  ['Live sync in real time: with Board Sync on, an edit stays held while a dropped connection comes back by itself', async browser => {
    const errors = [], server = matchServer({ mode: 'new' }), dev = async (l, o) => { const d = await liveDev(browser, l, errors, server, o); await autoWaits(d.p); await d.p.evaluate(() => { window.__board21.history.cfgv.skipOpen = true; }); return d; };
    const S = await dev('Room 3 smartboard', { screen: { width: 3840, height: 2160 } }), L = await dev('Room 3 laptop'), a = await addWin(L.p, 'this-or-that');
    const up = d => d.p.evaluate(() => { const L = window.__board21.live; return L.open() && !!L.dc && L.dc.readyState === 'open'; }).catch(() => false);
    await linkFolder(L.p); ok(await eventually(async () => !!(await liveRecord(L.p)), 5000), 'the laptop’s live file is in the folder');
    await deliver(L.p, S.p, { files: [await ownFile(L.p), await liveName(L.p)] }); await linkFolder(S.p); await syncNow(S.p); await deliver(S.p, L.p);
    const pump = async (ms = 20000) => { for (const stop = Date.now() + ms; Date.now() < stop; await L.p.waitForTimeout(600)) { if (await up(L) && await up(S)) return true; await deliver(L.p, S.p, { files: [await liveName(L.p)] }); await deliver(S.p, L.p, { files: [await liveName(S.p)] }); } return false; };
    ok(await pump(), 'two devices on one folder go live by themselves'); await L.p.waitForTimeout(1500);   // (the first round settles)
    const b = await ikOf(S.p, await L.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, a)), word = F(L, a).locator('#edit .card[data-side="a"] .word');
    await L.p.evaluate(ik => window.__board21.focusWin(ik), a); await menu(L, a, 'edit'); await word.fill('Half typed'); await L.p.waitForTimeout(1200);   // (many rounds)
    ok(!(await data(S, b)).includes('Half typed'), 'an edit on the laptop is held');
    server.drop(S.label); server.drop(L.label); await L.p.waitForTimeout(300);
    await L.p.evaluate(() => { const pc = window.__board21.live.pc; if (pc) pc.close(); });
    ok(await eventually(async () => !(await up(L)), 5000) && await pump(40000), 'the Wi-Fi drops, and they come back by themselves'); await L.p.waitForTimeout(2000);   // (its rounds)
    ok(!(await data(S, b)).includes('Half typed'), 'the edit, still open, is still held');
    await F(L, a).locator('#done').click();
    ok(await eventually(async () => (await data(S, b)).includes('Half typed'), 3000), 'and goes over at Done');
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    for (const d of [S, L]) await d.c.close();
  }],
  ['Live sync in real time: one device rings', async browser => {
    const errors = [], { A, B, a, b, end } = await pair(browser, errors, ['timer']);
    const ring = (d, ik) => d.p.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return JSON.parse(w.ringSig || 'null'); }, ik);
    ok(await eventually(async () => { const x = await ring(A, a[0]), y = await ring(B, b[0]); return !!x && !!y && x.device !== y.device && x.smartboard === y.device && y.smartboard === y.device; }, 4000), `live with no folder, both know the smartboard rings (${JSON.stringify([await ring(A, a[0]), await ring(B, b[0])])})`);
    await openSettings(A.p); await A.p.click('#settings [data-act="live-stop"]'); await A.p.click('#modal .modal-actions .btn.danger');
    ok(await eventually(async () => await ring(A, a[0]) === null, 4000), `stopped, each rings its own again`);
    await end();
  }]
  ];
};
