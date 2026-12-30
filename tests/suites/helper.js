// The 21Board Helper (helper/), the real extension in full Chromium, with Mini Browser on a real board: which frames it
// helps and which it never does, where a website is, Back and Forward, new-tab links, Zoom, signing in, two windows, and
// the Helper coming late and going away. Every website is a stand-in on this computer, real names too (lib.js,
// helperChrome). helper/test/ checks its rules and its messages in Node.
'use strict';
module.exports = T => {
  const { fs, path, ok, skip, eventually, boardUp, freeBoard, lockBoard, unlockBoard, setLanguage, ZC, helperChrome, helperMissing } = T;
  const K = 'mini-browser:1', K2 = 'mini-browser:2', must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };

  // ---- The websites. By name: plain opens anywhere, refuse and csp refuse a window, and kids has every kind of sign-in.
  const LINKS = `<a id="two" href="/two">Two</a> <a id="blank" href="/blank" target="_blank">New tab</a> <a id="top" href="/top" target="_top">Top</a> <a id="zip" href="/file.zip" download>File</a> <a id="mail" href="mailto:a@b.example">Mail</a> <a id="away" href="https://refuse.example/away">Away</a>
    <a id="never" href="https://mail.google.com/box">Mail</a> <form action="/sent" target="_blank"><button id="send">Send</button></form> <button id="push" onclick="history.pushState({}, '', '/pushed'); document.title = 'Pushed'">Push</button> <button id="open" onclick="const w = window.open('/opened', 'shop', 'width=300,height=300'); w.focus()">Open</button>`;
  const page = (title, body = LINKS, tall = 3000) => `<!doctype html><title>${title}</title><style>body{margin:0;font:20px system-ui;background:linear-gradient(#e0f2fe,#fde68a)}h1{margin:0}a,button{display:inline-block;margin:8px;padding:10px}#box{width:300px;height:160px;overflow:auto;background:#fff}#box div{height:900px}</style><h1>${title}</h1>${body}<div style="height:${tall}px"></div>`;
  // kids: asks accounts.google.com, clever.com, or launchpad.classlink.com, and shows what it heard back.
  const KIDS = page('Kids', `${LINKS}<p id="heard">nobody</p><button id="g">Google</button><button id="gb">Blank, then Google</button><button id="go">Blank, then its own page, then Google</button><button id="game">Blank, then a game</button><button id="wrote">Written</button>
    <a id="same" href="https://accounts.google.com/in">Google here</a> <a id="clever" href="https://clever.com/in">Clever here</a> <a id="cl" href="https://launchpad.classlink.com/in">ClassLink here</a>
    <script>let w; const at = id => document.getElementById(id), G = 'https://accounts.google.com/popup';
    addEventListener('message', e => { if (e.origin === 'https://accounts.google.com' || e.origin === location.origin) at('heard').textContent = e.data + (e.source === w ? '' : ' from a stranger'); });
    at('g').onclick = () => { w = open(G, 'signin', 'width=480,height=600'); };
    at('gb').onclick = () => { w = open('', 'signin', 'width=480,height=600'); setTimeout(() => { w.location = G; }, 400); };
    at('go').onclick = () => { w = open('about:blank', 'signin', 'width=480,height=600'); setTimeout(() => { w.location = '/auth'; }, 400); };
    at('game').onclick = () => { w = open('', 'signin', 'width=480,height=600'); setTimeout(() => { w.location = '/game'; }, 400); };
    at('wrote').onclick = () => { w = open('', 'signin', 'width=480,height=600'); w.document.write('<title>Game</title><h1>Game</h1>'); };</script>`);
  const site = (q, r, u) => {
    const h = u.hostname, p = u.pathname, framed = q.headers['sec-fetch-dest'] === 'iframe';
    const send = (body, headers = {}, status = 200) => { r.writeHead(status, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }, headers)); r.end(body); };
    const go = to => { r.writeHead(302, { Location: to }); r.end(); }, no = { 'X-Frame-Options': 'DENY' };
    if (/\.(png|ico)$/.test(p)) return send('', {}, 404);
    if (p === '/file.zip') return send('zip', { 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename=file.zip' });
    if (h === 'accounts.google.com') {   // (as Google does: 403 in any frame. In a window of its own, it answers whoever opened it.)
      if (framed) return send(page('Sorry', '403'), no, 403);
      if (p === '/back') return go(u.searchParams.get('to'));   // (someone it knows goes straight back)
      return send(page('Google', `<button id="yes" onclick="opener && opener.postMessage('signed in', '*'); window.close()">Allow</button> <a id="cb" href="https://kids.example/callback">Continue</a> <a id="next" href="/back?to=https://sso.example.org/start">Next</a> <a id="next2" href="/back?to=https://sso.example.ca/start">Next</a> <a id="help" target="_blank" href="https://support.google.com/">Help</a>`, 0), no);
    }
    if (h === 'clever.com') return send(page('Clever', '<a id="back" href="https://kids.example/home">Log in</a> <a id="same" href="https://accounts.google.com/in">Google</a>', 0));
    if (h === 'launchpad.classlink.com') return send(page('ClassLink', '', 0), no);
    if (h === 'mail.google.com' || h === 'static.ccsd21.org') return send(page('Mail'), no);
    if (h === 'csp.example') return send(page('CSP ' + p), { 'Content-Security-Policy': "default-src 'unsafe-inline'; frame-ancestors 'self'" });
    if (h === 'moved.example') return go('https://www.moved.example/');
    if (h === 'worker.example' || h === 'www.moved.example') {   // (a service worker that passes on what the website sends, refusal and all. The page asks for it at once.)
      if (p === '/sw.js') return send("oninstall = () => skipWaiting(); onactivate = e => e.waitUntil(clients.claim()); onfetch = e => e.respondWith(fetch(e.request));", { 'Content-Type': 'text/javascript' });
      return send(page('Worker', `<script>navigator.serviceWorker.register('/sw.js').then(() => 'on', () => 'off').then(t => { document.title = 'Worker ' + t; })</script>`), no);
    }
    if (h === 'refuse.example') {
      if (p === '/far') return go('https://mail.google.com/box');
      if (p === '/loop') return send(`<!doctype html><title>Loop</title><script>setTimeout(() => { dispatchEvent(new Event('pointerdown')); location.href = '/loop?' + Math.random(); }, 60)</script>`, no);
      if (p === '/inside') return send(page('Inside', '<iframe id="in" src="https://csp.example/in"></iframe>'), no);
      return send(page('Refuse ' + p), no);
    }
    if (h === 'home.example') return go('https://plain.example/en/start');
    if (h === 'sso.example.org' || h === 'sso.example.ca') return send(p === '/start' ? '<script>location.replace("/in")</script>' : page('School login', '<a id="in" href="https://kids.example/callback">Log in</a>', 0));   // (a school's login, whose first page moves on at once)
    if (h === 'lax.example' || h === 'kids.example') {
      const same = h === 'kids.example' ? 'SameSite=None' : 'SameSite=Lax', signed = /in=1/.test(q.headers.cookie || '');
      if (p === '/auth') return go('https://accounts.google.com/popup');
      if (p === '/signed') return send(page('Signed', '', 0), { 'Set-Cookie': `in=1; Secure; Path=/; ${same}` });
      if (p === '/callback') return send(page('Callback', '<button id="tell" onclick="opener.postMessage(\'came back\', \'*\'); window.close()">Tell</button> <a id="on" href="/game">On</a>', 0));
      if (p === '/boxed') return send(KIDS.replace(/Kids/g, 'Boxed'), { 'Content-Security-Policy': 'sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox' });   // (a page with no origin of its own)
      if (p === '/' || p === '/home') return send(KIDS.replace(/Kids/g, signed ? 'Welcome back' : 'Kids'));
    }
    send(page(h.split('.')[0] + ' ' + p, LINKS + '<div id="box"><div>Scroll me</div></div>'));
  };

  // ---- A board with a Mini Browser, and what its windows show
  // A tap that can close its own window. The window may be gone before Playwright says the tap is done.
  const tap = (q, sel) => q.click(sel).catch(e => { if (!q.isClosed()) throw e; });
  const inner = (p, k = K) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
  const widget = (p, k = K) => p.evaluateHandle(k => document.querySelector(`.win[data-ikey="${k}"] iframe`), k).then(h => h.asElement().contentFrame());
  const web = async (p, k = K) => (await widget(p, k)).childFrames()[0] || null;
  const heading = async f => (f ? f.evaluate(() => (location.protocol === 'https:' && document.querySelector('h1') || {}).textContent || '').catch(() => '') : '');   // ('' for one Chrome refused)
  const shows = (p, what, k = K, ms) => eventually(async () => await heading(await web(p, k)) === what, ms);
  const look = (p, k = K) => inner(p, k).locator('html').evaluate(() => {
    const id = x => document.getElementById(x), vis = x => { const r = id(x).getBoundingClientRect(); return r.width > 0 && r.height > 0; }, txt = x => (vis(x) ? id(x).textContent.trim() : '');
    return { addr: txt('shown'), gray: id('addr').classList.contains('moved'), star: vis('star') ? (id('star').classList.contains('on') ? 'on' : 'off') : '', back: !id('back').disabled, fwd: !id('fwd').disabled, wont: txt('wtitle'), body: txt('wbody'), tab: vis('wtab'), tryIt: vis('wtry'), sign: txt('wsign'), start: vis('start'), say: txt('say'), busy: id('re').classList.contains('busy') };
  });
  const titleOf = (p, k = K) => p.evaluate(k => window.__board21.state.wins.get(k).subtitle, k);
  const type = async (p, text, k = K) => { const i = inner(p, k); if (await i.locator('#typed').isHidden()) await i.locator('#shown').click(); await i.locator('#typed').fill(text); await i.locator('#typed').press('Enter'); };
  const addrIs = (p, a, k = K) => eventually(async () => (await look(p, k)).addr === a);
  const saved = (p, k = K) => ZC.saved(p, k).then(d => (d || {}).url);
  const tabs = d => d.c.pages().filter(q => q !== d.p && !/^about:blank$/.test(q.url())).map(q => q.url());
  const board = async (d, { k = K, data = null, at = d.at } = {}) => {
    const errors = d.errors || (d.errors = []);
    d.p.on('pageerror', e => { if (/board\.example/.test(e.stack || '')) errors.push(e.message); });
    await d.p.goto(at); await boardUp(d.p); await freeBoard(d.p);
    await add(d, k, { x: 20, y: 20, w: 1040, h: 740 }, data);
  };
  const add = async (d, k, rect, data) => {
    if (data) await d.p.evaluate(([k, v]) => { window.__board21.state.data.set(k, v); }, [k, data]);
    await d.p.evaluate(() => window.__board21.openWidget('mini-browser')); await must(ZC.connected(d.p, k), 'a Mini Browser opening');
    await d.p.evaluate(([k, r]) => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, r); }, [k, rect]);
    if (!d.late) await must(eventually(async () => (await widget(d.p, k)).evaluate(() => document.documentElement.hasAttribute('data-b21-helper'))), 'the Helper reaching the window');
  };
  // The Helper's script is in every website that shows (sites/frame.js). A tap before that counts as the website's own move,
  // so a check of what a tap does waits for it.
  // On a failure it says what the Helper knew.
  const listens = async d => {
    const sw = await d.sw(); let saw = '';
    const there = () => sw.evaluate(async () => {
      const on = Array.from(sites.pages.values()), out = [];
      for (const p of on.filter(q => q.mini && q.site)) out.push(await chrome.scripting.executeScript({ target: { tabId: p.tab, documentIds: [p.site.doc] }, func: () => [!!self.b21site, document.readyState, location.href] }).then(([r]) => (r && r.result) || ['nothing back', p.site.url], e => [String(e), p.site.url]));
      const frames = [].concat(...await Promise.all((await chrome.tabs.query({})).map(t => chrome.webNavigation.getAllFrames({ tabId: t.id })))).map(f => [f.url, f.documentId, f.parentDocumentId || '', f.errorOccurred]);
      return { ok: out.length > 0 && out.every(r => r[0] === true && r[1] === 'complete'), out, pages: on.map(p => [p.mini, p.met, p.doc, p.site]), frames };
    });
    if (!await eventually(async () => { const r = await there().catch(e => ({ ok: false, err: String(e) })); saw = JSON.stringify(r); return r.ok; })) throw new Error('the Helper’s script in the website did not happen: ' + saw);
  };
  // Each suite in a Chrome of its own, closed at the end whatever happens.
  const suite = (title, fn, opts) => [title, async () => {
    const why = await helperMissing(); if (why) return skip(why);
    const d = await helperChrome(site, opts);
    try { await fn(d); ok(!(d.errors || []).length, `no page errors (${(d.errors || []).join(' | ')})`); } finally { await d.close(); }
  }];

  // What a frame shows once its page is there, or '' for one Chrome refused.
  const landed = async get => { let f; await must(eventually(async () => { f = await get(); return f.evaluate(() => /^(https|chrome-error):/.test(location.href) && document.readyState === 'complete'); }), 'a frame landing'); return heading(f); };
  // Every frame that must not be helped, tried one by one. Gives the ones that opened.
  const leaks = async d => {
    const p = d.p, out = [], note = (what, h) => { if (h) out.push(what); };
    const refused = async () => { await must(eventually(async () => !!(await look(p)).wont || !['', 'plain /'].includes(await heading(await web(p)))), 'an answer'); return heading(await web(p)); };
    for (const [what, a] of [['the never list', 'mail.google.com/box'], ['ccsd21.org', 'static.ccsd21.org/x'], ['a checkout', 'refuse.example/cart/checkout'], ['a payment', 'refuse.example/payment?a=1'], ['a redirect to the never list', 'refuse.example/far']]) {
      await type(p, 'plain.example/'); await must(shows(p, 'plain /'), 'a plain website'); await type(p, a); note(what, await refused());
    }
    await type(p, 'refuse.example/inside'); await must(shows(p, 'Inside'), 'a website with a frame of its own');
    note('a frame inside a website', await landed(async () => (await web(p)).childFrames()[0]));
    // Another top page, and 21Board inside another page.
    const o = await d.c.newPage(), into = async (top, src) => { await o.goto(top); await o.evaluate(src => new Promise(r => { const f = document.createElement('iframe'); f.style.cssText = 'width:1300px;height:800px'; f.onload = r; f.src = src; document.body.append(f); }), src); return o.frames()[1]; };
    note('another page', await heading(await into('https://plain.example/', 'https://refuse.example/')));
    note('a name like 21Board’s', await heading(await into('https://board.example.plain.example/', 'https://refuse.example/')));
    const b = await into('https://plain.example/', d.at);
    await must(eventually(() => b.evaluate(() => !!(window.__board21 && window.__board21.store.loaded))), '21Board starting inside another page');
    await b.evaluate(() => { const B = window.__board21; if (B.welcome.on) B.welcome.done('skip'); B.openWidget('mini-browser'); });
    const w = () => b.childFrames().find(f => /mini-browser\/index\.html/.test(f.url()));
    await must(eventually(() => w().evaluate(() => !!Board21.context)), 'its Mini Browser starting');
    await w().evaluate(() => { document.getElementById('shown').click(); document.getElementById('typed').value = 'refuse.example/a'; document.getElementById('addr').requestSubmit(); });
    note('21Board inside another page', await landed(() => w().childFrames()[0]));
    await o.close();
    return out;
  };

  return [
  suite('21Board Helper: websites that refuse open in Mini Browser, and no other frame is helped', async d => {
    const p = d.p;
    await board(d);
    for (const [a, h] of [['refuse.example/a', 'Refuse /a'], ['csp.example/b', 'CSP /b'], ['https://www.ixl.com/', 'www /'], ['launchpad.classlink.com/in', 'ClassLink'], ['refuse.example/checkouts/payment-help', 'Refuse /checkouts/payment-help']]) { await type(p, a); ok(await shows(p, h), `${a} opens (${await heading(await web(p))}, ${JSON.stringify(await look(p))})`); }
    // A link, a script, and a redirect to a page that refuses.
    await type(p, 'plain.example/'); await must(shows(p, 'plain /'), 'a plain website');
    await (await web(p)).click('#away'); ok(await shows(p, 'Refuse /away'), 'a link to a website that refuses opens');
    await (await web(p)).click('#two'); ok(await shows(p, 'Refuse /two'), 'and so does the next link inside it');
    await (await web(p)).evaluate(() => { location.href = 'https://csp.example/script'; }); ok(await shows(p, 'CSP /script'), 'and one a script goes to');
    // One that saves itself with a service worker, which would bring the refusal back.
    await type(p, 'worker.example/'); await must(eventually(async () => /^Worker o/.test(await titleOf(p))), 'its service worker');
    await type(p, 'plain.example/'); await must(shows(p, 'plain /'), 'a plain website'); await type(p, 'worker.example/'); ok(await shows(p, 'Worker'), 'a website with a service worker opens the second time too');
    await type(p, 'moved.example/'); await must(eventually(async () => /^Worker o/.test(await titleOf(p))), 'the website it moved to');
    const workers = () => d.asked.filter(a => /\/sw\.js$/.test(a)).length; ok(!workers(), `its service worker is never asked for, nor one a redirect leads to (${workers()})`);
    // The same website in a tab keeps its own. The script that turns it off loads there too, and leaves no trace.
    const o = await d.c.newPage(), early = async () => (await d.sw()).evaluate(() => chrome.scripting.getRegisteredContentScripts().then(all => all.map(s => s.matches[0]).sort().join(' ')));
    await o.goto('https://worker.example/'); ok(await eventually(() => o.evaluate(() => document.title === 'Worker on' && !('B21' in window))), 'the same website in a tab keeps its service worker'); await o.close();
    const got = await leaks(d);
    ok(!got.length, `nothing else is helped (${got.join(', ')})`);
    const had = await early(); await p.evaluate(() => Promise.all(Array.from(window.__board21.state.wins.keys(), k => window.__board21.closeWin(k))));   // (the last try above opened a second one)
    ok(/worker\.example/.test(had) && await eventually(async () => await early() === ''), `with no Mini Browser open, that script loads nowhere (${had})`);
  }),

  // The same tries, with the rules loosened: each one then opens, so the check above would say so.
  suite('21Board Helper: with its rules loosened, each of those frames opens', async d => {
    await board(d);
    const got = await leaks(d);
    ok(got.length === 9, `each one opens (${got.join(', ')})`);
  }, { change: dir => { const f = path.join(dir, 'sites', 'rules.json'), all = JSON.parse(fs.readFileSync(f, 'utf8')).slice(0, 2); for (const r of all) for (const k of ['topDomains', 'initiatorDomains', 'excludedRequestDomains']) delete r.condition[k]; fs.writeFileSync(f, JSON.stringify(all)); } }),

  // On a slow device Chrome can say the Helper's scripts ran in a page, and lose them. Here it does that to each one, once.
  suite('21Board Helper: scripts Chrome loses as a website opens come again', async d => {
    const p = d.p;
    await board(d);
    for (const [a, h] of [['plain.example/', 'plain /'], ['refuse.example/a', 'Refuse /a']]) {
      await type(p, a); await must(shows(p, h), a);
      ok(await eventually(async () => await titleOf(p) === h), `${a} shows its title (${await titleOf(p)})`);
      await listens(d);
      await (await web(p)).click('#blank'); ok(await shows(p, h.split(' ')[0] + ' /blank') && !tabs(d).length, `its new-tab link opens in the window (${await heading(await web(p))}, ${tabs(d).join(' ')})`);
      await listens(d);
      await (await web(p)).click('#open'); ok(await shows(p, h.split(' ')[0] + ' /opened') && !tabs(d).length, `and so does window.open (${await heading(await web(p))}, ${tabs(d).join(' ')})`);
    }
    const lost = await (await d.sw()).evaluate(() => self.lost.size); ok(lost >= 12, `each page lost its scripts once (${lost})`);
  }, { change: dir => { const f = path.join(dir, 'sites', 'background.js'); fs.writeFileSync(f, `{
    const run = chrome.scripting.executeScript.bind(chrome.scripting); self.lost = new Set();
    chrome.scripting.executeScript = o => { const k = o.injectImmediately && o.target.documentIds && o.target.documentIds[0] + (o.files || o.func); if (!k || self.lost.has(k)) return run(o); self.lost.add(k); return Promise.resolve([{ result: null }]); };
  }\n` + fs.readFileSync(f, 'utf8')); } }),

  suite('21Board Helper: the real address and title, bookmarks, Back and Forward, and new-tab links', async d => {
    const p = d.p, click = async (sel, o) => (await web(p)).click(sel, o);
    await board(d, { data: { bookmarks: [{ id: 'a', url: 'https://home.example/', name: 'Home page' }], url: '', view: null } });
    // Opened here, redirected, and moved on by links and inside the page.
    await type(p, 'home.example/');
    ok(await shows(p, 'plain /en/start') && await addrIs(p, 'plain.example/en/start') && await titleOf(p) === 'Home page', `after a redirect, the address is the real one, and the title bar has the bookmark’s name (${JSON.stringify([(await look(p)).addr, await titleOf(p)])})`);
    await listens(d); await click('#two');
    ok(await shows(p, 'plain /two') && await addrIs(p, 'plain.example/two') && await eventually(async () => await titleOf(p) === 'plain /two'), `after a link, the real address and the page’s own title (${JSON.stringify([(await look(p)).addr, await titleOf(p)])})`);
    await click('#push');
    ok(await addrIs(p, 'plain.example/pushed') && await eventually(async () => await titleOf(p) === 'Pushed'), 'and when it changes inside the page');
    let s = await look(p);
    ok(!s.gray && s.star === 'off' && await saved(p) === 'https://home.example/', `never gray, with a star, and only the website opened here is saved (${JSON.stringify([s.gray, s.star, await saved(p)])})`);
    await inner(p).locator('#star').click(); await inner(p).locator('#syes').click();
    ok(await eventually(async () => (await look(p)).star === 'on' && (await ZC.saved(p, K)).bookmarks[1].url === 'https://plain.example/pushed'), 'the star keeps the page a link led to');
    // Back, one page at a time, then Forward. A page's own steps keep what was typed.
    await (await web(p)).evaluate(() => { window.mark = 1; });
    await inner(p).locator('#back').click(); ok(await addrIs(p, 'plain.example/two') && await (await web(p)).evaluate(() => window.mark === 1), 'Back inside a page loads nothing');
    await inner(p).locator('#back').click(); ok(await shows(p, 'plain /en/start') && await addrIs(p, 'plain.example/en/start') && !(await look(p)).back, 'Back to the first page, and no further');
    await inner(p).locator('#fwd').click(); await must(addrIs(p, 'plain.example/two'), 'Forward');
    // A website that refuses, by a link: one step back, not two.
    await click('#away'); await must(shows(p, 'Refuse /away'), 'the website that refuses'); await click('#two'); await must(shows(p, 'Refuse /two'), 'the next one');
    await inner(p).locator('#back').click(); ok(await shows(p, 'Refuse /away') && await addrIs(p, 'refuse.example/away'), 'Back from one page that refuses to another');
    await inner(p).locator('#back').click(); ok(await shows(p, 'plain /two') && await addrIs(p, 'plain.example/two'), 'and to the website before it');
    await inner(p).locator('#fwd').click(); ok(await shows(p, 'Refuse /away'), 'Forward opens it again');
    await inner(p).locator('#re').click(); await d.p.waitForTimeout(400); ok(await shows(p, 'Refuse /away') && (await look(p)).addr === 'refuse.example/away', 'Refresh loads the page it’s on');
    // A form that posts to its own page, then the page loads itself again: still two pages.
    await type(p, 'plain.example/form'); await must(shows(p, 'plain /form'), 'a page with a form'); await click('h1'); await (await web(p)).evaluate(() => { window.mark = 1; const f = document.createElement('form'); f.method = 'post'; document.body.append(f); setTimeout(() => f.submit(), 50); });   // (after this answers: the page goes)
    for (const what of ['the form', 'its reload']) { await must(eventually(async () => (await web(p)).evaluate(() => !window.mark && !!document.querySelector('h1'))), what); await p.waitForTimeout(300); s = await look(p); if (what === 'the form') await (await web(p)).evaluate(() => { window.mark = 1; setTimeout(() => location.reload(), 50); }); }
    ok(s.back && !s.fwd, `a page that loads itself again keeps its Back (${JSON.stringify([s.back, s.fwd])})`);
    // A bookmark's page that changes its own address: once someone has tapped it, it's another page.
    await type(p, 'home.example/'); await must(eventually(async () => await titleOf(p) === 'Home page' && (await look(p)).star === 'on'), 'a bookmark opening'); await click('h1');
    await (await web(p)).evaluate(() => { history.replaceState({}, '', '/lesson'); document.title = 'The Water Cycle: Evaporation, Condensation, and Precipitation - Lesson 4 Quiz | Reading for Grade 3'; });
    ok(await eventually(async () => await titleOf(p) === 'The Water Cycle: Evaporation, Condensation, and Precipitation - Lesson 4 Quiz…') && await addrIs(p, 'plain.example/lesson') && (await look(p)).star === 'off', `the star and title follow it, and a long title is cut at a word (${JSON.stringify([(await look(p)).star, await titleOf(p)])})`);
    // Links that would open a new tab, and the ways to ask for one.
    for (const [what, sel, o, at] of [['a new-tab link', '#blank', {}, '/blank'], ['a link to the top page', '#top', {}, '/top'], ['a form', '#send', {}, '/sent'], ['window.open', '#open', {}, '/opened'], ['Ctrl', '#two', { modifiers: ['Control'] }, '/two'], ['Shift', '#two', { modifiers: ['Shift'] }, '/two'], ['a middle click', '#two', { button: 'middle' }, '/two']]) {
      await type(p, 'plain.example/x'); await must(shows(p, 'plain /x'), 'a plain website'); await must(eventually(async () => await titleOf(p) === 'plain /x'), 'the Helper’s script in it');
      await click(sel, o);
      ok(await shows(p, 'plain ' + at) && !tabs(d).length, `${what} opens in the window (${await heading(await web(p))}, ${tabs(d)})`);
    }
    const [file] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), click('#zip')]);
    ok(file && await heading(await web(p)) === 'plain /two', 'a download downloads, and the page stays');
    await type(p, 'plain.example/file.zip'); ok(await eventually(async () => { s = await look(p); return s.addr === 'plain.example/two' && !s.busy; }) && await saved(p) === 'https://plain.example/x', `an address that’s a download leaves the page, its address, and what’s saved (${JSON.stringify([s.addr, s.busy, await saved(p)])})`);
    ok(await (await web(p)).evaluate(() => !document.getElementById('mail').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))), 'a mail link is stopped, so the page stays');
    // Still refused: it says so, and Back works.
    await click('#never'); s = null; ok(await eventually(async () => { s = await look(p); return s.wont === 'mail.google.com won’t open here.'; }) && s.tab && !s.tryIt && !s.sign && s.addr === 'mail.google.com/box' && await saved(p) === 'https://plain.example/x', `a page that still refuses says so, with a new tab (${JSON.stringify(s)})`);
    await inner(p).locator('#back').click(); ok(await shows(p, 'plain /two') && !(await look(p)).wont, 'and Back leaves it');
    const n = d.asked.length; await type(p, 'refuse.example/loop'); ok(await eventually(async () => (await look(p)).wont === 'refuse.example won’t open here.', 20000) && d.asked.length - n < 40, `a website that sends itself round and round is stopped (${d.asked.length - n} requests)`);
    // Locked: the links work the same, and nothing can be typed or kept.
    await type(p, 'plain.example/x'); await must(shows(p, 'plain /x'), 'a plain website'); await lockBoard(p);
    await click('#blank'); s = await look(p); ok(await shows(p, 'plain /blank') && !s.star && !tabs(d).length && await addrIs(p, 'plain.example/blank'), 'locked, a new-tab link still opens in the window, and the address follows');
    await unlockBoard(p);
    // Before the Helper's script, and past it: a window opened anyway closes, and opens here. Last, and by its address and
    // the request: Playwright now and then leaves the website's process paused when a new window closes this soon.
    await type(p, 'plain.example/x'); await must(shows(p, 'plain /x'), 'a plain website'); const before = d.asked.length;
    await (await web(p)).evaluate(() => { const f = document.createElement('iframe'); document.body.append(f); setTimeout(() => f.contentWindow.open('https://plain.example/slipped'), 50); });   // (after this answers: the page goes)
    ok(await addrIs(p, 'plain.example/slipped') && d.asked.slice(before).includes('GET https://plain.example/slipped') && await eventually(async () => !tabs(d).length), `a pop-up that gets around the script opens here too (${tabs(d)})`);
  }),

  suite('21Board Helper: two windows at once, and a drag in Zoom that scrolls the website', async d => {
    const p = d.p, front = k => p.evaluate(k => window.__board21.focusWin(k), k);
    await board(d); await add(d, K2, { x: 560, y: 60, w: 760, h: 700 });
    await type(p, 'plain.example/a1', K2); await must(shows(p, 'plain /a1', K2), 'the second website');
    await front(K); await type(p, 'refuse.example/b1'); await must(shows(p, 'Refuse /b1'), 'the first website');
    await (await web(p)).click('#two'); await must(shows(p, 'Refuse /two'), 'its link');
    await front(K2); await (await web(p, K2)).click('#two'); await must(shows(p, 'plain /two', K2), 'the second one’s link');
    // The second window moved last, so the browser's own Back in the first does nothing.
    await front(K); await inner(p).locator('#back').click();
    ok(await shows(p, 'Refuse /b1') && await addrIs(p, 'refuse.example/b1') && await heading(await web(p, K2)) === 'plain /two' && p.url() === d.at, 'Back in one window works when the other moved last, and leaves the other');
    await front(K2); await inner(p, K2).locator('#back').click();
    ok(await shows(p, 'plain /a1', K2) && await heading(await web(p)) === 'Refuse /b1', 'and the other way round');
    // Zoom. At 100% there's nothing to move, so the page scrolls. Over a part of its own, that part does.
    await front(K2);
    await inner(p, K2).locator('#zoom').click();
    const drag = async (sel, dy) => {
      const g = await inner(p, K2).locator('#glass').boundingBox(), f = await web(p, K2), s = await f.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + 60, r.top + r.height / 2, innerWidth]; }, sel), k = g.width / s[2], x = g.x + s[0] * k, y = g.y + s[1] * k;
      await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x, y + dy, { steps: 6 }); await p.mouse.up();
    };
    const at = async () => (await web(p, K2)).evaluate(() => [Math.round(scrollY), Math.round(document.getElementById('box').scrollTop)]);
    await drag('#box', -90); ok(await eventually(async () => { const [y, b] = await at(); return y === 0 && b >= 85; }), `a drag over a part that scrolls moves that part (${await at()})`);
    await drag('h1', -200); await p.waitForTimeout(200); const [y1, b1] = await at(); ok(y1 >= 195, `a drag anywhere else scrolls the page (${y1}, ${b1})`);
    await inner(p, K2).locator('#plus').click(); await inner(p, K2).locator('#plus').click(); await p.waitForTimeout(200);
    const v = () => inner(p, K2).locator('#site').evaluate(e => new DOMMatrix(getComputedStyle(e).transform).f), top0 = await v();
    const g = await inner(p, K2).locator('#glass').boundingBox(); await p.mouse.move(g.x + 500, g.y + 500); await p.mouse.down(); await p.mouse.move(g.x + 500, g.y + 20, { steps: 12 });
    const top1 = await v(), y2 = (await at())[0]; await p.mouse.up();
    ok(top1 < top0 - 20 && y2 > y1 + 20, `zoomed in, a drag moves what's loaded first, then scrolls the page (${[top0, top1, y1, y2]})`);
    await inner(p, K2).locator('#zdone').click();
    ok(await saved(p) === 'https://refuse.example/b1' && await saved(p, K2) === 'https://plain.example/a1', 'each window saves its own website');
    await type(p, 'kids.example/boxed', K2); await must(shows(p, 'Boxed', K2), 'a page with no origin of its own'); await must(eventually(async () => await titleOf(p, K2) === 'Boxed'), 'the Helper’s script in it');
    await inner(p, K2).locator('#zoom').click(); await drag('h1', -200); ok(await eventually(async () => await (await web(p, K2)).evaluate(() => scrollY) >= 195), 'a drag scrolls a page with no origin of its own too');
  }),

  suite('21Board Helper: a sign-in in a window of its own answers the website, and nothing else gets out', async d => {
    const p = d.p, click = async sel => (await web(p)).click(sel), kids = async (h = 'Kids') => { await type(p, 'kids.example/'); await must(shows(p, h), 'the website'); await must(eventually(async () => await titleOf(p) === h), 'the Helper’s script in it'); };
    const heard = t => eventually(async () => await (await web(p)).evaluate(() => document.getElementById('heard').textContent) === t);
    const pop = async re => { let q; await must(eventually(async () => { q = d.c.pages().find(x => x !== p && re.test(x.url())); return !!q; }), `a window at ${re}`); return q; };
    const closed = () => eventually(async () => !tabs(d).length && d.c.pages().length <= pages0), boxOf = async q => (await d.sw()).evaluate(async u => { const t = (await chrome.tabs.query({})).find(t => t.url === u), w = await chrome.windows.get(t.windowId); return [w.type, w.state]; }, q.url());
    await board(d); await kids(); const pages0 = d.c.pages().length;
    // A pop-up, a blank one sent on, and a blank one sent on through the website's own address.
    for (const [what, b] of [['a pop-up', '#g'], ['a blank pop-up sent on', '#gb'], ['a blank one sent on by the website’s own page', '#go']]) {
      await kids(); await click(b); const q = await pop(/google/), box = await boxOf(q); await tap(q, '#yes');
      ok(await heard('signed in') && await closed() && box.join() === 'popup,normal', `${what} to a sign-in opens a small window, and the website hears back from it (${box})`);
    }
    await kids(); await click('#g'); let q = await pop(/google/); await q.click('#cb'); await must(eventually(async () => await q.title() === 'Callback'), 'the website’s own page after the sign-in'); await tap(q, '#tell');
    ok(await heard('came back') && await closed(), 'a sign-in that comes back to the website’s own page works too');
    // Straight back, with no page of the sign-in's own: to the website, and to the school's login first.
    const go = async (blank, to) => (await web(p)).evaluate(([blank, u]) => { w = open(blank ? '' : u, 'signin', 'width=480,height=600'); if (blank) w.location = u; }, [blank, 'https://accounts.google.com/back?to=' + encodeURIComponent(to)]);
    await kids(); await go(false, 'https://kids.example/callback'); q = await pop(/callback/); await tap(q, '#tell'); ok(await heard('came back') && await closed(), 'a sign-in that knows the teacher goes straight back, and the website hears');
    await kids(); await go(true, 'https://sso.example.org/in'); q = await pop(/sso/); await q.waitForTimeout(300); await q.reload(); await q.click('#in'); await must(eventually(async () => await q.title() === 'Callback'), 'the website’s own page after the school’s login'); await tap(q, '#tell'); ok(await heard('came back') && await closed(), 'and so does one that goes by the school’s own login page');
    for (const [end, a] of [['.org', '#next'], ['.ca', '#next2']]) { await kids(); await click('#g'); q = await pop(/google/); await p.waitForTimeout(300); await q.click(a); ok(await eventually(async () => await q.title() === 'School login'), `a school’s login at a ${end} that moves on by itself stays too`); await q.close(); }
    // What a website could try. Each closes at once, and what it asked for opens in the window.
    const nothing = async (what, shown) => ok(await shows(p, shown) && await closed(), `${what}: closed, and it opens in the window (${await heading(await web(p))}, ${tabs(d)})`);
    await kids(); await click('#game'); await nothing('a blank pop-up sent to a game', 'kids /game');
    await kids(); await click('#g'); await pop(/google/); await (await web(p)).evaluate(() => { w.location = '/game'; }); await nothing('a sign-in window the website sends to a game', 'kids /game');
    await type(p, 'kids.example/boxed'); await must(shows(p, 'Boxed'), 'the website'); await must(eventually(async () => await titleOf(p) === 'Boxed'), 'the Helper’s script in it'); await click('#g'); await pop(/google/); await p.waitForTimeout(300); await (await web(p)).evaluate(() => { w.location = 'https://kids.example/game'; }); await nothing('one sent there by a page with no origin of its own', 'kids /game');
    await kids(); await click('#g'); q = await pop(/google/); await q.click('#cb'); await must(eventually(async () => await q.title() === 'Callback'), 'the website’s own page after the sign-in'); await tap(q, '#on'); await nothing('the website’s own page in it, going on to a game', 'kids /game');
    await kids(); await click('#g'); q = await pop(/google/); await q.click('#help'); ok(await eventually(async () => d.c.pages().length === pages0 + 1) && !q.isClosed(), 'a sign-in window opens no tab'); await q.close();
    await kids(); await click('#g'); await pop(/google/); await (await web(p)).evaluate(() => { w.location = 'about:blank'; }); ok(await closed(), 'a sign-in window sent back to a blank page closes');
    await kids(); await click('#g'); await pop(/google/); await type(p, 'plain.example/'); ok(await closed(), 'it closes when its website goes');
    await kids(); await click('#wrote'); q = null; await must(eventually(async () => d.c.pages().length === pages0 + 1), 'a window the website writes itself');
    ok(await eventually(() => d.sw().then(s => s.evaluate(async () => (await chrome.windows.getAll()).some(w => w.state === 'minimized')))) && await eventually(async () => d.c.pages().length === pages0, 14000), 'a window the website writes itself stays out of sight, then closes');
    // Locked, and in a kiosk: no window at all. The sign-in page opens here, and can't.
    await kids(); await click('#g'); await pop(/google/); await lockBoard(p); ok(await closed(), 'locking the board closes a sign-in window');
    await click('#g'); let s = null; ok(await eventually(async () => { s = await look(p); return s.wont === 'Google won’t open here.'; }) && !s.sign && !s.tab && await closed(), `locked, a sign-in opens no window (${JSON.stringify(s)})`);
    await unlockBoard(p);
    await d.p.goto(d.at + '?kiosk=yes'); await boardUp(p); await must(ZC.connected(p, K), 'the kiosk’s Mini Browser'); await must(shows(p, 'Kids'), 'its website'); await must(eventually(async () => await titleOf(p) === 'Kids'), 'the Helper’s script in it');
    ok(!await inner(p).locator('#site').evaluate(e => /popups/.test(e.getAttribute('sandbox'))), 'a kiosk’s website may open no pop-up'); await click('#g'); ok(await eventually(async () => (await look(p)).wont === 'Google won’t open here.') && await closed(), 'and a sign-in opens no window there');
  }),

  suite('21Board Helper: a sign-in in the same window, and the small window for one that refuses', async d => {
    const p = d.p, click = async sel => (await web(p)).click(sel), small = async re => { let q; await must(eventually(async () => { q = d.c.pages().find(x => x !== p && re.test(x.url())); return !!q; }), 'the small window'); return q; };
    await board(d);
    for (const [name, h, own] of [['kids.example', 'Welcome back', 'a website whose sign-in shows in a frame is signed in after it'], ['lax.example', 'Kids', 'one whose sign-in doesn’t opens signed out, and says nothing else']]) {
      await type(p, name + '/'); await must(shows(p, 'Kids'), 'the website'); await click('#same');
      let s; ok(await eventually(async () => { s = await look(p); return s.wont === 'Google won’t open here.'; }) && s.body === `Sign in to ${name} in a small window, then close it.` && s.sign === 'Sign in' && !s.tab && !s.tryIt && s.addr === 'accounts.google.com/in', `Google’s 403 says so, with a button (${JSON.stringify(s)})`);
      await inner(p).locator('#wsign').click(); const q = await small(new RegExp(`^https://${name}/$`));
      await inner(p).locator('#wsign').click(); await p.waitForTimeout(400); ok(tabs(d).length === 1 && await q.evaluate(() => window.opener === null), `it opens the website itself, once, tied to nothing (${tabs(d)})`);
      await q.goto(`https://${name}/signed`); await q.close();
      ok(await shows(p, h) && (await look(p)).addr === name && await saved(p) === `https://${name}/`, `${own} (${await heading(await web(p))})`);
    }
    await type(p, 'kids.example/'); await must(shows(p, 'Welcome back'), 'the website'); await click('#clever'); ok(await shows(p, 'Clever'), 'Clever’s page opens in the window'); await click('#back'); ok(await shows(p, 'Welcome back') && await addrIs(p, 'kids.example/home'), 'and goes back to the website');
    await click('#cl'); ok(await shows(p, 'ClassLink'), 'ClassLink’s, which refuses in its headers, opens too');
    await inner(p).locator('#back').click(); await must(shows(p, 'Welcome back'), 'Back'); await click('#same'); await must(eventually(async () => (await look(p)).sign === 'Sign in'), 'the message'); await inner(p).locator('#back').click();
    ok(await shows(p, 'Welcome back') && !(await look(p)).wont, 'Back leaves the message for the website');
    await type(p, 'clever.com/'); await must(shows(p, 'Clever'), 'Clever as the website'); await click('#same'); ok(await eventually(async () => (await look(p)).body === 'Sign in to clever.com in a small window, then close it.'), 'a sign-in from Clever itself starts from Clever');
    await type(p, 'kids.example/'); await must(shows(p, 'Welcome back'), 'the website');
    // The message fits, at every size and in every language.
    await click('#same'); await must(eventually(async () => (await look(p)).sign === 'Sign in'), 'the message');
    const bad = [];
    for (const lang of ['en', 'es', 'ru', 'uk']) {
      await setLanguage(p, K, lang); await must(ZC.connected(p, K), `${lang} starting`); await type(p, 'kids.example/'); await must(shows(p, 'Welcome back'), `the website in ${lang}`); await must(eventually(async () => await titleOf(p) === 'Welcome back'), 'the Helper’s script in it'); await click('#same'); await must(eventually(async () => !!(await look(p)).sign), `the message in ${lang}`);
      for (const [w, h] of [[320, 260], [560, 315], [1040, 700]]) {
        await p.evaluate(([k, w, h]) => window.__board21.setRect(k, { x: 20, y: 20, w, h: h + 40 }), [K, w, h]); await p.waitForTimeout(250);
        bad.push(...(await inner(p).locator('#wont').evaluate(x => [...x.querySelectorAll('h2, p, .pill')].filter(e => e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)).map(e => e.id).concat(x.scrollHeight > x.clientHeight + 1 ? ['the page scrolls'] : [], document.getElementById('wbody').offsetHeight ? [] : ['no line']))).map(e => `${lang} ${w}×${h} ${e}`));
      }
      await p.evaluate(k => window.__board21.setRect(k, { x: 20, y: 20, w: 1040, h: 740 }), K);
    }
    ok(!bad.length, `the message fits, with its line (${bad.join(' | ')})`);
    // A name too long for the box keeps its end, which says whose website it is. (Under 520 wide, the box is a round button.)
    await type(p, 'accounts.google.com.kids-prizes.example/in'); await must(addrIs(p, 'accounts.google.com.kids-prizes.example/in'), 'a look-alike');
    const cut = [];
    for (const w of [520, 640, 1040]) {
      await p.evaluate(([k, w]) => window.__board21.setRect(k, { x: 20, y: 20, w, h: 600 }), [K, w]); await p.waitForTimeout(250);
      const got = await inner(p).locator('#shown').evaluate(x => { const n = document.createTreeWalker(x, NodeFilter.SHOW_TEXT).nextNode(), r = document.createRange(), b = x.getBoundingClientRect(), i = n.data.lastIndexOf('.'); r.setStart(n, i); r.setEnd(n, n.data.length); const q = r.getBoundingClientRect(); return [Math.round(q.left - b.left), Math.round(b.right - q.right)]; });
      if (Math.min(...got) < 0) cut.push(`${w}: ${got}`);
    }
    ok(!cut.length, `the end of the website’s name always shows (${cut.join(' | ')})`);
  }),

  suite('21Board Helper: it comes late, updates, and goes away, and a website can’t speak for it', async d => {
    const p = d.p, has = on => eventually(async () => (await widget(p)).evaluate((on) => document.documentElement.hasAttribute('data-b21-helper') === on, on));
    await board(d, { data: { bookmarks: [], url: 'https://plain.example/', view: null } });
    await must(shows(p, 'plain /'), 'the website without the Helper'); await (await web(p)).click('h1'); await p.waitForTimeout(400);
    // (a slow computer can lose a tap on a website that only just came: it goes again)
    let linked = false; for (let i = 0; i < 3 && !linked; i++) { await (await web(p)).click('#two'); linked = await shows(p, 'plain /two', K, 4000); } await must(Promise.resolve(linked), 'its link');
    ok(await eventually(async () => (await look(p)).gray) && !(await look(p)).star, 'without the Helper, the address turns gray');
    await (await web(p)).evaluate(() => { window.mark = 1; });
    await d.add(); await must(has(true), 'the Helper coming');
    ok(await addrIs(p, 'plain.example/two') && !(await look(p)).gray && await eventually(async () => await titleOf(p) === 'plain /two') && await (await web(p)).evaluate(() => window.mark === 1), 'coming late, it finds the address and title, and loads nothing again');
    await inner(p).locator('#back').click(); ok(await shows(p, 'plain /') && await addrIs(p, 'plain.example'), 'and Back goes to the page before it came');
    await type(p, 'refuse.example/'); ok(await shows(p, 'Refuse /'), 'a website that refuses opens now');
    // A website that forges the Helper's messages, to 21Board's page and to the Helper's script there.
    await type(p, 'plain.example/forge'); await must(shows(p, 'plain /forge'), 'the website');
    await (await web(p)).evaluate(() => {
      const say = (to, m) => parent.postMessage(Object.assign({ b21helper: 1, to }, m), '*');
      for (const m of [{ op: 'at', url: 'https://evil.example/', step: true, same: false, tapped: true }, { op: 'title', title: 'Forged' }, { op: 'open', url: 'https://evil.example/' }, { op: 'failed', url: 'https://evil.example/', refused: true }, { op: 'off' }]) say('page', m);
      for (const m of [{ op: 'small', url: 'https://plain.example/forge' }, { op: 'state', locked: false, kiosk: false }, { op: 'reload' }]) say('helper', m);
    });
    await p.waitForTimeout(500); ok(await heading(await web(p)) === 'plain /forge' && (await look(p)).addr === 'plain.example/forge' && await titleOf(p) === 'plain /forge' && !tabs(d).length && !d.asked.some(a => /evil/.test(a)), `forged messages do nothing (${JSON.stringify([(await look(p)).addr, await titleOf(p), tabs(d)])})`);
    // One that sends itself to 21Board, which the Helper sees too.
    await (await web(p)).evaluate(u => { location.href = u; }, d.at); ok(await eventually(async () => (await look(p)).start) && !await saved(p), 'a website that opens 21Board is put out');
    await type(p, 'plain.example/x'); await must(shows(p, 'plain /x'), 'a plain website'); await (await web(p)).evaluate(() => { location.href = 'about:blank'; }); await must(eventually(async () => await heading(await web(p)) === ''), 'its blank page');
    ok(!(await look(p)).start && await saved(p) === 'https://plain.example/x', 'one that blanks itself stays saved'); await inner(p).locator('#re').click(); ok(await shows(p, 'plain /x'), 'and Refresh brings it back');
    // IT's settings, at once.
    await type(p, 'refuse.example/a'); await must(shows(p, 'Refuse /a'), 'a website that refuses');
    const set = async v => (await d.sw()).evaluate(v => sites.apply(v), v), wont = a => eventually(async () => (await look(p)).wont === a + ' won’t open here.');
    await set({ neverSites: ['https://refuse.example/'] }); await type(p, 'refuse.example/b'); ok(await wont('refuse.example'), 'a website IT adds to the never list isn’t helped');
    await type(p, 'csp.example/b'); ok(await shows(p, 'CSP /b'), 'and the others still are');
    await set({ on: false }); await must(eventually(async () => (await look(p)).gray === false && !(await inner(p).locator('#site').evaluate(e => /popups/.test(e.getAttribute('sandbox'))))), 'the Helper turned off'); await type(p, 'csp.example/c'); await p.waitForTimeout(500); ok(await heading(await web(p)) === '', 'turned off, it helps nothing');
    // 21Board's own name is https only, with IT's switch off too. (Nothing here answers on http.)
    const went = async u => { const o = await d.c.newPage(); await o.goto(u).catch(() => {}); const at = o.url(); await o.close(); return at; };
    const safe = [await went('http://board.example/sdk/lab.html'), await went('http://test.board.example/a'), await went('http://plain.example/a')];
    ok(safe[0] === 'https://board.example/sdk/lab.html' && safe[1] === 'https://test.board.example/a' && !/^https/.test(safe[2]), `on http, 21Board’s name and the names under it open on https, and no other website does (${safe.join(', ')})`);
    await set({}); await type(p, 'csp.example/d'); ok(await shows(p, 'CSP /d'), 'and on again');
    // Its background page stops when it's idle, and goes on where it was.
    const cdp = await d.c.browser().newBrowserCDPSession(), { targetInfos } = await cdp.send('Target.getTargets'), sw = targetInfos.find(t => t.type === 'service_worker' && /^chrome-extension/.test(t.url));
    await cdp.send('Target.closeTarget', { targetId: sw.targetId }); await (await web(p)).click('#two'); ok(await shows(p, 'CSP /two') && await addrIs(p, 'csp.example/two'), 'after a sleep, it still follows the window');
    // Gone: nothing lost, no error, and the window is as it was without it.
    await d.drop(); await must(has(false), 'the Helper going');
    ok(await heading(await web(p)) === 'CSP /two' && await saved(p) === 'https://csp.example/d' && await eventually(async () => (await look(p)).gray), 'going away, the website stays, and the address turns gray as before');
    await type(p, 'plain.example/after'); await must(shows(p, 'plain /after'), 'a website after it left'); await (await web(p)).click('#two'); await must(shows(p, 'plain /two'), 'its link'); await inner(p).locator('#back').click(); ok(await shows(p, 'plain /after'), 'and Back works');
    await (await web(p)).click('#blank'); await p.waitForTimeout(400); ok(!tabs(d).length && await heading(await web(p)) === 'plain /after', 'a new-tab link opens nothing, as before');
    // Back again, while a website that signs in is up. That page can't open a window until it loads again.
    await type(p, 'kids.example/'); await must(shows(p, 'Kids'), 'a website that signs in'); await d.add(); await must(has(true), 'it coming back'); await must(eventually(async () => await titleOf(p) === 'Kids'), 'the Helper’s script in it');
    await (await web(p)).click('#g'); ok(await eventually(async () => (await look(p)).sign === 'Sign in'), 'back again, a sign-in there says how to go on');
    await type(p, 'refuse.example/z'); ok(await shows(p, 'Refuse /z'), 'and it helps again');
  }, { late: true }),

  // Chrome keeps a page someone leaves, whole, and Playwright turns that off. A page kept that way is out of its reach,
  // so the Helper itself reads the window here, and taps go in by place.
  suite('21Board Helper: another page in 21Board’s tab, then Back, and it still knows its windows', async d => {
    const p = d.p; await board(d); const sw = await d.sw();
    await type(p, 'plain.example/x'); await must(shows(p, 'plain /x'), 'a website'); await must(eventually(async () => await titleOf(p) === 'plain /x'), 'the Helper’s script in it');
    const b = await (await web(p)).locator('#blank').boundingBox(), board21 = await sw.evaluate(async u => (await chrome.tabs.query({})).find(t => t.url === u).id, d.at);
    const inTab = f => sw.evaluate(async ([tabId, f]) => (await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, func: f === 'kept' ? () => window.kept : () => { const s = document.getElementById('shown'), h = document.querySelector('h1'); return s ? s.textContent : h ? h.textContent : ''; } })).map(r => r.result), [board21, f]).catch(() => []);
    // (Chrome may let a kept page go, such as when it's short of memory. Then it's left and come back to again.)
    let kept = false;
    for (let i = 0; i < 3 && !kept; i++) {
      await must(eventually(async () => (await inTab()).includes('plain /x')), 'the website before it goes');
      await sw.evaluate(async tabId => { await chrome.scripting.executeScript({ target: { tabId }, func: () => { addEventListener('pageshow', e => { window.kept = e.persisted; }); } }); await chrome.tabs.update(tabId, { url: 'https://elsewhere.example/' }); }, board21);
      await must(eventually(async () => (await inTab()).includes('elsewhere /')), 'another page'); await sw.evaluate(id => chrome.tabs.goBack(id), board21);
      kept = await eventually(async () => (await inTab('kept'))[0] === true, 5000);
    }
    if (!kept) return skip('this Chrome loaded the page again, so there’s nothing to check');
    await must(eventually(async () => (await inTab()).includes('plain /x')), 'the website again');
    const knows = await eventually(() => sw.evaluate(() => Array.from(sites.pages.values()).some(p => p.site)), 5000);
    // (Chrome can bring a page back a moment before it takes taps. A tap that did nothing goes again.)
    const there = async () => { const t = await inTab(); return t.includes('plain /blank') && t.includes('plain.example/blank'); };
    let went = false; for (let i = 0; i < 4 && !went; i++) { await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); went = await eventually(there, 2500); }
    ok(knows && went && !(await sw.evaluate(async () => (await chrome.tabs.query({})).filter(t => /blank$/.test(t.url) && t.url !== 'about:blank'))).length, `a new-tab link opens in the window, with its address (${JSON.stringify(await inTab())})`);
  }, { context: { ignoreDefaultArgs: ['--disable-back-forward-cache'] } }),
  ];
};
