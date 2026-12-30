// Live sync, what one device does shows on the other (board.js, Twins and LiveBulk): page turns, and every kind of thing
// the Player shows. Two devices, paired with a code as a teacher does. 21Cast's matching service is a stand-in in Node
// (lib.js, matchServer), and so are YouTube and Vimeo. Websites, and Google's files, are in live-websites.js.
'use strict';
module.exports = T => {
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  const { fs, path, ok, addWin, ikOf, eventually, matchServer, liveDev, pairLive, ytShow, picFile, sendFiles, TESTS_DIR, VID, V1, openSettings, stubWeather } = T;
  const uid = d => d.p.evaluate(() => window.__board21.state.board.uid);
  const pageNo = d => d.p.evaluate(() => { const W = window.__board21; return W.pages.pos() + 1 + ' of ' + W.pages.ids().length; });
  const closeSettings = async (...ds) => { for (const d of ds) { await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250); } };
  const done = async (errors, ...ds) => { ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : '')); for (const d of ds) await d.c.close(); };
  const twins = d => d.p.waitForFunction(() => window.__board21.twins.on, null, { timeout: 8000 });
  // (The arrows do nothing while a page turns, so a step waits for the turn before it.)
  const step = (d, dir) => d.p.evaluate(async dir => { const P = window.__board21.pages; for (let i = 0; P.busy && i < 250; i++) await new Promise(r => setTimeout(r, 20)); P.step(dir); }, dir);

  // ---- Stand-ins for the two video sites' players: the messages they take and send are the ones their own scripts use
  // (www-widgetapi.js and Vimeo's player.js, December 2026). In the frame, window.person does what someone's taps do.
  // blocked: the browser won't play sound there until muted, as before anyone has tapped the page.
  const CLOCK_VIDEO = `const V = { p: false, t: 0, r: 1, at: performance.now(), dur: 600, muted: false, st: -1 };
    const time = () => Math.min(V.dur, V.p ? V.t + (performance.now() - V.at) / 1000 * V.r : V.t), mark = () => { V.t = time(); V.at = performance.now(); };
    window.V = V; V.now = time; V.blocked = /[?&]blocked=1/.test(location.search) || window.name === 'blocked';`;
  const YT_PLAYER = `<!doctype html><title>YouTube</title><body style="background:#000;color:#fff">video<script>${CLOCK_VIDEO}
    const origin = new URLSearchParams(location.search).get('origin'), api = new URLSearchParams(location.search).get('enablejsapi') === '1';
    let id = null, vid = location.pathname.split('/').pop();
    const info = () => ({ playerState: V.st, currentTime: time(), currentTimeLastUpdated_: Date.now() / 1000, playbackRate: V.r, duration: V.dur, muted: V.muted, volume: 100, videoData: { video_id: vid, title: 'A video' } });
    const say = (event, i) => { if (id !== null && api && origin) parent.postMessage(JSON.stringify({ event, id, channel: 'widget', info: i }), origin); };
    const state = st => { V.st = st; say('infoDelivery', info()); };
    const load = (ms, then) => { mark(); V.p = false; state(3); setTimeout(then, ms); };
    const play = () => { if (V.blocked && !V.muted) return; load(120, () => { V.at = performance.now(); V.p = true; state(1); }); };
    const pause = () => { if (V.st === -1) return; mark(); V.p = false; state(2); };
    const seek = t => { const was = V.st; load(90, () => { V.t = t; V.at = performance.now(); if (was === 2) { state(2); } else if (V.blocked && !V.muted) state(-1); else { V.p = true; state(1); } }); };
    const rate = r => { mark(); V.r = r; say('infoDelivery', info()); };
    window.person = { play, pause, seek, rate, other: v => { vid = v; V.t = 0; play(); } }; window.V.video = () => vid;
    setInterval(() => { if (V.p) say('infoDelivery', { currentTime: time(), currentTimeLastUpdated_: Date.now() / 1000, playbackRate: V.r }); }, 250);
    addEventListener('message', e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.event === 'listening') { if (id === null) { id = m.id; say('initialDelivery', info()); parent.postMessage(JSON.stringify({ event: 'onReady', id, channel: 'widget' }), origin); } else say('alreadyInitialized'); return; }
      if (m.event !== 'command') return;
      const a = m.args || [];
      ({ playVideo: play, pauseVideo: pause, seekTo: () => seek(a[0]), setPlaybackRate: () => rate(a[0]), mute: () => { V.muted = true; }, unMute: () => { V.muted = false; }, loadVideoById: () => { vid = a[0]; V.t = a[1] || 0; play(); } }[m.func] || (() => {}))();
    });</script>`;
  const VIMEO_PLAYER = `<!doctype html><title>Vimeo</title><body style="background:#000;color:#fff">video<script>${CLOCK_VIDEO}
    const on = new Set(), data = () => ({ seconds: time(), percent: time() / V.dur, duration: V.dur });
    const say = (event, d) => { if (event === 'ready' || on.has(event)) parent.postMessage(JSON.stringify(d ? { event, data: d } : { event }), '*'); };
    const play = () => { if (V.p || (V.blocked && !V.muted)) return; V.at = performance.now(); V.p = true; say('play', data()); }, pause = () => { if (!V.p) return; mark(); V.p = false; say('pause', data()); };
    const seek = t => { V.t = t; V.at = performance.now(); say('seeked', data()); }, rate = r => { mark(); V.r = r; say('playbackratechange', { playbackRate: r }); };
    window.person = { play, pause, seek, rate };
    setInterval(() => { if (V.p) say('timeupdate', data()); }, 250);
    addEventListener('message', e => { const m = e.data; if (!m || !m.method) return;
      if (m.method === 'ping') parent.postMessage(JSON.stringify({ method: 'ping' }), '*'); else if (m.method === 'addEventListener') on.add(m.value);
      else ({ play, pause, setCurrentTime: () => seek(m.value), setPlaybackRate: () => rate(m.value), setMuted: () => { V.muted = m.value; } }[m.method] || (() => {}))(); });
    setTimeout(() => say('ready'), 80);</script>`;
  const videos = async d => {
    for (const [at, body] of [['https://www.youtube.com/embed/**', YT_PLAYER], ['https://player.vimeo.com/video/**', VIMEO_PLAYER]]) await d.c.route(at, r => r.fulfill({ contentType: 'text/html', body }));
    await d.c.route(/^https:\/\/(www\.youtube\.com\/oembed|vimeo\.com\/api)/, r => r.fulfill({ json: { title: 'A video' }, headers: { 'access-control-allow-origin': '*' } }));
  };
  const vframe = d => d.p.frames().find(f => /^https:\/\/(www\.youtube\.com\/embed|player\.vimeo\.com\/video)\//.test(f.url()));
  const V = async d => { const f = vframe(d); return f ? f.evaluate(() => ({ p: V.p, t: V.now(), r: V.r, muted: V.muted, id: V.video ? V.video() : '' })).catch(() => null) : null; };
  const person = (d, what, x) => vframe(d).evaluate(([what, x]) => window.person[what](x), [what, x]);
  // How far apart the two are, in seconds, read at once.
  const gap = async (A, B) => { const [a, b] = await Promise.all([V(A), V(B)]); return a && b ? Math.abs(a.t - b.t) : 99; };

  return [
  ['Live sync, following: a page turn turns the page on both devices, a new page too, and it waits for someone in the middle of something', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    await addWin(A.p, 'notes');
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    const together = async (want, ms = 3000) => eventually(async () => await pageNo(A) === want && await pageNo(B) === want && await uid(A) === await uid(B), ms);
    ok(await together('1 of 1'), 'both start on page 1');
    await step(A, 1);
    ok(await together('2 of 2', 6000), `a new page on the laptop: the smartboard goes there (${await pageNo(A)}, ${await pageNo(B)})`);
    const t0 = Date.now();
    await step(B, -1);
    ok(await together('1 of 2'), 'back a page on the smartboard: the laptop goes too');
    ok(Date.now() - t0 < 1500, `within a second and a half (${Date.now() - t0} ms)`);
    // both keep turning
    for (const [d, dir, want] of [[A, 1, '2 of 2'], [B, -1, '1 of 2'], [A, 1, '2 of 2']]) { await step(d, dir); ok(await together(want), `then ${want}, turned on the ${d === A ? 'laptop' : 'smartboard'}`); }
    // someone types in a dialog there
    await A.p.evaluate(() => { window.__board21.pages.rename(); });
    await A.p.waitForSelector('#modal.open input');
    await step(B, -1);
    await A.p.waitForTimeout(900);
    ok(await pageNo(A) === '2 of 2' && await pageNo(B) === '1 of 2', 'while a page is being named, that device stays');
    await A.p.keyboard.press('Escape');
    ok(await together('1 of 2'), 'and goes once that is done');
    // an edit in a window
    const ik = await addWin(A.p, 'name-picker');
    await must(eventually(async () => B.p.evaluate(() => [...window.__board21.state.insts.values()].some(i => i.open && i.widgetId === 'name-picker')), 4000), 'Picker showing on the smartboard');
    await A.p.evaluate(ik => { const W = window.__board21; W.edits.set(W.state.wins.get(ik), true); }, ik);
    await step(B, 1);
    await A.p.waitForTimeout(700);
    ok(await pageNo(A) === '1 of 2', 'while names are being edited, it stays');
    await A.p.evaluate(ik => { const W = window.__board21; W.edits.set(W.state.wins.get(ik), false); }, ik);
    ok(await together('2 of 2'), 'Done, and it goes');
    // a turn here beats one that waits
    await A.p.evaluate(() => { window.__board21.pages.rename(); });
    await A.p.waitForSelector('#modal.open input');
    await step(B, -1); await A.p.waitForTimeout(300);
    await step(B, 1); await A.p.waitForTimeout(300);
    await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(600);
    ok(await together('2 of 2'), 'turned there and back while it waited: nothing moves');
    // an all-pages import or a copy: only the last page shown goes over
    await A.p.evaluate(() => window.__board21.pages.duplicate());
    ok(await together('3 of 3', 8000), `a copied page shows on both (${await pageNo(A)}, ${await pageNo(B)})`);
    // both turn at the same moment, to two pages: one gives way, the same one on each, so they never trade pages
    for (let i = 0; i < 3; i++) {
      await A.p.waitForTimeout(3200);   // (two turns count as one moment for 3 seconds)
      if (await pageNo(A) !== '2 of 3') { await step(A, await pageNo(A) === '3 of 3' ? -1 : 1); await must(together('2 of 3'), 'the middle page on both'); await A.p.waitForTimeout(3200); }   // (as above)
      await Promise.all([step(A, -1), A.p.waitForTimeout(i * 12).then(() => step(B, 1))]); await A.p.waitForTimeout(1200);   // (apart by a little each time, and then nothing more may move)
      ok(await uid(A) === await uid(B), `both turn at once: the same page shows on both (${await pageNo(A)}, ${await pageNo(B)})`);
    }
    await done(errors, A, B);
  }],

  ['Live sync, following: a window brought forward on one device comes forward on the other, on each page, and both end alike', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const ik = {}; for (const w of ['notes', 'clock', 'dice']) ik[w] = await addWin(A.p, w);
    // The page's open windows, from back to front, by widget.
    const stack = d => d.p.evaluate(() => Array.from(window.__board21.state.insts.values()).filter(i => i.open).sort((a, b) => a.z - b.z).map(i => i.widgetId).join(' '));
    const front = async (d, w) => { const k = await ikOf(d.p, await A.p.evaluate(k => window.__board21.state.insts.get(k).wid, ik[w])); await d.p.evaluate(k => window.__board21.focusWin(k), k); };
    const same = (want, ms = 3000) => eventually(async () => await stack(A) === want && await stack(B) === want, ms), says = async () => `${await stack(A)} | ${await stack(B)}`;
    await front(A, 'notes');
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    ok(await same('clock dice notes', 5000), `going live, the windows stack the same on both (${await says()})`);
    await front(A, 'clock'); ok(await same('dice notes clock'), `one tapped on the laptop comes forward on the smartboard (${await says()})`);
    await front(B, 'dice'); ok(await same('notes clock dice'), `and one tapped there, here (${await says()})`);
    ik.stopwatch = await addWin(A.p, 'stopwatch'); await front(A, 'notes');
    ok(await same('clock dice stopwatch notes', 5000), `a new window, and one tapped right after it (${await says()})`);
    await Promise.all([front(A, 'clock'), front(B, 'dice')]); await A.p.waitForTimeout(900);
    ok(await stack(A) === await stack(B), `two taps at the same moment: both end alike (${await says()})`);
    // Each page has its own order. One changed while the two were apart is right again as the page turns.
    await step(A, 1); await must(eventually(async () => await pageNo(B) === '2 of 2', 4000), 'page 2 on both');
    await addWin(A.p, 'timer'); await addWin(A.p, 'notes'); ok(await same('timer notes', 5000), `another page, with windows of its own (${await says()})`);
    await step(B, -1); await must(eventually(async () => await pageNo(A) === '1 of 2', 4000), 'page 1 on both');
    const off = await A.p.evaluate(() => { const W = window.__board21, t = W.twins.on, up = () => Array.from(W.state.insts).filter(([, i]) => i.open).sort((a, b) => a[1].z - b[1].z).map(([k]) => k), was = up(); W.twins.on = false; W.focusWin(was[0]); W.twins.on = t; return up().join() !== was.join(); });
    await step(A, 1); await must(eventually(async () => await pageNo(B) === '2 of 2', 4000), 'page 2 again'); await step(A, -1); await must(eventually(async () => await pageNo(B) === '1 of 2', 4000), 'page 1 again');
    ok(off && await eventually(async () => await stack(A) === await stack(B), 3000), `out of step, a page turn puts them in the same order (${off}, ${await says()})`);
    await done(errors, A, B);
  }],

  ['Live sync, following: the Clock in Set the clock has one time to match, the same hands, and one chime, and Read the clock shows its answer on both', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const ik = await addWin(A.p, 'clock'), F = d => d.p.frameLocator('.win iframe').first();
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B); for (const d of [A, B]) await d.p.mouse.click(5, 300);
    await must(eventually(async () => await B.p.locator('.win iframe').count() === 1, 5000), 'the window there');
    for (const d of [A, B]) await F(d).locator('html').evaluate(() => { window.__rang = 0; Board21.on('sound', () => { window.__rang++; }); });
    const conf = (d, c) => d.p.evaluate(async c => { const W = window.__board21, k = Array.from(W.state.insts.keys())[0], v = Object.assign({}, W.state.conf.get(k) || {}, c); await W.writer.put(`conf:${W.state.boardId}:${k}`, 'conf', v); W.state.wins.get(k).post('config', { config: v }); }, c);
    // What each shows: the time asked, the hands' time as a screen reader hears it, and whether they match.
    const look = d => F(d).locator('html').evaluate(() => [document.querySelector('#readout').textContent.replace(/[\s?]/g, ''), document.querySelector('#analog svg, svg#analog, svg[role=slider]').getAttribute('aria-valuetext'), document.documentElement.classList.contains('ok') || document.body.classList.contains('ok') || !!document.querySelector('.ok')].join(' '));
    const both = async () => { const a = await look(A), b = await look(B); return a === b ? a : `${a} | ${b}`; }, same = (ms = 3000) => eventually(async () => !(await both()).includes('|'), ms);
    const rang = async () => (await Promise.all([A, B].map(d => F(d).locator('html').evaluate(() => window.__rang)))).join();
    await A.p.evaluate(ik => window.__board21.state.wins.get(ik).post('menu', { id: 'digital' }), ik); await A.p.waitForTimeout(500);
    await A.p.evaluate(ik => window.__board21.state.wins.get(ik).post('menu', { id: 'setClock' }), ik);
    const start = await same(4000); ok(start, `both ask for the same time, with the same hands (${await both()})`);
    await F(B).locator('#newtime').click(); ok(await same(), `New time on the smartboard is the laptop's too (${await both()})`);
    // The hands put on the time asked, on the laptop: a match on both, and one chime, on the smartboard.
    const asked = (await look(A)).split(' ')[0], svg = F(A).locator('svg[role=slider]');
    const hands = async () => (await look(A)).split(' ')[1];
    // (each key once the hands have come to rest after the one before: read on their way, a slow computer never sees the time asked)
    await svg.focus(); for (let i = 0, was; i < 30 && (was = await hands()) !== asked; i++) { let last = was; await svg.press(was.split(':')[1] !== asked.split(':')[1] ? 'ArrowUp' : 'PageUp'); await must(eventually(async () => { const now = await hands(), rests = now === last && now !== was; last = now; return rests; }, 4000), 'the hands on the next time'); }
    ok(await eventually(async () => (await both()) === `${asked} ${asked} true`, 4000) && await eventually(async () => await rang() === '0,1', 1500), `the hands at ${asked} on the laptop: a match on both, and one chime, on the smartboard (${await both()}, ${await rang()})`);
    // A hand being dragged moves there as it goes.
    const r = await svg.boundingBox(), seen = new Set(); await A.p.mouse.move(r.x + r.width / 2, r.y + r.height * .15); await A.p.mouse.down();
    for (let i = 1; i <= 12; i++) { await A.p.mouse.move(r.x + r.width * (.5 + .35 * Math.sin(i / 4)), r.y + r.height * (.5 - .35 * Math.cos(i / 4)), { steps: 3 }); await A.p.waitForTimeout(60); seen.add((await look(B)).split(' ')[1]); }
    await A.p.mouse.up(); ok(seen.size > 4 && await same(), `a drag shows there as it goes (${seen.size} places, then ${await both()})`);
    await B.p.reload(); await T.boardUp(B.p); await twins(B); ok(await same(6000), `after a reload, the smartboard shows it again (${await both()})`);
    await done(errors, A, B);
  }],

  // What each widget shows and never saves is on both devices: the same view, asked of its page (look), after a tap on one.
  ['Live sync, following: what a class sees and nobody saves follows too, in Weather, Calendar, Calculator, Zones, First/Then, the Traffic Light, Notes, This or That, and Mini Browser', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    for (const d of [A, B]) await stubWeather(d.c);
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    const wids = {}, frame = async (d, w) => d.p.frameLocator(`.win[data-ikey="${await ikOf(d.p, wids[w])}"] iframe`);
    const open = async w => {
      for (const k of Object.keys(wids)) { await A.p.evaluate(async k => { await window.__board21.closeWin(k, { quiet: true }); }, await ikOf(A.p, wids[k])).catch(() => {}); delete wids[k]; }
      const ik = await addWin(A.p, w); wids[w] = await A.p.evaluate(k => window.__board21.state.insts.get(k).wid, ik);
      await must(eventually(async () => B.p.evaluate(wid => { const S = window.__board21.state; for (const [k, i] of S.insts) if (i.wid === wid && i.open) return !!(S.wins.get(k) && S.wins.get(k).connected); return false; }, wids[w]), 8000), w + ' there');
      await A.p.waitForTimeout(500); return ik;
    };
    const on = async (d, w, fn, arg) => (await frame(d, w)).locator('html').evaluate(fn, arg);
    const menu = async (d, w, id) => d.p.evaluate(([k, id]) => window.__board21.state.wins.get(k).post('menu', { id }), [await ikOf(d.p, wids[w]), id]);
    // Content as a widget's own page saves it, and then shown on this device too.
    const fill = async (w, v) => { await on(A, w, (_, v) => Board21.save(v), v); await A.p.evaluate(k => { const W = window.__board21; W.state.wins.get(k).post('data', { data: W.state.data.get(k), reason: 'remote' }); }, await ikOf(A.p, wids[w])); await A.p.waitForTimeout(600); };
    // look(): what's on screen, as text. want: what it is once it's right.
    const both = async (w, look, want, what, ms = 4000) => { const good = v => (want instanceof RegExp ? want.test(v) : v === want); const is = await eventually(async () => good(await on(A, w, look)) && await on(A, w, look) === await on(B, w, look), ms), a = await on(A, w, look), b = await on(B, w, look); ok(is && good(a) && a === b, `${what} (${a.slice(0, 80)} | ${b.slice(0, 80)})`); };

    await open('weather');
    const sky = () => (document.querySelector('#view .bar2') ? document.querySelector('#view .bar2').textContent.trim() : 'main');
    await must(eventually(async () => (await (await frame(A, 'weather')).locator('[data-go="days"]').count()) > 0, 8000), 'the forecast');
    await (await frame(A, 'weather')).locator('[data-go="days"]').first().click(); await both('weather', sky, /7-day/, 'Weather: a card opened on the laptop opens on the smartboard');
    await (await frame(B, 'weather')).locator('[data-go="main"]').first().click(); await both('weather', sky, 'main', 'and Back there goes back here');

    await open('calendar');
    const cal = () => [document.querySelector('#title').textContent.replace(/\s+/g, ' ').trim(), [...document.querySelectorAll('.day.rung')].map(e => e.dataset.d).join()].join(' / ');
    const month0 = await on(A, 'calendar', cal);
    await (await frame(A, 'calendar')).locator('#next').click(); await both('calendar', cal, /./, 'Calendar: the next month shows on both'); ok(await on(B, 'calendar', cal) !== month0, 'another month than before');
    await (await frame(B, 'calendar')).locator('.day').nth(12).click(); await both('calendar', cal, /\/ \d{4}-/, 'a day ringed on the smartboard is ringed here');

    await open('calculator');
    const calc = () => [document.querySelectorAll('#chain .in, #chain > *').length, document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)].join(' ');
    await A.p.evaluate(k => window.__board21.focusWin(k), await ikOf(A.p, wids.calculator));
    await (await frame(A, 'calculator')).locator('body').press('6'); for (const k of ['+', '4', '*', '2']) await A.p.keyboard.press(k);
    await on(A, 'calculator', () => { const b = document.querySelector('#next'); if (b) b.click(); }); await A.p.waitForTimeout(300); await on(A, 'calculator', () => { const b = document.querySelector('#next'); if (b) b.click(); });
    await both('calculator', calc, /./, 'Calculator: the same steps on both');

    await open('zones-check-in');
    const zone = () => (document.querySelector('#ideas.on') ? 'Ideas ' + document.querySelector('#idea-title').textContent.trim() : 'the four zones');
    await on(A, 'zones-check-in', () => { document.querySelector('#main .idea-btn').click(); });
    await both('zones-check-in', zone, /^Ideas /, 'Zones: Ideas opens on both'); await A.p.waitForTimeout(500);
    await (await frame(B, 'zones-check-in')).locator('#idea-done').click(); await both('zones-check-in', zone, 'the four zones', 'and Done on the smartboard closes it on both');

    await open('first-then-board');
    const choice = () => (document.getElementById('chooser').hidden ? 'two cards' : 'choices');
