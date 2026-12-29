// Live sync, what one device does shows on the other (board.js, Twins and LiveBulk): page turns, and every kind of thing
// the Player shows. Two devices, paired with a code as a teacher does. 21Cast's matching service is a stand-in in Node
// (lib.js, matchServer), and so are YouTube and Vimeo. Websites, and Google's files, are in live-websites.js.
'use strict';
module.exports = T => {
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  const { fs, path, ok, addWin, ikOf, eventually, matchServer, liveDev, pairLive, ytShow, picFile, sendFiles, TESTS_DIR, VID, V1 } = T;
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
