// Live sync with websites: what a person does in a website on one device is done in the same one on the other, by the real
// 21Board Helper in two Chromes (helper/sites/follow.js), in Mini Browser and in the Player's Google files. Every website
// is a stand-in on this computer, real names too (lib.js, helperChrome). helper/test/ checks the Helper's rules in Node.
'use strict';
module.exports = T => {
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  const { fs, path, ok, skip, addWin, eventually, matchServer, liveHelperDev, helperMissing, pairLive, ytShow, TESTS_DIR } = T;
  const VIDEO = fs.readFileSync(path.join(TESTS_DIR, 'fixtures', 'video.webm'));

  // ---- The website. Every kind of thing a page can do with a person's hand, each noting what it did in #log.
  const PAGE = `<!doctype html><title>Class site</title><meta name="viewport" content="width=device-width">
    <style>body{margin:0;font:18px system-ui}section{padding:10px;border-top:1px solid #ccc}button,a,label{display:inline-block;margin:4px;padding:8px}#box{width:300px;height:120px;overflow:auto;background:#eef}#box div{height:900px}
      #slider{position:relative;width:300px;height:30px;background:#ddd;touch-action:none}#knob{position:absolute;left:0;top:0;width:30px;height:30px;background:#06c}#map{width:300px;height:120px;background:#cfc}.tall{height:1400px;background:linear-gradient(#fff,#cde)}</style>
    <section><button id="count">Tapped 0 times</button> <button class="row">Red</button><button class="row">Green</button><button class="row">Blue</button> <a id="two" href="/two?from=one">Page two</a> <a id="tab" href="/tab" target="_blank">New tab</a> <a id="far" href="#end">To the end</a> <button id="spa">Lesson 3</button> <a id="spal" href="/lesson/4">Lesson 4</a></section>
    <section><input id="name" placeholder="Your answer"> <label><input type="checkbox" id="done"> Done</label> <label><input type="radio" name="pick" value="a"> A</label><label><input type="radio" name="pick" value="b"> B</label> <select id="grade"><option>First</option><option>Second</option><option>Third</option></select> <textarea id="notes"></textarea></section>
    <section><form id="login"><input id="user" name="who"><input id="pw" type="password"></form> <input id="card" autocomplete="cc-number"></section>
    <section><form id="post" method="post" action="/sent"><input name="x" value="1"><button id="send">Send</button></form> <form id="ajax"><input id="q"><button>Search</button></form> <button id="sneaky">Send it all</button> <button id="point">Give a point</button> <button id="late">Give one later</button> <button id="ask">Ask</button></section>
    <section><div id="box"><div>Scroll me</div></div><div id="slider"><div id="knob"></div></div><div id="map">Map</div><div id="deep"></div></section>
    <section><video id="film" src="/film.webm" width="200" preload="auto"></video> <button id="play">Play</button> <iframe id="game" src="https://game.example/play" width="320" height="160"></iframe></section>
    <div class="tall">tall</div><div id="end">The end</div><div class="tall">more</div><pre id="log"></pre>
    <script>
      const $ = id => document.getElementById(id), log = t => { $('log').textContent += t + '\\n'; }; let n = 0;
      $('count').onclick = () => { $('count').textContent = 'Tapped ' + (++n) + ' times'; log('count'); };
      document.querySelectorAll('.row').forEach(b => { b.onclick = () => log(b.textContent); });
      const go = p => { history.pushState({}, '', p); document.title = p; log('at ' + p); };
      $('spa').onclick = () => go('/lesson/3'); $('spal').onclick = e => { e.preventDefault(); go('/lesson/4'); }; onpopstate = () => log('pop ' + location.pathname);
      // (as React does: a box's own setter hides what's written to it, and only an input event with a new value counts)
      let last = ''; const P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'), box = $('name');
      Object.defineProperty(box, 'value', { get() { return P.get.call(this); }, set(v) { last = v; P.set.call(this, v); } });
      box.addEventListener('input', () => { const v = P.get.call(box); if (v !== last) { last = v; log('typed ' + v); } });
      for (const id of ['done', 'grade', 'notes', 'user', 'pw', 'card']) $(id).addEventListener('change', e => log(id + ' ' + (e.target.type === 'checkbox' ? e.target.checked : e.target.value)));
      document.querySelectorAll('[name=pick]').forEach(r => { r.onchange = () => log('pick ' + r.value); });
      $('ajax').onsubmit = e => { e.preventDefault(); log('search ' + $('q').value); }; $('sneaky').onclick = () => $('post').submit();
      const post = (url, body) => fetch(url, { method: 'POST', body }).then(r => log('sent ' + url), e => log(e.name + ' ' + url));
      $('point').onclick = () => { log('point'); post('/api/points', '{}'); }; $('late').onclick = () => { log('later'); setTimeout(() => { const x = new XMLHttpRequest(); x.open('POST', '/api/late'); x.onload = () => log('sent late'); x.onabort = () => log('stopped late'); x.send('{}'); }, 200); };
      $('ask').onclick = () => { log('ask'); post('/graphql', JSON.stringify({ query: 'query Class { name }' })); post('/log_event', '{}'); };
      const s = $('slider'), k = $('knob'); k.onpointerdown = e => { k.setPointerCapture(e.pointerId); const x0 = e.clientX - k.offsetLeft; k.onpointermove = m => { k.style.left = Math.max(0, Math.min(270, m.clientX - x0)) + 'px'; }; k.onpointerup = () => { k.onpointermove = null; log('slid'); }; };
      let zoom = 0; $('map').addEventListener('wheel', e => { e.preventDefault(); zoom += e.deltaY; $('map').textContent = 'Map ' + zoom; }, { passive: false });
      const sh = $('deep').attachShadow({ mode: 'closed' }); sh.innerHTML = '<button>Inside</button>'; sh.firstChild.onclick = () => log('inside'); window.deepButton = sh.firstChild;
      $('play').onclick = () => { $('film').play(); }; $('film').loop = true;
      addEventListener('keydown', e => { if (e.target === document.body && /^Arrow/.test(e.key)) { e.preventDefault(); log(e.key + ' ' + e.keyCode); } });
    </script>`;
  const GAME = `<!doctype html><title>Game</title><style>body{margin:0;font:16px system-ui;height:900px}</style><button id="hit">Hit 0</button><script>let n = 0; document.getElementById('hit').onclick = e => { e.target.textContent = 'Hit ' + ++n; };</script>`;
  // Google's page for a deck: which slide shows is in its address, as its viewer keeps it (December 2026).
  const DECK = `<!doctype html><title>Deck</title><style>body{margin:0;background:#fff;font:60px system-ui;height:100vh}</style><div id="s"></div><script>
    const ids = ['id.p', 'id.g1a_0_5', 'id.g2b_0_9', 'id.g3c']; let i = Math.max(0, ids.indexOf(new URLSearchParams(location.search).get('slide')));
    const show = () => { document.getElementById('s').textContent = 'Slide ' + (i + 1); const u = new URL(location.href); u.searchParams.set('slide', ids[i]); history.replaceState(null, '', u.href); }; show();
    const next = d => { i = Math.max(0, Math.min(3, i + d)); show(); }; document.onclick = () => next(1); document.onkeydown = e => { if (e.keyCode === 39) next(1); if (e.keyCode === 37) next(-1); };
    onpopstate = () => { const j = ids.indexOf(new URLSearchParams(location.search).get('slide')); if (j >= 0) { i = j; show(); } };</script>`;
  const DOC = `<!doctype html><title>Doc</title><style>body{margin:0}#pages{height:100vh;overflow:auto}#pages div{height:1100px;border-bottom:1px solid}</style><div id="pages"><div>1</div><div>2</div><div>3</div></div>`;
  const site = asks => (q, r, u) => {
    const send = (body, h = {}, st = 200) => { r.writeHead(st, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, h)); r.end(body); };
    if (q.method === 'POST') { asks.push('post ' + u.pathname); q.resume(); return send('<!doctype html><title>Sent</title><h1>Sent</h1>'); }
    if (/\.(png|ico)$/.test(u.pathname)) return send('', {}, 404);
    if (u.pathname === '/film.webm') { const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : VIDEO.length - 1; r.writeHead(m ? 206 : 200, { 'Content-Type': 'video/webm', 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${VIDEO.length}` }); return r.end(VIDEO.subarray(a, b + 1)); }
    if (u.hostname === 'game.example') return send(GAME);
    if (u.hostname === 'docs.google.com') return send(DECK);
    if (u.hostname === 'drive.google.com') return send(DOC);
    if (u.hostname === 'other.example') return send(PAGE.replace('Class site', 'Other site').replace('Your answer', 'Other'));
    if (u.pathname === '/two') return send(`<!doctype html><title>Two</title><h1>Two</h1><a id="three" href="/three">Three</a><div style="height:3000px"></div>`);
    if (/^\/(three|tab)/.test(u.pathname)) return send(`<!doctype html><title>${u.pathname}</title><h1>${u.pathname}</h1><div style="height:3000px"></div>`);
    send(PAGE);
  };
  // Another, where one of the two devices is signed in, and what's sent is kept apart by device.
  const EDITS = `<!doctype html><title>Class site</title><style>body{margin:0;font:18px system-ui}button,input,select,a{margin:4px;padding:8px}#editor{min-height:40px;border:1px solid}</style>
    <div id="editor" contenteditable>Old letter</div><ul id="list"><li>Ana <button>Remove</button></li><li>Ben <button>Remove</button></li><li>Cal <button>Remove</button></li></ul>
    <button id="later">Archive</button> <button id="retry">Save</button> <button id="beacon">Read</button> <button id="chat">Say hello</button> <button id="quiz">Answer</button> <select id="sel"><option>Absent</option><option>Here</option></select> <span id="said"></span>
    <p><input id="pw" type="password"> <button id="eye">Show</button> <input id="code" name="code" placeholder="Verification code"> <input id="passage" name="passage-answer"></p><a id="enter" href="/enter">Sign in</a> <a id="dash" href="/dash">My classes</a>
    <script>const $ = id => document.getElementById(id), post = u => fetch(u, { method: 'POST', body: '{}' });
      $('editor').onkeydown = () => { window.keys = 1; };
      const wire = () => document.querySelectorAll('#list button').forEach(b => { b.onclick = () => { window.removed = b.parentElement.firstChild.data.trim(); }; }); wire();
      $('later').onclick = () => setTimeout(() => post('/api/later'), 1500);
      const save = k => post('/api/retry').catch(() => { $('said').textContent = 'Could not save'; if (k) setTimeout(() => save(k - 1), 700); }); $('retry').onclick = () => setTimeout(() => save(2), 60);
      $('beacon').onclick = () => navigator.sendBeacon('/api/beacon', 'x'); $('sel').onchange = () => post('/api/pick');
      const s = new WebSocket('wss://class.example/live'); $('chat').onclick = () => s.send('hello');
      let right = 0; $('quiz').onclick = async () => { $('quiz').disabled = true; right += +(await (await post('/api/answer')).json()).right; $('quiz').disabled = false; $('quiz').textContent = right + ' right'; };
      let slow; $('editor').addEventListener('input', () => { clearTimeout(slow); slow = setTimeout(() => fetch('/api/letter', { method: 'POST', body: $('editor').innerText }), 1500); });
      $('eye').onclick = () => { $('pw').type = $('pw').type === 'password' ? 'text' : 'password'; };</script>`;
  const PRIVATE = (who, asks) => (q, r, u) => {
    const send = (body, h = {}, st = 200) => { r.writeHead(st, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, h)); r.end(body); };
    if (/\.(png|ico)$/.test(u.pathname)) return send('', {}, 404);
    asks.push(who + ' ' + u.pathname);
    if (q.method === 'POST') { q.resume(); return u.pathname === '/api/answer' ? send('{"right":1}', { 'Content-Type': 'application/json' }) : send('ok'); }
    if (u.pathname === '/enter') return send(who === 'B' ? '<!doctype html><title>In</title><h1>Signing in</h1>' : '<!doctype html><title>In</title><script>setTimeout(() => location.replace("/callback#access_token=SECRET123&token_type=bearer"), 200)</script>');
    if (u.pathname === '/callback') return send('<!doctype html><title>Back</title><h1>Signed in</h1>');
    if (u.pathname === '/dash') return who === 'B' ? send('', { Location: '/login' }, 302) : send('<!doctype html><title>Dash</title><h1>My classes</h1><textarea id="answer"></textarea><div style="height:3000px">long</div>');
    if (u.pathname === '/login') return send('<!doctype html><title>Log in</title><h1>Log in</h1><form method="post" action="/login"><input id="user" name="user"><input type="password"><button>Log in</button></form>');
    send(EDITS);
  };
  const web = async (d, host = /^https:\/\/(class|other)\.example\//) => { const f = d.p.frames().find(x => host.test(x.url())); if (!f) throw new Error('no website'); return f; };
  const type = async (d, a) => { const f = d.p.frames().find(x => /mini-browser\/index\.html/.test(x.url())); await f.click('#shown').catch(() => {}); await f.fill('#typed', a); await f.press('#typed', 'Enter'); };
  // Where a thing in a frame is on the screen: the board draws its windows smaller, and a website in one smaller again.
  // (Playwright's own clicks miss in a frame drawn smaller, inside another website's.)
  const onScreen = async (f, sel, fx = 0.5, fy = 0.5) => {
    const el = typeof sel === 'string' ? await f.locator(sel).first().elementHandle() : sel;
    await el.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) e.scrollIntoView({ block: 'center', behavior: 'instant' }); });
    let pt = await el.evaluate((e, [fx, fy]) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width * fx, y: r.y + r.height * fy }; }, [fx, fy]);
    for (let g = f; g.parentFrame(); g = g.parentFrame()) { const h = await g.frameElement(); pt = await h.evaluate((e, pt) => { const r = e.getBoundingClientRect(), k = r.width / e.offsetWidth; return { x: r.x + pt.x * k, y: r.y + pt.y * k }; }, pt); }
    return pt;
  };
  const to = async (d, f, sel, fx, fy) => { const p = await onScreen(f, sel, fx, fy); await d.p.mouse.move(p.x - 1, p.y); await d.p.mouse.move(p.x, p.y); await d.p.waitForTimeout(120); return p; };   // (a wheel goes where Chrome last saw the mouse)
  const tap = async (d, f, sel, fx, fy) => { const p = await to(d, f, sel, fx, fy); await d.p.mouse.click(p.x, p.y); };
  const mini = d => d.p.frames().find(x => /mini-browser\/index\.html/.test(x.url()));
  const log = async d => (await web(d)).evaluate(() => document.getElementById('log').textContent.trim().split('\n').filter(Boolean).join(' | ')).catch(() => '');
  const both = async (A, B, f, ms = 2500) => eventually(async () => { const [a, b] = await Promise.all([f(A), f(B)]); return a === b && a !== null; }, ms);
  const closeSettings = async (...ds) => { for (const d of ds) { await d.p.keyboard.press('Escape'); await d.p.waitForTimeout(250); } };
  const suite = (title, fn, opts = {}) => [title, async () => {
    const why = await helperMissing(); if (why) return skip(why);
    const errors = [], asks = [], server = matchServer({ codes: ['K7QX'] }), ds = [];
    try {
      const of = opts.site || (() => site(asks)), A = await liveHelperDev(of('A', asks), 'Room 12 laptop', errors, server); ds.push(A);
      const B = await liveHelperDev(of('B', asks), 'Room 12 smartboard', errors, server, opts.b); ds.push(B);
      await pairLive(A, B); await closeSettings(A, B);
      for (const d of ds) await d.p.waitForFunction(() => window.__board21.twins.on, null, { timeout: 8000 });
      await fn(A, B, asks);
      ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    } finally { for (const d of ds) await d.close(); }
  }];
  const open = async (A, B, a = 'class.example/', rect = { x: 60, y: 60, w: 1100, h: 640 }) => {
    const ik = await addWin(A.p, 'mini-browser');
    await A.p.evaluate(([ik, r]) => window.__board21.setRect(ik, r), [ik, rect]);
    await must(eventually(async () => !!mini(A) && !!mini(B), 6000), 'Mini Browser on both devices');
    await type(A, a);
    ok(await both(A, B, async d => (await web(d)).evaluate(() => document.readyState + document.title).catch(() => null), 8000), 'a website opened on the laptop opens on the smartboard');
    await A.p.waitForTimeout(700);
    return ik;
  };

  return [
  suite('Live sync, websites: scrolls, taps, words, choices, drags, and keys in Mini Browser show on both devices', async (A, B, asks) => {
    await open(A, B);
    const a = await web(A), b = await web(B), tapOn = (f, s) => tap(f === a ? A : B, f, s);
    // scroll, on either
    const y = async d => (await web(d)).evaluate(() => Math.round(scrollY));
    await to(A, a, '#count'); await A.p.mouse.wheel(0, 900);
    ok(await eventually(async () => await y(A) > 800 && await y(A) === await y(B), 2500), `a scroll on the laptop (${await y(A)}, ${await y(B)})`);
    await to(B, b, '.tall'); await both(A, B, y); await B.p.waitForTimeout(400); const y0 = await y(B); await B.p.mouse.wheel(0, -500);
    ok(await eventually(async () => await y(A) < y0 - 400 && await y(A) === await y(B), 2000), `and on the smartboard (${await y(A)}, ${await y(B)})`);
    // streamed, not only at the end
    await b.evaluate(() => { window.__n = 0; addEventListener('scroll', () => window.__n++); });
    await to(A, a, '.tall', 0.3);
    for (let i = 0; i < 12; i++) { await A.p.mouse.wheel(0, 30); await A.p.waitForTimeout(25); }
    await both(A, B, y); const steps = await b.evaluate(() => window.__n);
    ok(steps >= 5, `it scrolls along as the laptop does (${steps} steps)`);
    await to(A, a, '#box'); await A.p.mouse.wheel(0, 300);
    const inBox = async d => (await web(d)).evaluate(() => document.getElementById('box').scrollTop);
    ok(await eventually(async () => await inBox(A) > 200 && await inBox(A) === await inBox(B), 2500), 'a part of the page that scrolls by itself');
    // taps
    await tapOn(a, '#count'); await tapOn(a, '#count'); await tapOn(b, '#count');
    ok(await both(A, B, async d => (await web(d)).locator('#count').innerText()) && await a.locator('#count').innerText() === 'Tapped 3 times', `taps on either device count on both (${await a.locator('#count').innerText()}, ${await b.locator('#count').innerText()})`);
    await tapOn(a, '.row:nth-of-type(3)');
    ok(await eventually(async () => / Green$/.test(await log(B)), 1500), 'the right one of three alike');
    await tapOn(a, await a.evaluateHandle(() => window.deepButton));
    ok(await eventually(async () => /inside/.test(await log(B)), 1500), 'a button a page keeps out of reach (closed shadow DOM)');
    // words and choices
    await tapOn(a, '#name'); await A.p.keyboard.type('photosynthesis', { delay: 25 });
    ok(await eventually(async () => await b.locator('#name').inputValue() === 'photosynthesis' && /typed photosynthesis/.test(await log(B)), 1500), 'words typed in a box, and the page there hears them');
    await tapOn(a, 'label:has(#done)');
    ok(await eventually(async () => await b.locator('#done').isChecked(), 1500) && await a.locator('#done').isChecked(), 'a tick, by its label');
    await tapOn(b, '#done');
    ok(await eventually(async () => !await a.locator('#done').isChecked(), 4500) && !await b.locator('#done').isChecked(), 'and off again from the other, once the laptop’s typing pauses');
    await tapOn(a, '[name=pick][value=b]'); await a.locator('#grade').selectOption('Third');
    ok(await eventually(async () => await b.locator('[name=pick][value=b]').isChecked(), 1500), 'one of two choices');
    // (Playwright's selectOption isn't a person's: a real one goes by the keyboard)
    await a.locator('#grade').focus(); await A.p.keyboard.press('ArrowUp');
    ok(await eventually(async () => await b.locator('#grade').inputValue() === 'Second' && await a.locator('#grade').inputValue() === 'Second', 1500), `a pick from a list (${await b.locator('#grade').inputValue()})`);
    // never: a password, the form it's in, or a card number
    await tapOn(a, '#user'); await A.p.keyboard.type('teacher'); await tapOn(a, '#pw'); await A.p.keyboard.type('secret1'); await tapOn(a, '#card'); await A.p.keyboard.type('4111'); await A.p.keyboard.press('Tab');
    await A.p.waitForTimeout(500);
    ok(await b.evaluate(() => ['user', 'pw', 'card'].every(id => !document.getElementById(id).value)), 'a password, the name beside it, and a card number stay on the laptop');
    // a drag, a map, and keys
    const k = await to(A, a, '#knob');
    await A.p.mouse.down(); await A.p.mouse.move(k.x + 60, k.y, { steps: 8 });
    const left = d => web(d).then(f => f.evaluate(() => Math.round(document.getElementById('knob').offsetLeft)));
    ok(await eventually(async () => Math.abs(await left(A) - await left(B)) <= 3 && await left(B) > 20, 1500), `mid-drag, the slider moves on both (${await left(A)}, ${await left(B)})`);
    await A.p.mouse.move(k.x + 100, k.y, { steps: 6 }); await A.p.mouse.up();
    ok(await eventually(async () => await left(A) === await left(B) && /slid$/.test(await log(B)), 1500), `and it’s let go at the same place (${await left(A)}, ${await left(B)})`);
    await to(A, a, '#map'); await A.p.mouse.wheel(0, 120); await A.p.mouse.wheel(0, 120);
    ok(await eventually(async () => await a.locator('#map').innerText() === 'Map 240' && await b.locator('#map').innerText() === 'Map 240', 2500), `the wheel over a map (${await a.locator('#map').innerText()}, ${await b.locator('#map').innerText()})`);
    await tapOn(a, '.tall'); await A.p.keyboard.press('ArrowRight');
    ok(await eventually(async () => /ArrowRight 39$/.test(await log(B)), 1500), 'a key, as a game or a slideshow hears it');
    // a frame inside the website
    const ga = A.p.frames().find(f => /game\.example/.test(f.url())), gb = B.p.frames().find(f => /game\.example/.test(f.url()));
    await a.evaluate(() => document.getElementById('game').scrollIntoView({ block: 'center' })); await b.evaluate(() => document.getElementById('game').scrollIntoView({ block: 'center' }));
    await tap(A, ga, '#hit'); await A.p.waitForTimeout(200); await tap(B, gb, '#hit');
    ok(await eventually(async () => await ga.locator('#hit').innerText() === 'Hit 2' && await gb.locator('#hit').innerText() === 'Hit 2', 1500), 'a game in a frame inside the website');
    // forms: a search the page handles runs on both, one that posts is sent once
    await tapOn(a, '#q'); await A.p.keyboard.type('volcano'); await A.p.keyboard.press('Enter');
    ok(await eventually(async () => /search volcano$/.test(await log(B)), 1500) && (await log(B)).split('search').length === 2, 'a search, by Enter, once');
    // a tap that sends something is sent once, by the device where it was tapped
    await tapOn(a, '#point'); await tapOn(a, '#late'); await A.p.waitForTimeout(1200);   // (a second copy would have been sent by then)
    const n = x => asks.filter(q => q === 'post ' + x).length;
    ok(n('/api/points') === 1 && /point \| sent \/api\/points/.test(await log(B)), `a tap that gives a point gives one, and both show the website’s answer (${n('/api/points')}, ${(await log(B)).slice(-60)})`);
    ok(n('/api/late') === 1 && /later \| sent late$/.test(await log(B)), `so does one that sends a moment later (${n('/api/late')})`);
    await tapOn(b, '#point');
    ok(await eventually(async () => n('/api/points') === 2, 1500), 'and a person at the smartboard can give one right after');
    await tapOn(a, '#ask');
    ok(await eventually(async () => n('/graphql') === 2, 2000) && n('/log_event') === 1, `a tap that only asks for something asks on both, and what it notes goes once (${n('/graphql')}, ${n('/log_event')})`);
    await tapOn(a, '#sneaky'); await A.p.waitForTimeout(1200);   // (a second copy would have been sent by then)
    ok(n('/sent') === 1, `a form the page sends by itself, once (${n('/sent')})`);
    ok(await a.evaluate(() => document.title) === 'Sent' && await b.evaluate(() => document.title) === 'Class site', 'and the smartboard stays on it');
    await mini(A).click('#back'); await must(eventually(async () => await (await web(A)).evaluate(() => document.title) === 'Class site', 4000), 'Back from the form'); await A.p.waitForTimeout(900);
    const c = await web(A); asks.length = 0;
    await tap(A, c, '#send'); await A.p.waitForTimeout(1500);   // (a second copy would have been sent by then)
    ok(asks.filter(x => x === 'post /sent').length === 1, `a form that posts is sent once (${asks.join(', ')})`);
    ok(await c.evaluate(() => document.title) === 'Sent', 'and the laptop goes on');
  }),

  suite('Live sync, websites: links, Back, Forward, Refresh, Zoom, and a video in Mini Browser show on both devices', async (A, B, asks) => {
    const ik = await open(A, B);
    const at = d => web(d).then(f => f.evaluate(() => location.pathname + location.search)).catch(() => null), title = d => web(d).then(f => f.evaluate(() => document.title)).catch(() => null);
    await tap(A, await web(A), '#two');
    ok(await both(A, B, at, 4000) && await at(B) === '/two?from=one', `a link (${await at(A)}, ${await at(B)}, ${JSON.stringify(A.asked.slice(-4))})`);
    await tap(B, await web(B), '#three');
    ok(await both(A, B, at, 4000) && await at(A) === '/three', 'and one on the smartboard');
    await A.p.waitForTimeout(600); await mini(A).click('#back');
    ok(await eventually(async () => await at(A) === '/two?from=one' && await at(B) === '/two?from=one', 4000), `Back (${await at(A)}, ${await at(B)})`);
    await A.p.waitForTimeout(600); await mini(B).click('#fwd');
    ok(await eventually(async () => await at(A) === '/three' && await at(B) === '/three', 4000), `Forward, from the smartboard (${await at(A)}, ${await at(B)})`);
    await A.p.waitForTimeout(600); await mini(A).click('#back'); await A.p.waitForTimeout(900); await mini(A).click('#back');
    ok(await eventually(async () => await title(A) === 'Class site' && await title(B) === 'Class site', 4000), 'Back again, to the start');
    await A.p.waitForTimeout(800);
    await tap(A, await web(A), '#spa');
    ok(await both(A, B, at) && await at(B) === '/lesson/3' && /at \/lesson\/3$/.test(await log(B)) && (await log(B)).split('at /lesson/3').length === 2, `a view the page changes to by itself, once (${await log(B)})`);
    await tap(A, await web(A), '#tab');
    ok(await both(A, B, at, 4000) && await at(B) === '/tab', 'a new-tab link, in the window on both');
    await A.p.waitForTimeout(600); await mini(A).click('#back');
    await must(eventually(async () => await title(B) === 'Class site' || /lesson/.test(await at(B) || ''), 4000), 'Back to the first page'); await A.p.waitForTimeout(800);
    // Refresh
    for (const d of [A, B]) await (await web(d)).evaluate(() => { window.__old = 1; });
    await mini(A).click('#re');
    ok(await eventually(async () => { const o = await Promise.all([A, B].map(d => web(d).then(f => f.evaluate(() => window.__old || 0)).catch(() => 1))); return o.every(x => x === 0); }, 5000), 'Refresh loads it again on both');
    await A.p.waitForTimeout(900);
    // a video in the page: the smartboard has the sound
    const film = (d, f) => web(d).then(w => w.evaluate(f => (new Function('v', 'return ' + f))(document.getElementById('film')), f)).catch(() => null);
    await must(eventually(async () => await film(A, 'v.readyState > 2') && await film(B, 'v.readyState > 2'), 5000), 'the video loading');
    await tap(A, await web(A), '#play');
    ok(await eventually(async () => await film(B, '!v.paused') && await film(A, '!v.paused'), 2500), 'a video plays on both');
    ok(await eventually(async () => await film(A, 'v.muted') && !await film(B, 'v.muted'), 1500), 'with the sound on the smartboard alone');
    // Zoom shows as it's made
    const scale = d => mini(d).evaluate(() => +(new DOMMatrix(getComputedStyle(document.getElementById('site')).transform).a).toFixed(2));
    const was = await scale(B);
    await mini(A).click('#zoom'); await A.p.waitForTimeout(300); await mini(A).click('#plus'); await mini(A).click('#plus');
    ok(await eventually(async () => await scale(B) === await scale(A) && await scale(B) > was, 1500), `Zoom shows on the smartboard before Done (${was} to ${await scale(B)})`);
    ok(!await mini(B).evaluate(() => !document.getElementById('zrow').hidden), 'with none of its buttons there');
    await mini(A).click('#zreset'); await mini(A).click('#zdone');
    ok(await eventually(async () => await scale(B) === was, 2000), 'and Reset takes it off');
    // the smartboard reloads, and goes to where the laptop is
    await A.p.waitForTimeout(500); await tap(A, await web(A), '#two'); await both(A, B, at, 4000);
    await to(A, await web(A), 'h1'); await A.p.mouse.wheel(0, 700); await A.p.waitForTimeout(500);
    await B.p.reload(); await T.boardUp(B.p);
    ok(await eventually(async () => await at(B) === '/two?from=one' && Math.abs(await (await web(B)).evaluate(() => scrollY) - await (await web(A)).evaluate(() => scrollY)) < 3, 15000), `after a reload the smartboard is on the laptop’s page, at the same place (${await at(B)})`);
    ok(await A.p.evaluate(ik => window.__board21.state.data.get(ik).url, ik) === 'https://class.example/', 'what’s saved is still the website as it was opened');
  }),

  suite('Live sync, websites: a Google Slides deck and a Drive file in the Player turn and scroll together', async (A, B) => {
    const ik = await addWin(A.p, 'youtube-player');
    await ytShow(A.p, 'https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit', ik);
    const deck = d => d.p.frames().find(f => /docs\.google\.com\/presentation/.test(f.url())), slide = d => deck(d).evaluate(() => document.getElementById('s').textContent).catch(() => null);
    ok(await eventually(async () => !!deck(A) && !!deck(B) && await slide(A) === 'Slide 1' && await slide(B) === 'Slide 1', 8000), 'a deck shows on both');
    await A.p.waitForTimeout(900);
    await tap(A, deck(A), 'body');
    ok(await eventually(async () => await slide(A) === 'Slide 2' && await slide(B) === 'Slide 2', 2000), `the next slide, by a tap (${await slide(A)}, ${await slide(B)})`);
    await B.p.waitForTimeout(400); await tap(B, deck(B), 'body'); await A.p.waitForTimeout(800);
    ok(await slide(A) === 'Slide 3' && await slide(B) === 'Slide 3', `and from the smartboard, one slide each time (${await slide(A)}, ${await slide(B)})`);
    await A.p.keyboard.press('ArrowLeft'); await A.p.waitForTimeout(700);
    ok(await slide(A) === 'Slide 2' && await slide(B) === 'Slide 2', `back, by the keyboard (${await slide(A)}, ${await slide(B)})`);
    // out of step, a turn brings them together
    await deck(B).evaluate(() => { history.replaceState(null, '', location.href.replace(/slide=[^&]+/, 'slide=id.p')); dispatchEvent(new PopStateEvent('popstate')); });
    await tap(A, deck(A), 'body'); 
    ok(await eventually(async () => await slide(A) === await slide(B), 2000), `out of step, one turn puts them on the same slide (${await slide(A)}, ${await slide(B)})`);
    await ytShow(A.p, 'https://drive.google.com/file/d/1ZyXwVuTsRqPoNmLkJiHgFeDcBa9876543210/view', ik).catch(() => {});
    const doc = d => d.p.frames().find(f => /drive\.google\.com/.test(f.url()));
    if (!await eventually(async () => !!doc(A) && !!doc(B), 3000)) await A.p.evaluate(ik => { const W = window.__board21; W.writer.put(`data:${W.state.boardId}:${ik}`, 'data', { source: 'drive', videoId: '1ZyXwVuTsRqPoNmLkJiHgFeDcBa9876543210', videoUrl: 'https://drive.google.com/file/d/1ZyXwVuTsRqPoNmLkJiHgFeDcBa9876543210/view', history: [] }); W.state.wins.get(ik).post('data', { data: W.state.data.get(ik) }); }, ik);
    ok(await eventually(async () => !!doc(A) && !!doc(B), 8000), 'a Drive file shows on both');
    await A.p.waitForTimeout(900);
    await to(A, doc(A), '#pages'); await A.p.mouse.wheel(0, 800);
    ok(await eventually(async () => { const y = await Promise.all([A, B].map(d => doc(d).evaluate(() => document.getElementById('pages').scrollTop))); return y[0] > 500 && y[0] === y[1]; }, 2500), 'and scrolls on both');
  }),

  suite('Live sync, websites: what stays on one device: writing in an editor, passwords shown, codes, keys in an address, a sign-in, a save, and a page turn while someone types', async (A, B, asks) => {
    for (const [d, w] of [[A, 'A'], [B, 'B']]) await d.c.routeWebSocket(/class\.example/, ws => { ws.onMessage(m => asks.push(w + ' ws ' + m)); });
    await open(A, B);
    await A.p.evaluate(() => window.__board21.pages.step(1)); await must(eventually(async () => B.p.evaluate(() => window.__board21.pages.pos() === 1), 6000), 'the second page'); await A.p.evaluate(() => window.__board21.pages.step(-1)); await must(eventually(async () => B.p.evaluate(() => window.__board21.pages.pos() === 0), 6000), 'the first page again');
    await must(eventually(async () => (await Promise.all([A, B].map(d => web(d).then(f => f.locator('#editor').count()).catch(() => 0)))).every(Boolean), 8000), 'the website there again'); await A.p.waitForTimeout(700);
    const a = await web(A); let b = await web(B); const n = x => ['A', 'B'].map(w => asks.filter(q => q === w + ' ' + x).length).join(' '), at = d => web(d).then(f => f.evaluate(() => location.pathname + location.search + location.hash)).catch(() => null);
    // an editor: its words don't go over, and neither does a key that would change the copy and save it
    await tap(A, a, '#editor'); await A.p.keyboard.type('Dear families'); await A.p.keyboard.press('Enter'); await A.p.keyboard.type('Thank you'); await A.p.waitForTimeout(700);
    ok(/Dear families\s+Thank you/.test(await a.locator('#editor').innerText()) && await b.locator('#editor').innerText() === 'Old letter' && !await b.evaluate(() => window.keys), 'writing in an editor, and Enter there, stay on the laptop');
    // the smartboard has an old letter now: its first tap loads the page again
    await b.evaluate(() => { window.old = 1; }); await tap(B, b, '#quiz').catch(() => {}); await A.p.waitForTimeout(1500);   // (nothing may be sent meanwhile)
    ok(await eventually(async () => !await (await web(B)).evaluate(() => window.old).catch(() => 1), 4000) && n('/api/answer') === '0 0', `the smartboard loads the page again before anyone works on its old copy (${n('/api/answer')})`);
    ok(/^[1-9]\d* 0$/.test(n('/api/letter')), `and the letter is saved by the laptop alone (${n('/api/letter')})`);
    await must(eventually(async () => await (await web(B)).locator('#editor').count() === 1, 5000), 'the page there again'); await A.p.waitForTimeout(700); b = await web(B);
    // the right row, where the lists differ
    await b.evaluate(() => { const li = document.createElement('li'); li.innerHTML = 'Zoe <button>Remove</button>'; document.getElementById('list').prepend(li); wire(); });
    await tap(A, a, '#list li:nth-of-type(2) button');
    ok(await eventually(async () => await b.evaluate(() => window.removed) === 'Ben', 2000) && await a.evaluate(() => window.removed) === 'Ben', `Remove, on the row that says the same (${await a.evaluate(() => window.removed)}, ${await b.evaluate(() => window.removed)})`);
    // sent once: a save that waits, one that tries again, a list that saves as it's picked, a beacon, and a chat on a socket
    for (const id of ['#later', '#retry', '#beacon', '#chat']) await tap(A, a, id);
    await a.locator('#sel').focus(); await A.p.keyboard.press('ArrowDown'); await A.p.waitForTimeout(3200);   // (a second copy would have been sent by then)
    ok(['/api/later', '/api/retry', '/api/beacon', '/api/pick', 'ws hello'].every(x => n(x) === '1 0'), `each is sent once, by the laptop (${['/api/later', '/api/retry', '/api/beacon', '/api/pick', 'ws hello'].map(n).join(', ')})`);
    ok(await b.locator('#sel').inputValue() === 'Here' && await b.locator('#said').innerText() === '', 'and the smartboard shows the pick, and no error');
    // the page waits for the website's answer: the smartboard gets it too
    for (let i = 1; i < 4; i++) { await tap(A, a, '#quiz'); await must(eventually(async () => await a.locator('#quiz').innerText() === i + ' right', 3000), 'an answer'); }
    ok(await eventually(async () => await b.locator('#quiz').innerText() === '3 right' && !await b.locator('#quiz').isDisabled(), 2500) && n('/api/answer') === '3 0', `each answer shows on both, sent once (${await b.locator('#quiz').innerText()}, ${n('/api/answer')})`);
    // a password shown, a code, and a key in an address
    await tap(A, a, '#pw'); await A.p.keyboard.type('Sunny'); await tap(A, a, '#eye'); await tap(A, a, '#pw'); await A.p.keyboard.type('day7'); await tap(A, a, '#code'); await A.p.keyboard.type('481920'); await tap(A, a, '#passage'); await A.p.keyboard.type('Because');
    ok(await eventually(async () => await b.locator('#passage').inputValue() === 'Because', 2000) && await b.locator('#pw').inputValue() === '' && await b.locator('#code').inputValue() === '', 'a password, shown or not, and a one-time code stay, and an answer goes over');
    await tap(A, await web(A), '#enter');
    ok(await eventually(async () => /^\/callback#access_token=/.test(await at(A)), 4000), 'a sign-in that ends in an address with a key in it'); await A.p.waitForTimeout(1200);   // (it would be there by then)
    ok(!/token/.test(await at(B) || ''), `stays there too (${await at(B)})`);
    // signed in on the laptop alone: the smartboard shows the sign-in page, and is left alone there
    await type(A, 'class.example/'); await A.p.waitForTimeout(2000);   // (both copies settle, and nothing says when)
    await tap(A, await web(A), '#dash');
    ok(await eventually(async () => await at(A) === '/dash' && await at(B) === '/login', 4000), `a page for someone signed in (${await at(A)}, ${await at(B)})`);
    asks.length = 0; await A.p.waitForTimeout(3000);   // (nothing may load meanwhile)
    ok(asks.length === 0, `neither loads again and again (${asks.slice(0, 3).join(', ')})`);
    await tap(B, await web(B), '#user'); await B.p.keyboard.type('teacher'); await B.p.waitForTimeout(500);
    ok(await (await web(B)).locator('#user').inputValue() === 'teacher' && await at(A) === '/dash', 'someone can sign in there, and the laptop stays on its page');
    await tap(A, await web(A), 'h1'); await A.p.waitForTimeout(400);
    // a page turned on the smartboard waits for the laptop's typing
    await tap(A, await web(A), '#answer'); await A.p.keyboard.type('My long answer');
    await B.p.evaluate(() => window.__board21.pages.step(1)); await A.p.waitForTimeout(1500);   // (it would have turned by then)
    ok(await A.p.evaluate(() => window.__board21.pages.pos()) === 0 && /^My long answer$/.test(await (await web(A)).locator('#answer').inputValue()), 'a page turned on the smartboard doesn’t take away what the laptop is typing');
  }, { site: PRIVATE })
  ];
};