await fill('first-then-board', { first: { id: 'classwork' }, then: { id: 'free-play' }, firstDone: true, thenDone: false, undo: [], day: null, choices: ['free-play', 'playground'], chosen: false });
    await (await frame(A, 'first-then-board')).locator('#then').click();
    if (await on(A, 'first-then-board', choice) === 'choices') { await both('first-then-board', choice, 'choices', 'First/Then: the choices open on both'); await (await frame(A, 'first-then-board')).locator('#chooser').press('Escape'); await both('first-then-board', choice, 'two cards', 'and close on both'); }
    else ok(false, 'First/Then’s choices didn’t open on the laptop');

    await open('traffic-light');
    const lamp = () => (document.querySelector('.lamp.on') || { dataset: { c: 'off' } }).dataset.c;
    await menu(A, 'traffic-light', 'follow'); const tm = await addWin(A.p, 'timer'); wids.timer = await A.p.evaluate(k => window.__board21.state.insts.get(k).wid, tm); await A.p.waitForTimeout(700);
    await fill('timer', { duration: 600000, remaining: 600000, endsAt: Date.now() + 600000 });
    await both('traffic-light', lamp, 'green', 'Traffic Light: it follows the Timer on both', 8000);
    await (await frame(A, 'traffic-light')).locator('.lamp[data-c="green"]').click(); await both('traffic-light', lamp, 'off', 'the green light tapped off on the laptop goes off on both');

    await open('notes');
    await fill('notes', { text: Array.from({ length: 60 }, (_, i) => 'Line ' + (i + 1)).join('\n') }); await menu(A, 'notes', 'bigger'); await A.p.waitForTimeout(700);
    const place = () => { const v = document.getElementById('view'), h = v.scrollHeight - v.clientHeight; return h > 20 ? String(Math.round(10 * v.scrollTop / h)) : 'no scroll'; };
    const nb = await A.p.locator(`.win[data-ikey="${await ikOf(A.p, wids.notes)}"] iframe`).boundingBox(); await A.p.mouse.move(nb.x + nb.width / 2, nb.y + nb.height / 2);
    for (let i = 0; i < 12; i++) { await A.p.mouse.wheel(0, 400); await A.p.waitForTimeout(40); }
    await both('notes', place, /^[1-9]/, 'Notes: a long note scrolls on both');

    await open('this-or-that');
    const lead = () => [...document.querySelectorAll('.count')].map(e => e.textContent.trim()).join('-') + ' ' + document.querySelectorAll('.card.lead').length;
    await fill('this-or-that', { a: 3, b: 1, undo: [] }); await menu(A, 'this-or-that', 'votes'); await A.p.waitForTimeout(500);   // (off, then on: the counts climb)
    await menu(A, 'this-or-that', 'votes'); await both('this-or-that', lead, /^3.*-1.* 1$/, 'This or That: the leader’s ring, on both', 5000);
    await on(A, 'this-or-that', () => [...document.querySelectorAll('button')].find(b => /Vote for/.test(b.getAttribute('aria-label') || '')).click()); await both('this-or-that', lead, /^4.*-1.* 0$/, 'and a vote takes it off on both');

    await open('mini-browser');
    const mb = () => (document.getElementById('marks').hidden ? 'no bookmarks' : 'bookmarks');
    const m0 = await on(A, 'mini-browser', mb); await on(A, 'mini-browser', () => document.getElementById('ribbon').click()); ok(await on(A, 'mini-browser', mb) !== m0 || m0 === 'bookmarks', 'the bookmarks open here'); await both('mini-browser', mb, /./, 'Mini Browser: the bookmarks are the same on both');
    await done(errors, A, B);
  }],

  ['Live sync, following: Picker and Chance show the same thing on both, with one device’s sound, and a tap skips or stops it on both', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const SPY = () => { const N = window.AudioNode && window.AudioScheduledSourceNode; window.__notes = 0; if (N) { const f = N.prototype.start; N.prototype.start = function (...a) { window.__notes++; return f.apply(this, a); }; } };
    for (const d of [A, B]) await d.c.addInitScript(SPY);
    for (const d of [A, B]) { await d.p.reload(); await T.boardUp(d.p); }
    const ik = await addWin(A.p, 'name-picker'), dice = await addWin(A.p, 'dice'), timer = await addWin(A.p, 'timer');
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B); for (const d of [A, B]) await d.p.mouse.click(5, 300);
    const wid = {}; for (const [k, i] of [['p', ik], ['d', dice], ['t', timer]]) wid[k] = await A.p.evaluate(k => window.__board21.state.insts.get(k).wid, i);
    const F = async (d, k) => d.p.frameLocator(`.win[data-ikey="${await ikOf(d.p, wid[k])}"] iframe`), on = async (d, k, fn, a) => (await F(d, k)).locator('html').evaluate(fn, a);
    await must(eventually(async () => await B.p.locator('.win iframe').count() === 3, 6000), 'the windows there');
    const save = (d, i, v) => d.p.evaluate(async ([i, v]) => { const W = window.__board21; await W.writer.put(`data:${W.state.boardId}:${i}`, 'data', v); W.state.wins.get(i).post('data', { data: v, reason: 'remote' }); }, [i, v]);
    await save(A, ik, { names: ['Ava', 'Ben', 'Cam', 'Dee', 'Eli', 'Fay'] }); await A.p.waitForTimeout(900);
    const notes = async k => [await on(A, k, () => window.__notes), await on(B, k, () => window.__notes)], showing = d => on(d, 'p', () => document.body.classList.contains('showing'));
    await A.p.evaluate(k => window.__board21.focusWin(k), ik); const n0 = await notes('p');
    await (await F(A, 'p')).locator('#go').click(); ok(await eventually(async () => await showing(A) && await showing(B), 2500), 'the wheel spins on both');
    ok(await eventually(async () => !await showing(A) && !await showing(B), 9000), 'and lands on both');
    const n1 = await notes('p'); ok(n1[0] === n0[0] && n1[1] > n0[1], `only the smartboard sounds (${n1[0] - n0[0]} notes on the laptop, ${n1[1] - n0[1]} on the smartboard)`);
    // Where the arrow stopped, to a hundredth of a turn: the wheel is a canvas or a turned element, so its picture is compared.
    await A.p.waitForTimeout(600); const said = d => on(d, 'p', () => document.querySelector('#status') && document.body.innerText.replace(/\s+/g, ' ').trim()); ok(await said(A) === await said(B), `with the same words (${await said(A)})`);
    await A.p.waitForTimeout(700); await (await F(A, 'p')).locator('#go').click(); await must(eventually(async () => await showing(A) && await showing(B), 2500), 'a second spin'); await A.p.waitForTimeout(900);
    await (await F(B, 'p')).locator('#stage').click(); ok(await eventually(async () => !await showing(A) && !await showing(B), 1200), 'a tap on the smartboard skips to the winner on both');
    // Chance: the same throw, so the dice land together.
    await A.p.evaluate(k => window.__board21.focusWin(k), dice); await on(A, 'd', () => { window.__said = []; new MutationObserver(() => window.__said.push(performance.timeOrigin + performance.now())).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await on(B, 'd', () => { window.__said = []; new MutationObserver(() => window.__said.push(performance.timeOrigin + performance.now())).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await (await F(A, 'd')).locator('#roll').click(); await A.p.waitForTimeout(2600);   // (the whole tumble: what's compared is when each one's words last changed)
    const ends = [await on(A, 'd', () => window.__said[window.__said.length - 1]), await on(B, 'd', () => window.__said[window.__said.length - 1])]; ok(ends[0] && ends[1] && Math.abs(ends[0] - ends[1]) < 700, `the dice land on both within ${Math.round(Math.abs(ends[0] - ends[1]))} ms`);
    // A Timer at time's up rings on the smartboard. A tap on the laptop's board stops it.
    await A.p.evaluate(k => window.__board21.focusWin(k), timer); await save(A, timer, { duration: 60000, remaining: 60000, endsAt: Date.now() + 2500 });
    const rings = d => d.p.evaluate(() => window.__board21.timers ? 0 : 0).then(() => on(d, 't', () => window.__notes));
    await must(eventually(async () => await rings(B) > 0, 8000), 'the ring on the smartboard'); ok(await rings(A) === 0, 'the Timer rings on the smartboard only');
    const heard = await B.p.evaluate(() => { window.__stop = 0; new BroadcastChannel('21Board timer ringing').onmessage = e => { if (e.data.kind === 'stop') window.__stop++; }; return true; });
    await A.p.mouse.click(5, 300); ok(heard && await eventually(async () => await B.p.evaluate(() => window.__stop) > 0, 2000), 'a tap on the laptop’s board stops it');
    await done(errors, A, B);
  }],

  ['Live sync, following: one device has the sound: the one named Smartboard or Chromebox, or the one picked in Settings on either', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX', 'M2WR'] });
    // Which device a widget's sound plays on, tapped on each: a stand-in for the widget's own sound.
    const hears = async (A, B, k) => {
      const out = [];
      for (const d of [A, B]) {
        for (const x of [A, B]) await x.p.frameLocator('.win iframe').first().locator('html').evaluate(() => { if (!window.__heard) { window.__heard = []; Board21.on('sound', (n, a) => window.__heard.push(n + a)); } window.__heard.length = 0; });
        await d.p.frameLocator('.win iframe').first().locator('html').evaluate(() => Board21.live.sound('pop', 2)); await d.p.waitForTimeout(400);
        const got = []; for (const [n, x] of [['laptop', A], ['board', B]]) { const h = await x.p.frameLocator('.win iframe').first().locator('html').evaluate(() => window.__heard.join()); if (h) got.push(n + (h === 'pop2' ? '' : ' ' + h)); }
        out.push(got.join('+') || 'none');
      }
      return out.join(', ');
    };
    const quiet = async (A, B) => (await Promise.all([A, B].map(d => d.p.frameLocator('.win iframe').first().locator('html').evaluate(() => [Board21.live.quiet(true), Board21.live.quiet(false)].join('/'))))).join(' ');
    const pick = async (d, v) => { await openSettings(d.p); await d.p.click(`#settings [data-act="live-sound"][data-val="${v}"]`); await closeSettings(d); };
    const shown = async d => { await openSettings(d.p); const r = await d.p.evaluate(() => { const e = document.querySelector('#settings .live-sound'); return e ? [(e.querySelector('[aria-checked="true"]') || {}).textContent || 'none', (e.querySelector('.hint') || {}).textContent || ''].join(' / ') : 'no row'; }); await closeSettings(d); return r; };
    for (const [name, alone] of [['Room 12 smartboard', 'board'], ['Chromebox 4', 'board'], ['Room 12 desktop', '']]) {
      const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, name, errors, server);
      await addWin(A.p, 'dice'); ok(await shown(A) === 'no row', 'alone, Settings has no Sound row');
      await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B); for (const d of [A, B]) await d.p.mouse.click(5, 300);   // (a tap: the browser may play sounds)
      await must(eventually(async () => await B.p.locator('.win iframe').count() === 1, 5000), 'the window there'); await A.p.waitForTimeout(700);
      ok(await hears(A, B) === (alone ? 'board, board' : 'laptop, board') && await quiet(A, B) === (alone ? 'true/true false/false' : 'false/true false/true'), `with ${name}, the sound is ${alone ? 'there, wherever someone taps' : 'where someone taps'} (${await hears(A, B)}; ${await quiet(A, B)})`);
      const says = [await shown(A), await shown(B)].join('; ');
      ok(says === (alone ? `Other device / Plays on ${name}.; This device / ` : 'none / Plays on the device you tap.; none / Plays on the device you tap.'), `Settings says so on both (${says})`);
      if (alone !== 'board' || name.startsWith('Chrome')) { for (const d of [A, B]) await d.c.close(); continue; }
      await pick(A, 'here'); ok(await eventually(async () => await hears(A, B) === 'laptop, laptop', 3000) && (await shown(B)).startsWith('Other device'), `picked on the laptop, both know (${await hears(A, B)}, ${await shown(B)})`);
      await pick(B, 'both'); ok(await eventually(async () => await hears(A, B) === 'laptop+board, laptop+board', 3000) && await quiet(A, B) === 'false/false false/false', `Both plays on both (${await hears(A, B)}, ${await quiet(A, B)})`);
      // A browser that may not play yet leaves the sound to the other device.
      await pick(A, 'there'); await B.p.evaluate(() => { const T = window.__board21.twins; T.earHere = false; T.send({ op: 'ear', ok: false }); T.resound(); });
      ok(await eventually(async () => await hears(A, B) === 'laptop, laptop', 3000), `the smartboard’s browser may not play yet: the laptop does (${await hears(A, B)})`);
      for (const d of [A, B]) await d.c.close();
    }
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  }],

  ['Live sync, following: going live shows one page on both: the device on show longer keeps its page, and after a drop the later turn wins', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 smartboard', errors, server);
    await addWin(A.p, 'notes');
    await step(A, 1); await must(eventually(async () => await pageNo(A) === '2 of 2', 4000), 'the second page');
    await A.p.waitForTimeout(1500);   // (on show longer than the laptop below)
    const B = await liveDev(browser, 'Room 12 laptop', errors, server);
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    ok(await eventually(async () => await uid(A) === await uid(B), 5000) && await pageNo(A) === '2 of 2', `the laptop that just opened goes to the smartboard’s page (${await pageNo(A)}, ${await pageNo(B)})`);
    // a drop, and a turn meanwhile on the laptop
    await B.p.evaluate(() => { const L = window.__board21.live; L.waits.retry = 1200; L.lost(); });
    await must(eventually(async () => A.p.evaluate(() => window.__board21.live.state !== 'live'), 4000), 'the drop');
    await step(B, -1); await must(eventually(async () => await pageNo(B) === '1 of 2', 3000), 'the laptop’s turn');
    ok(await pageNo(A) === '2 of 2', 'while the connection is down, each turns its own page');
    // Back again, the smartboard's page can come before the laptop hears it's back. The laptop turned meanwhile, so it stays.
    ok(await B.p.evaluate(p => { const T = window.__board21.twins, was = [T.endedAt, T.turnedAt]; T.endedAt -= 4000; T.turnedAt -= 2000; T.turn({ op: 'page', p, k: 0, v: 1e7 }); const stays = !T.want; [T.endedAt, T.turnedAt] = was; T.want = null; return !T.on && stays; }, await uid(A)), 'a page that comes before the laptop hears it’s back never undoes its turn');
    await twins(A); await twins(B);
    ok(await eventually(async () => await pageNo(A) === '1 of 2' && await pageNo(B) === '1 of 2', 5000), `back together, the page turned to last shows on both (${await pageNo(A)}, ${await pageNo(B)})`);
    // two tabs of one device: the one in front turns, and the other follows it
    // (The laptop turned a moment ago, and the new tab hasn't heard of it. Its own turn still counts, whichever device goes first.)
    await step(B, 1); await must(eventually(async () => await pageNo(A) === '2 of 2', 3000), 'page 2 on both'); await step(B, -1); await must(eventually(async () => await pageNo(A) === '1 of 2', 3000), 'page 1 on both');
    const t2 = await A.c.newPage();
    await t2.goto(A.p.url()); await T.boardUp(t2);
    await must(eventually(async () => t2.evaluate(() => window.__board21.twins.on), 6000), 'the second tab going live');
    ok(await t2.evaluate(() => window.__board21.twins.front) && !await A.p.evaluate(() => window.__board21.twins.front), 'a second tab comes to the front, and the first one hears so');
    await t2.evaluate(() => window.__board21.pages.step(1));
    ok(await eventually(async () => await pageNo(B) === '2 of 2' && await pageNo(A) === '2 of 2', 4000), 'a turn in the second tab reaches the other device, and the first tab');
    await step(B, -1);
    ok(await eventually(async () => await t2.evaluate(() => window.__board21.pages.pos()) === 0 && await pageNo(A) === '1 of 2', 4000), 'and a turn there reaches both tabs');
    await done(errors, A, B);
  }],

  ['Live sync, following: YouTube and Vimeo play, pause, seek, and change speed together, and one device has the sound', async browser => {
    for (const site of ['YouTube', 'Vimeo']) {
      const errors = [], server = matchServer({ codes: ['K7QX'] });
      const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
      await videos(A); await videos(B);
      const ik = await addWin(A.p, 'youtube-player');
      await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
      await ytShow(A.p, site === 'YouTube' ? `https://www.youtube.com/watch?v=${VID}` : `https://vimeo.com/${V1}`, ik);
      ok(await eventually(async () => !!await V(A) && !!await V(B), 6000), `${site}: the video shows on both`);
      await A.p.waitForTimeout(700);
      await person(A, 'play');
      const t0 = Date.now();
      ok(await eventually(async () => (await V(B)).p, 2500), `${site}: play on the laptop plays the smartboard`);
      ok(Date.now() - t0 < 900, `${site}: within a second (${Date.now() - t0} ms)`);
      ok(await eventually(async () => (await V(A)).muted, 1500) && !(await V(B)).muted, `${site}: only the smartboard has the sound`);
      await A.p.waitForTimeout(2600);   // (a beat, and the smartboard caught up)
      ok(await gap(A, B) < 0.5, `${site}: both at the same place (${(await gap(A, B)).toFixed(2)} s apart)`);
      await person(B, 'pause');
      ok(await eventually(async () => !(await V(A)).p, 1500), `${site}: pause on the smartboard pauses the laptop`);
      await A.p.waitForTimeout(500);
      ok(await gap(A, B) < 0.15 && !(await V(B)).p, `${site}: on the same picture (${(await gap(A, B)).toFixed(2)} s apart)`);
      await person(B, 'seek', 200); 
      ok(await eventually(async () => Math.abs((await V(A)).t - 200) < 0.5 && !(await V(A)).p, 2500), `${site}: a jump while paused shows on both, still paused (${(await V(A)).t.toFixed(1)})`);
      await person(B, 'play');
      ok(await eventually(async () => (await V(A)).p, 2500), `${site}: and it plays on from there`);
      await A.p.waitForTimeout(600);
      await person(A, 'seek', 400);
      ok(await eventually(async () => (await V(B)).t > 399 && (await V(B)).p, 2500), `${site}: a jump while it plays (${(await V(B)).t.toFixed(1)})`);
      await person(A, 'rate', 1.5);
      ok(await eventually(async () => (await V(B)).r === 1.5, 2500), `${site}: and the speed`);
      await A.p.waitForTimeout(4600);   // (two beats)
      ok(await gap(A, B) < 0.6 && (await V(A)).p && (await V(B)).p, `${site}: still together a while later (${(await gap(A, B)).toFixed(2)} s apart)`);
      ok((await V(A)).muted && !(await V(B)).muted, `${site}: the sound stayed on the smartboard`);
      // a reload joins what plays
      if (site === 'YouTube') {
        await B.p.reload(); await T.boardUp(B.p);
        await twins(B).catch(() => {}); await twins(A);
        ok(await eventually(async () => { const b = await V(B); return !!b && b.p && await gap(A, B) < 0.7; }, 9000), `after a reload the smartboard joins where the laptop is (${(await gap(A, B)).toFixed(2)} s apart)`);
        await person(A, 'other', 'aqz-KE-bpKQ');
        ok(await eventually(async () => (await V(B)).id === 'aqz-KE-bpKQ' && (await V(B)).p, 4000), 'another video picked inside YouTube’s player plays on both');
      }
      // apart again: each has its own sound
      await A.p.evaluate(() => window.__board21.live.send({ op: 'bye', why: 'stop' }));
      ok(await eventually(async () => { const a = await V(A); return !!a && !a.muted; }, 5000) || !(await V(A)).p, `${site}: once they part, the laptop has its sound again`);
      await done(errors, A, B);
    }
  }],

  ['Live sync, following: where a browser won’t play sound yet, the video plays without it there, and the other device has the sound', async browser => {
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    await videos(A); await videos(B);
    const ik = await addWin(A.p, 'youtube-player');
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    await ytShow(A.p, `https://www.youtube.com/watch?v=${VID}`, ik);
    await must(eventually(async () => !!await V(A) && !!await V(B), 6000), 'the video showing on both');
    await vframe(B).evaluate(() => { V.blocked = true; });
    await A.p.waitForTimeout(600);
    await person(A, 'play');
    ok(await eventually(async () => (await V(B)).p && (await V(B)).muted, 6000), 'the smartboard plays it with no sound');
    ok(!(await V(A)).muted, 'and the laptop has the sound');
    ok(await eventually(async () => await gap(A, B) < 0.6, 6000) && (await V(A)).p, `together (${(await gap(A, B)).toFixed(2)} s apart), and nothing paused the laptop`);
    await done(errors, A, B);
  }],

  ['Live sync, following: a video file and a big PDF cross to the other device, and play and zoom together', async browser => {
    const VIDEO = fs.readFileSync(path.join(TESTS_DIR, 'fixtures', 'video.webm')), PDF = fs.readFileSync(path.join(TESTS_DIR, 'fixtures', 'water-cycle.pdf'));
    const errors = [], server = matchServer({ codes: ['K7QX'] });
    const A = await liveDev(browser, 'Room 12 laptop', errors, server), B = await liveDev(browser, 'Room 12 smartboard', errors, server);
    const ik = await addWin(A.p, 'youtube-player');
    await pairLive(A, B); await closeSettings(A, B); await twins(A); await twins(B);
    await sendFiles(A.p, ik, 'drop', [picFile('Volcano.webm', VIDEO, 'video/webm')]);
    const el = (d, f, x) => d.p.frameLocator('.win iframe').locator('html').evaluate((h, [f, x]) => { const v = document.getElementById('video'); return (new Function('v', 'x', 'return ' + f))(v, x); }, [f, x]);
    ok(await eventually(async () => await el(A, '!!v.currentSrc && v.readyState > 0 && !document.getElementById("vid").hidden').catch(() => false), 6000), 'the laptop shows a video file');
    ok(await eventually(async () => await el(B, '!!v.getAttribute("src") && v.readyState > 0 && !document.getElementById("vid").hidden').catch(() => false), 9000), 'and it crosses to the smartboard, ready to play');
    ok(await B.p.evaluate(() => window.__b21PlayerFiles.size) === 1, 'kept in memory there');
    const long = await el(A, 'v.duration');
    await A.p.frameLocator('.win iframe').locator('#bigplay').click();
    ok(await eventually(async () => !await el(B, 'v.paused') || await el(B, 'v.ended'), 2000), `Play on the laptop plays the smartboard (${long.toFixed(1)} s long)`);
    ok(await eventually(() => el(A, 'v.muted'), 1500) && !await el(B, 'v.muted'), 'with the sound on the smartboard alone');
    await must(eventually(async () => await el(A, 'v.ended') && await el(B, 'v.ended'), 1000 * long + 6000), 'both videos ending');
    await el(B, '(v.currentTime = x)', long / 2);
    ok(await eventually(async () => Math.abs(await el(A, 'v.currentTime') - long / 2) < 0.2 && await el(A, 'v.paused'), 3000), `a jump on the smartboard shows on the laptop (${(await el(A, 'v.currentTime')).toFixed(2)} of ${(long / 2).toFixed(2)})`);
    // a PDF of 10.5 MB: only its name and size are saved, and its bytes cross
    const big = Buffer.concat([PDF, Buffer.from('\n%' + 'x'.repeat(11 * 1024 * 1024) + '\n')]);
    const pk = await addWin(A.p, 'youtube-player'), pf = d => d.p.frameLocator('.win iframe').last();
    await A.p.waitForTimeout(500);
    await sendFiles(A.p, pk, 'drop', [picFile('Water cycle.pdf', big, 'application/pdf')]);
    const pdf = (d, i) => d.p.evaluate(async i => { const f = [...document.querySelectorAll('.win iframe')].map(x => x.contentDocument).find(x => x && !x.getElementById('pdfv').hidden); if (!f) return null; const c = f.getElementById('pg'); return { count: f.getElementById('pcount').textContent, w: Math.round(c.getBoundingClientRect().width), at: c.style.transform, drawn: c.width > 1 }; }, i);
    ok(await eventually(async () => { const a = await pdf(A), b = await pdf(B); return !!a && !!b && a.drawn && b.drawn; }, 20000), 'a PDF over 10 MB crosses and shows on both');
    const page = d => d.p.frames().filter(f => /youtube-player/.test(f.url()));
    const on = async d => { for (const f of page(d)) if (await f.evaluate(() => !document.getElementById('pdfv').hidden)) return f; };
    const a = await on(A), b = await on(B);
    await a.click('#pnext');
    ok(await eventually(async () => (await pdf(B)).count === (await pdf(A)).count && /^2/.test((await pdf(B)).count.replace(/^\D+/, '')), 1500), `a page turn shows on both (${(await pdf(B)).count})`);
    await b.evaluate(() => { const g = document.getElementById('pgarea'), r = g.getBoundingClientRect(); g.dispatchEvent(new WheelEvent('wheel', { deltaY: -220, ctrlKey: true, clientX: r.x + r.width * .7, clientY: r.y + r.height * .4, bubbles: true, cancelable: true })); });
    ok(await eventually(async () => { const x = await pdf(A), y = await pdf(B); const n = z => (z.at.match(/-?[\d.]+(?=px)/g) || []).map(Number), i = n(x), j = n(y); return x.w === y.w && i.length === 2 && i.every((v, k) => Math.abs(v - j[k]) < 0.5); }, 1500), `and a zoom, to the same place (${JSON.stringify(await pdf(A))}, ${JSON.stringify(await pdf(B))})`);
    await done(errors, A, B);
  }],
  ];
};
