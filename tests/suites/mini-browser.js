// Mini Browser: a website in a window. Its two safety rules on every way in, a website that sends itself to 21Board,
// the toolbar, bookmarks and icons, resizing, Zoom, Crop, a locked board, Board Sync, and three sizes in every language.
// The websites are made up, at https addresses under .example, answered here. Nothing reaches the Internet.
// (tests/mini-browser-engine.js checks the addresses and the view's math.)
'use strict';
module.exports = T => {
  const { ok, freeBoard, lockBoard, unlockBoard, eventually, boardUp, ZC, setLanguage, setTheme, BASE, syncDev, linkFolder, syncNow, deliver, exchange, saveData, copiesOf } = T;
  const K = 'mini-browser:1';
  const inner = (p, k = K) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
  const saved = (p, k = K) => ZC.saved(p, k), conf = (p, k = K) => ZC.conf(p, k), menuOf = (p, k = K) => ZC.menuOf(p, k);
  const choose = (p, label, k = K) => ZC.choose(p, label, k);
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };

  // ---- The websites. Each page says its path, and has links of every kind.
  const ICON = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAKUlEQVR42u3NMQEAAAgDINc/9Izh4QeFaZLk2GQSCAQCgUAgEAgEAoFgC7I6AT/Tj9k3AAAAAElFTkSuQmCC', 'base64');   // 32 × 32
  const PAGE = (host, path) => `<!doctype html><title>${host}</title><style>body{margin:0;font:20px/1.4 system-ui;background:linear-gradient(#e0f2fe,#fde68a);height:3000px}a,button{display:inline-block;margin:12px;padding:10px}</style>
    <h1 id="at">${path}</h1><a id="two" href="/two">Two</a><a id="blank" href="/blank" target="_blank">Blank</a><a id="new" href="/new" target="_new">New</a><button id="push" onclick="history.pushState({}, '', '/pushed')">Push</button><p id="w"></p>
    <script>onresize = () => { document.getElementById('w').textContent = innerWidth + 'x' + innerHeight; }; onresize(); try { window.reach = parent.document ? 'reached' : 'none'; } catch (e) { window.reach = 'blocked'; }</script>`;
  // asked: every address a website was asked for. SECURE is this test's board again on https, as the real one is, so a
  // website can send its frame there (toBoard: where sneaky.example does).
  const SECURE = 'https://board.example/';
  const sites = async (ctx, { toBoard = SECURE } = {}) => {
    const asked = [];
    await ctx.route(/^https?:\/\/[^/]*\.example([/:?#]|$)/, async r => {
      const u = new URL(r.request().url());
      if (u.hostname === 'board.example') return r.fulfill({ response: await r.fetch({ url: BASE + u.pathname.slice(1) }) });
      const html = (body, headers = {}) => r.fulfill({ status: 200, headers: Object.assign({ 'Content-Type': 'text/html' }, headers), body });
      asked.push(u.href);
      if (/\.(png|ico)$/.test(u.pathname)) return u.hostname === 'planets.example' ? r.fulfill({ status: 200, contentType: 'image/png', body: ICON }) : r.fulfill({ status: 404, body: '' });
      if (u.hostname === 'sneaky.example') return html(`<!doctype html><h1 id="at">Sneaky</h1><script>setTimeout(() => { location.href = ${JSON.stringify(toBoard)}; }, 300)</script>`);
      if (u.hostname === 'loud.example') return html(PAGE('loud', u.pathname) + `<script>for (let i = 0; i < 3; i++) alert('Hello'); confirm('Hello?'); onbeforeunload = e => { e.preventDefault(); e.returnValue = 'Stay?'; };</script>`);
      if (u.hostname === 'search.example') return html(PAGE('search', u.pathname) + '<input id="q"><script>q.focus()</script>');   // (as a search page does)
      if (u.hostname === 'slow.example') await new Promise(done => setTimeout(done, 1500));   // (a website that takes a while)
      if (u.hostname === 'refuse.example') return html(PAGE('refuse', '/'), { 'X-Frame-Options': 'DENY' });
      return html(PAGE(u.hostname, u.pathname));
    });
    return asked;
  };
  const start = async (browser, { w = 1040, h = 700, data, viewport = { width: 1366, height: 900 }, opts = {}, site = {}, at = BASE } = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport }, opts));
    const asked = await sites(ctx, site), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(at); await boardUp(page); await freeBoard(page);
    if (data) await page.evaluate(([k, d]) => { window.__board21.state.data.set(k, d); }, [K, data]);
    await page.evaluate(() => window.__board21.openWidget('mini-browser'));
    await must(ZC.connected(page, K), 'Mini Browser opening');
    await sizeTo(page, w, h);
    return { ctx, page, errors, asked };
  };
  const sizeTo = async (p, w, h, x = 40, y = 40) => {
    await p.evaluate(([k, x, y, w, h]) => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, { x, y, w, h: h + 40 }); b.focusWin(k); }, [K, x, y, w, h]);
    await p.waitForTimeout(350);
  };
  const type = async (p, text) => { if (await inner(p).locator('#typed').isHidden()) await inner(p).locator('#shown').click(); await inner(p).locator('#typed').fill(text); await inner(p).locator('#typed').press('Enter'); await p.waitForTimeout(250); };
  // The website's own frame, and the path it shows. null when there's none.
  const siteFrame = p => { const w = p.frames().find(f => /widgets\/mini-browser\/index\.html/.test(f.url())); return (w && w.childFrames()[0]) || null; };
  const pathOf = async p => { const f = siteFrame(p); return f ? f.evaluate(() => (document.getElementById('at') || {}).textContent || '').catch(() => '') : null; };
  const shows = (p, path, ms) => eventually(async () => (await pathOf(p)) === path, ms);
  const look = p => inner(p).locator('html').evaluate(() => {
    const vis = id => { const e = document.getElementById(id); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const id = x => document.getElementById(x), txt = x => (vis(x) ? id(x).textContent.trim() : '');
    const s = id('site'), r = s && s.getBoundingClientRect();
    return { start: vis('start'), wont: txt('wtitle'), tab: vis('wtab'), tryIt: vis('wtry'), marks: vis('marks'), addr: txt('shown'), moved: id('addr').classList.contains('moved'), star: vis('star') ? (id('star').classList.contains('on') ? 'on' : 'off') : '',
      say: txt('say'), back: !id('back').disabled, fwd: !id('fwd').disabled, pc: txt('pc'), bar: vis('bar'), sheet: vis('shade'), serr: txt('serr'), snote: txt('snote'), name: id('sname').value,
      tiles: [...document.querySelectorAll('#grid .tile:not(.add)')].map(t => t.querySelector('.nm').textContent), pics: [...document.querySelectorAll('#grid .tile:not(.add) .pic')].map(x => x.querySelector('img') ? 'icon' : x.textContent), add: vis('madd'),
      site: s && !id('stage').hidden ? { w: s.clientWidth, h: s.clientHeight, scale: +(r.width / s.offsetWidth).toFixed(3), x: Math.round(r.left), y: Math.round(r.top) } : null, stage: id('stage').hidden ? null : (q => [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)])(id('stage').getBoundingClientRect()), w: innerWidth, h: innerHeight };
  });
  const win = p => p.evaluate(k => { const w = window.__board21.state.wins.get(k), d = w.disp; return { x: d.x, y: d.y, w: d.w, h: d.h, max: !!w.inst.maximized, crop: w.el.classList.contains('cropping'), title: w.subtitle, focused: w.el.classList.contains('focused') }; }, K);
  // A drag on a handle of the window, dx and dy, in steps. seen(i) runs after each.
  const pull = async (p, h, dx, dy, seen) => {
    const b = await p.locator(`.win[data-ikey="${K}"] .grip.${h}`).boundingBox(), x = b.x + b.width / 2, y = b.y + (h === 'n' ? b.height / 3 : b.height / 2);
    await p.mouse.move(x, y); await p.mouse.down();
    for (let i = 1; i <= 10; i++) { await p.mouse.move(x + dx * i / 10, y + dy * i / 10); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); if (seen) await seen(i); }
    await p.mouse.up(); await p.waitForTimeout(250);
  };
  // Where a point of the website is on the screen: its frame's top left and its scale.
  const place = async p => { const b = await inner(p).locator('#site').boundingBox(); return [b.x, b.y, b.width]; };
  const URL1 = 'https://planets.example/';

  return [
  ['Mini Browser: a website opens, its links stay in the window, and Back, Forward, and Refresh', async browser => {
    const { ctx, page, errors, asked } = await start(browser);
    let s = await look(page), w = await win(page);
    ok(s.start && !s.site && s.addr === 'Website address' && !s.star && w.w === 1040 && w.h === 740, `a new window shows the start page at 1040 × 700 (${JSON.stringify([s.start, s.addr, w.w, w.h - 40])})`);
    ok(asked.length === 0, `nothing is asked for before a website is opened (${asked.join(' ')})`);
    await page.click('.picker-btn.left');
    const tile = await page.locator('#panel.open [data-widget="mini-browser"]').evaluateAll(ts => ts.map(t => t.querySelectorAll('.devtag').length));
    ok(tile.join() === '0', `its tile is in every teacher’s Widget Picker, with no DEV tag (${JSON.stringify(tile)})`);
    await page.click('.picker-btn.left');
    await type(page, 'planets.example/one');
    ok(await shows(page, '/one'), 'a typed address opens, with https added');
    s = await look(page);
    ok(s.addr === 'planets.example/one' && !s.moved && s.star === 'off' && !s.back && !s.fwd, `its address shows, with a star to keep it, and nothing to go back to (${JSON.stringify([s.addr, s.star, s.back, s.fwd])})`);
    ok(await siteFrame(page).evaluate(() => window.reach) === 'blocked', 'the website can’t reach the window’s page');
    ok((await saved(page)).url === 'https://planets.example/one', 'the website is saved');
    await siteFrame(page).click('#two');
    ok(await shows(page, '/two') && await eventually(async () => (await look(page)).back), 'a link opens in the window, and Back lights up');
    s = await look(page);
    ok(s.moved && !s.star && (await saved(page)).url === 'https://planets.example/one', 'after a link, the address turns gray, with no star, and where the link went isn’t saved');
    await inner(page).locator('#back').click();
    ok(await shows(page, '/one') && await eventually(async () => { const q = await look(page); return !q.back && q.fwd && !q.moved && q.star === 'off'; }), 'Back goes back, and the address and star return');
    await inner(page).locator('#fwd').click();
    ok(await shows(page, '/two') && await eventually(async () => (await look(page)).moved), 'Forward goes forward');
    await inner(page).locator('#re').click();
    ok(await shows(page, '/one'), 'Refresh opens the address in the bar again');
    await siteFrame(page).click('#new');
    ok(await shows(page, '/new'), 'a link to _new stays in the window');
    await siteFrame(page).click('#blank'); await page.waitForTimeout(400);
    ok(ctx.pages().length === 1 && await pathOf(page) === '/new', 'a link to a new tab opens nothing outside 21Board');
    // Back in one of two windows never moves the other, or the board.
    await page.evaluate(() => window.__board21.openWidget('mini-browser')); await must(ZC.connected(page, 'mini-browser:2'), 'a second window opening');
    await page.evaluate(() => window.__board21.setRect('mini-browser:2', { x: 700, y: 100, w: 600, h: 500 })); await page.waitForTimeout(300);
    await inner(page, 'mini-browser:2').locator('#shown').click(); await inner(page, 'mini-browser:2').locator('#typed').fill('noicon.example/b'); await inner(page, 'mini-browser:2').locator('#typed').press('Enter');
    const f2 = () => page.frames().find(f => /noicon\.example/.test(f.url())), at2 = () => f2().evaluate(() => document.getElementById('at').textContent).catch(() => '');
    await must(eventually(async () => await at2() === '/b'), 'the second window’s website opening'); await f2().click('#two'); await must(eventually(async () => await at2() === '/two'), 'its link opening');
    await page.evaluate(k => window.__board21.focusWin(k), K);
    await inner(page).locator('#back').click(); await page.waitForTimeout(500);
    ok(await at2() === '/two' && page.url() === BASE, 'Back in one window leaves the other window and the board where they are');
    await type(page, 'planets.example/one'); await must(shows(page, '/one'), 'a website opened here'); await type(page, 'slow.example/a'); s = await look(page);
    ok(s.addr === 'slow.example/a' && await pathOf(page) !== '/a', `a new address shows at once, while its website loads (${s.addr})`);
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: only https opens, and never 21Board, typed, saved, or imported', async browser => {
    const { ctx, page, errors, asked } = await start(browser);
    const own = new URL(BASE).host;
    const bad = { 'javascript:document.title=1': 'not a website', 'JaVaScript:alert(1)': 'not a website', 'data:text/html,<b>hi': 'not a website', 'file:///etc/hosts': 'not a website', 'blob:https://planets.example/1': 'not a website',
      [BASE]: '21Board', [own + '/index.html']: '21Board', 'https://boardapp.ccsd21.org/': '21Board', 'BOARDAPP.ccsd21.org.': '21Board', 'solar system': 'website’s address', 'planets.example/a.pdf': 'PDF' };
    const wrong = [];
    for (const [t, want] of Object.entries(bad)) { await type(page, t); const s = await look(page); if (!s.say.includes(want) || !s.start || siteFrame(page)) wrong.push(`${t}: “${s.say}”`); }
    ok(!wrong.length && !asked.length, `each is refused with why, and opens nothing (${wrong.join(' | ')}${asked.join(' ')})`);
    ok((await saved(page) || {}).url !== BASE && !(await saved(page) || {}).url, 'and nothing refused is saved');
    await type(page, 'http://planets.example/plain');
    ok(await shows(page, '/plain') && asked.every(u => u.startsWith('https://')), `an http address opens over https only (${asked.join(' ')})`);
    ok(!(await look(page)).say, 'the message goes once one opens');
    // Saved, synced, and imported content: the same rules, and a refused bookmark is kept.
    const marks = [{ id: 'a', url: 'javascript:parent.hacked=1', name: 'Bad' }, { id: 'b', url: BASE, name: 'Board' }, { id: 'c', url: URL1, name: 'Planets' }];
    for (const u of ['javascript:parent.hacked=1', BASE, 'data:text/html,x', 7]) {
      await page.evaluate(([k, d]) => { const b = window.__board21, w = b.state.wins.get(k); b.state.data.set(k, d); w.post('data', { data: d, reason: 'remote' }); }, [K, { bookmarks: marks, url: u, view: null }]);
      await page.waitForTimeout(250);
      const s = await look(page);
      if (!s.start || siteFrame(page)) wrong.push(String(u));
    }
    ok(!wrong.length, `saved content with a refused address opens the start page (${wrong.join(' ')})`);
    await inner(page).locator('#ribbon').click();
    let s = await look(page);
    ok(s.tiles.join() === 'Bad,Board,Planets', `refused bookmarks from a file stay in the list (${s.tiles})`);
    await inner(page).locator('.tile').nth(0).click(); await page.waitForTimeout(200); const a = (await look(page)).say;
    await inner(page).locator('.tile').nth(1).click(); await page.waitForTimeout(200); const b = (await look(page)).say;
    ok(a.includes('not a website') && b.includes('That’s 21Board') && !siteFrame(page) && await page.evaluate(() => window.hacked === undefined), `and open nothing (${a} | ${b})`);
    await inner(page).locator('.tile').nth(2).click();
    ok(await shows(page, '/') && !(await look(page)).say, 'a good one beside them opens, and the message goes');
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: a website that sends itself to 21Board is closed, and no second 21Board starts', async browser => {
    for (const [what, to] of [['the board', SECURE], ['a widget’s page', SECURE + 'widgets/notes/index.html'], ['the widget lab', SECURE + 'sdk/lab.html']]) {
      const { ctx, page } = await start(browser, { at: SECURE, opts: { serviceWorkers: 'block' }, site: { toBoard: to } });
      // (Counts each 21Board that gets as far as opening its saved boards.)
      let opened = 0;
      await page.exposeFunction('__opened', () => { opened++; });
      await page.addInitScript(() => { if (window.top !== window) { const o = indexedDB.open.bind(indexedDB); indexedDB.open = (...a) => { window.top.__opened(); return o(...a); }; } });
      await type(page, 'sneaky.example');
      const shut = await eventually(async () => (await look(page)).start && !siteFrame(page));
      const toast = await page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast span'), t => t.textContent).join(' | '));
      ok(shut && toast.includes('tried to open 21Board') && opened === 0 && !(await saved(page)).url, `a website that opens ${what} is closed and forgotten, and nothing saved is opened in it (${JSON.stringify([shut, toast, opened])})`);
      await ctx.close();
    }
    // 21Board, a widget, and an app stop by themselves too, before the window empties the frame.
    const { ctx, page } = await start(browser, { at: SECURE, opts: { serviceWorkers: 'block' } });
    const ran = await page.evaluate(async base => {
      const w = document.querySelector('.win iframe').contentWindow, out = [];
      for (const path of ['index.html', 'widgets/notes/index.html', 'widgets/timer/app/index.html']) {
        const f = w.document.createElement('iframe'); f.src = base + path; w.document.body.append(f);
        await new Promise(r => setTimeout(r, 1200));   // (long enough for any to start)
        out.push(!!f.contentWindow.__board21 || !!f.contentWindow.Board21); f.remove();
      }
      return out;
    }, SECURE);
    ok(ran.join() === 'false,false,false', `21Board, a widget’s page, and an app don’t start inside a Mini Browser (${ran})`);
    await ctx.close();
  }],

  ['Mini Browser: bookmarks, from the star, Add, and the menu, edited, moved, and deleted, with each site’s icon', async browser => {
    const { ctx, page, errors, asked } = await start(browser);
    await type(page, 'planets.example/one'); await shows(page, '/one');
    await inner(page).locator('#star').click();
    let s = await look(page);
    ok(s.sheet && s.name === 'Planets', `the star opens the sheet with a name from the site (${s.name})`);
    await inner(page).locator('#sname').fill('Planet Pages'); await inner(page).locator('#syes').click(); await page.waitForTimeout(200);
    s = await look(page);
    const v = await saved(page);
    ok(!s.sheet && s.star === 'on' && !s.marks && v.bookmarks.length === 1 && v.bookmarks[0].name === 'Planet Pages' && (await win(page)).title === 'Planet Pages', `saved: the star fills, and the title bar shows its name (${JSON.stringify(v.bookmarks)})`);
    // Add, from the tiles.
    await inner(page).locator('#ribbon').click(); await inner(page).locator('#madd').click();
    await inner(page).locator('#slink').fill('planets.example/one/'); await inner(page).locator('#syes').click(); await page.waitForTimeout(150);
    ok((await look(page)).serr === 'Planet Pages has this link already.', `the same link twice says which has it (${(await look(page)).serr})`);
    await inner(page).locator('#slink').fill('javascript:alert(1)'); await inner(page).locator('#syes').click(); await page.waitForTimeout(150);
    ok((await look(page)).serr.includes('not a website') && (await saved(page)).bookmarks.length === 1, 'a refused link isn’t added');
    await inner(page).locator('#slink').fill('https://www.ixl.com/math');
    ok(await eventually(async () => { const q = await look(page); return q.snote.startsWith('IXL won’t open here.') && q.name === 'IXL'; }), 'a site known to refuse is said before it’s saved');
    await inner(page).locator('#slink').fill('noicon.example'); await must(eventually(async () => (await look(page)).name === 'Noicon'), 'a name from the link'); await inner(page).locator('#syes').click();
    ok(await eventually(async () => { const q = await look(page); return q.marks && q.tiles.join() === 'Planet Pages,Noicon' && q.pics.join() === 'icon,N'; }), `each tile shows the site’s own icon, or a letter (${JSON.stringify((await look(page)).pics)})`);
    ok(asked.filter(u => /\.(png|ico)$/.test(u)).every(u => /^https:\/\/(planets|noicon)\.example\/(apple-touch-icon\.png|favicon\.ico)$/.test(u)), `icons are asked only from the sites (${asked.filter(u => /\.(png|ico)$/.test(u)).join(' ')})`);
    await choose(page, 'Add bookmark…'); await inner(page).locator('#slink').fill('maps.example'); await must(eventually(async () => (await look(page)).name === 'Maps'), 'a name from the link'); await inner(page).locator('#syes').click(); await page.waitForTimeout(200);
    ok((await look(page)).tiles.join() === 'Planet Pages,Noicon,Maps', 'Add bookmark… in the menu adds one');
    // From the keyboard: the website under the tiles is out of the way, and closing the sheet goes back to its tile.
    const at = () => inner(page).locator('html').evaluate(() => { const e = document.activeElement; return e.closest('.tile') ? e.querySelector('.nm').textContent : e.id; });
    await inner(page).locator('#ribbon').focus(); await page.keyboard.press('Tab');
    ok(await at() === 'medit', `Tab goes from the ribbon to Edit, not into the website under it (${await at()})`);
    // Edit: move with a drag, change, and delete.
    await inner(page).locator('#medit').click();
    await inner(page).locator('.tile').nth(1).focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    ok(await at() === 'Noicon' && !(await look(page)).sheet, `Escape closes the sheet, back on its tile (${await at()})`);
    const box = async i => { const b = await inner(page).locator('.tile').nth(i).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const from = await box(2), to = await box(0);
    await page.mouse.move(...from); await page.mouse.down(); await page.mouse.move(from[0] - 30, from[1], { steps: 3 }); await page.mouse.move(to[0] - 6, to[1], { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(500);
    s = await look(page);
    ok(s.tiles.join() === 'Maps,Planet Pages,Noicon' && !s.sheet && (await saved(page)).bookmarks.map(b => b.name).join() === s.tiles.join(), `a drag moves a tile (${s.tiles})`);
    await inner(page).locator('.tile').nth(1).focus(); await page.keyboard.press('Shift+ArrowLeft'); await page.waitForTimeout(150);
    ok((await look(page)).tiles.join() === 'Planet Pages,Maps,Noicon', 'Shift and an arrow move one from the keyboard');
    await inner(page).locator('.tile').nth(1).click(); await inner(page).locator('#sname').fill('Map Room'); await inner(page).locator('#syes').click(); await page.waitForTimeout(150);
    await inner(page).locator('.tile').nth(2).click(); await inner(page).locator('#sdel').click(); await page.waitForTimeout(150);
    ok((await saved(page)).bookmarks.map(b => b.name).join() === 'Planet Pages,Map Room', `one is renamed, and one deleted (${(await saved(page)).bookmarks.map(b => b.name)})`);
    // One deleted in another tab while its sheet is open here: Save adds it again.
    await inner(page).locator('.tile').nth(1).click(); await inner(page).locator('#sname').fill('Map Room');
    await page.evaluate(k => { const b = window.__board21, d = JSON.parse(JSON.stringify(b.state.data.get(k))); d.bookmarks.pop(); b.state.data.set(k, d); b.state.wins.get(k).post('data', { data: d, reason: 'remote' }); }, K); await page.waitForTimeout(150);
    await inner(page).locator('#syes').click(); await page.waitForTimeout(150); s = await look(page);
    ok(!s.sheet && s.tiles.join() === 'Planet Pages,Map Room' && (await saved(page)).bookmarks.length === 2, `one deleted elsewhere while it was edited here is saved again (${JSON.stringify([s.serr, s.tiles])})`);
    ok(await inner(page).locator('.tile').nth(1).getAttribute('title') === 'Map Room', 'a tile’s tooltip has its whole name');
    await inner(page).locator('#medit').click(); await inner(page).locator('.tile').nth(1).click();
    ok(await shows(page, '/') && !(await look(page)).marks && (await win(page)).title === 'Map Room', 'a tile opens its website');
    // A template has the window and leaves out the bookmarks and the website.
    const tpl = await page.evaluate(async () => JSON.stringify(await window.__board21.buildExport('template')));
    ok(tpl.includes('mini-browser') && !tpl.includes('planets.example') && !tpl.includes('Map Room'), 'a template leaves the bookmarks and the website out');
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: resizing, Zoom, and Crop keep the website where it should be', async browser => {
    const { ctx, page, errors } = await start(browser, { viewport: { width: 1600, height: 1000 }, data: { bookmarks: [], url: URL1, view: null } });
    await must(shows(page, '/'), 'the saved website opening');
    // Resizing: as wide as the window, and never laid out narrower than 1024.
    let s = await look(page);
    ok(s.site.w === 1040 && s.site.scale === 1 && s.stage.join() === `0,56,1040,${s.h - 56}`, `at 1040 the website is as wide as the window (${JSON.stringify(s.site)})`);
    await sizeTo(page, 512, 500); s = await look(page);
    ok(s.site.w === 1024 && s.site.scale === 0.5 && s.site.h === (500 - 56) * 2, `at 512 it’s laid out 1024 wide and drawn at half size (${JSON.stringify(s.site)})`);
    await sizeTo(page, 1300, 700); s = await look(page);
    ok(s.site.w === 1300 && s.site.scale === 1, `at 1300 it shows more (${JSON.stringify(s.site)})`);
    await sizeTo(page, 1040, 700, 200, 100);
    // Zoom: the slider's buttons, a drag, and the wheel. The website doesn't get the taps.
    await inner(page).locator('#zoom').click(); await page.waitForTimeout(150);
    for (let i = 0; i < 4; i++) await inner(page).locator('#plus').click();
    s = await look(page);
    ok(s.pc === '175%' && s.site.scale === 1.75 && s.site.w === 1040, `+ goes up in steps, and the website isn’t laid out again (${JSON.stringify([s.pc, s.site])})`);
    const b0 = await place(page), g = await inner(page).locator('#glass').boundingBox(), cx = g.x + 500, cy = g.y + 300;
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 120, cy - 80, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
    const b1 = await place(page);
    ok(Math.abs(b1[0] - b0[0] + 120) <= 1 && Math.abs(b1[1] - b0[1] + 80) <= 1, `a drag moves the website with the finger (${b0} → ${b1})`);
    let w0 = await win(page); const part = async () => { const q = await look(page); return [-q.site.x / q.site.scale, (56 - q.site.y) / q.site.scale, q.stage[2] / q.site.scale].map(n => Math.round(n)); }, p0 = await part();
    await pull(page, 'se', 200, 60);
    let w1 = await win(page); const p1 = await part();
    ok(w1.w > w0.w + 90 && Math.abs((w1.w / (w1.h - 96)) / (w0.w / (w0.h - 96)) - 1) < 0.01 && p1.every((n, i) => Math.abs(n - p0[i]) <= 2), `resizing in Zoom keeps the shape and the part that shows, bigger (${JSON.stringify([w0.w, w0.h, w1.w, w1.h, p0, p1])})`);
    // From the keyboard: an arrow on the slider is a step, the arrows on the website move it, and Escape goes back to Zoom.
    const at = () => inner(page).locator('html').evaluate(() => document.activeElement.id);
    await page.keyboard.press('Escape'); const left = await at(); await page.keyboard.press('Enter'); await page.waitForTimeout(150); const on = await at();
    const pcs = []; for (const k of ['ArrowDown', 'ArrowLeft', 'ArrowRight']) { await page.keyboard.press(k); await page.waitForTimeout(100); pcs.push((await look(page)).pc); }
    ok(left === 'zoom' && on === 'sl' && pcs.join() === '200%,175%,200%', `Escape goes back to the Zoom button, Enter to its slider, and an arrow is a step (${[left, on, ...pcs]})`);
    await inner(page).locator('#glass').focus(); const k0 = await place(page); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(100); const k1 = await place(page);
    ok(k1[0] < k0[0] - 20 && k1[1] < k0[1] - 20 && await inner(page).locator('#glass').getAttribute('aria-label'), `and the arrows move the website (${k0} → ${k1})`);
    await inner(page).locator('#zdone').click(); await page.waitForTimeout(150);
    const kept = (await saved(page)).view;
    ok(kept && kept.kind === 'zoom' && await inner(page).locator('#glass').isHidden(), 'Done keeps the zoom, saves it, and the website works again');
    await choose(page, 'Reset zoom'); s = await look(page);
    ok(s.site.x === 0 && (await saved(page)).view === null, 'Reset zoom goes back');
    await sizeTo(page, 1040, 700, 200, 100);
    // Crop: black edges on a light board. The website holds still, whichever edge moves.
    await inner(page).locator('#crop').click(); await page.waitForTimeout(200);
    const ring = () => page.evaluate(k => { const e = document.querySelector(`.win[data-ikey="${k}"]`); return [getComputedStyle(e).getPropertyValue('--focus-ring').trim(), getComputedStyle(e.querySelector('.grip.e'), '::after').backgroundColor, getComputedStyle(e.querySelector('.win-title')).backgroundColor]; }, K);
    ok(await eventually(async () => (await ring()).join() === '#000000,rgb(0, 0, 0),rgb(0, 0, 0)'), `Crop turns the window’s edge, handles, and title bar black on a light board (${await ring()})`);
    w0 = await win(page);
    const at0 = await place(page); let off = 0;
    const still = async () => { const q = await place(page); off = Math.max(off, Math.abs(q[0] - at0[0]), Math.abs(q[1] - at0[1]), Math.abs(q[2] - at0[2])); };
    await pull(page, 'w', 260, 0, still); await pull(page, 'n', 0, 120, still); await pull(page, 'se', -300, -180, still); await still();
    w1 = await win(page);
    ok(off <= 1.5, `the website stays still through the left, top, and corner drags (${off.toFixed(2)} px at most)`);
    ok(Math.abs(w1.w - (w0.w - 560)) <= 2 && Math.abs(w1.h - (w0.h - 300)) <= 2, `the window is cut down to the part inside (${JSON.stringify([w0, w1])})`);
    await pull(page, 'w', -900, 0, null); const wide = await win(page);
    ok(Math.abs(wide.x - w0.x) <= 1, `an edge stops where the website ends (${wide.x}, from ${w0.x})`);
    await pull(page, 'w', 260, 0, null);
    await inner(page).locator('#cdone').click(); await page.waitForTimeout(250);
    s = await look(page); let v = (await saved(page)).view; w1 = await win(page);
    ok(!w1.crop && s.bar && v.kind === 'crop' && Math.abs(v.x - 260) <= 1 && Math.abs(v.y - 120) <= 1 && Math.abs(v.w - 480) <= 2, `Done keeps the crop, and the toolbar stays (${JSON.stringify(v)})`);
    // The cropped part grows with the window, and fills a full board without more of the page showing.
    const c0 = await part(); await pull(page, 'se', 240, 60); const c1 = await part(), w2 = await win(page);
    ok(w2.w > w1.w + 90 && c1.every((n, i) => Math.abs(n - c0[i]) <= 2), `after a crop, the same part shows bigger in a bigger window (${JSON.stringify([c0, c1, w1.w, w2.w])})`);
    await page.evaluate(k => window.__board21.setMaximized(k, true), K); await page.waitForTimeout(400); s = await look(page);
    ok(Math.abs(s.stage[2] / s.stage[3] - v.w / v.h) < 0.02 && (s.stage[3] >= s.h - 58 || s.stage[2] >= s.w - 2), `filling the board, the crop keeps its shape in the middle (${s.stage} of ${s.w} × ${s.h})`);
    await page.evaluate(k => window.__board21.setMaximized(k, false), K); await page.waitForTimeout(400);
    // A reload keeps it, and Reset crop brings back the website and the window's size.
    await page.reload(); await boardUp(page); await must(shows(page, '/'), 'the website opening after a reload'); await page.waitForTimeout(300);
    const c2 = await part(); ok(c2.every((n, i) => Math.abs(n - c0[i]) <= 2), `a reload shows the same part (${c2})`);
    await choose(page, 'Reset crop'); await page.waitForTimeout(400); s = await look(page); w2.after = await win(page);
    ok(s.site.x === 0 && s.site.scale === 1 && Math.abs(w2.after.w - 1040) <= 1 && Math.abs(w2.after.h - 740) <= 1 && (await saved(page)).view === null, `Reset crop shows the whole website in a window as big as before (${JSON.stringify([s.site, w2.after])})`);
    // Reset while cropping, and white on a dark board.
    await setTheme(page, 'dark'); await sizeTo(page, 1040, 700, 200, 100); w0 = await win(page);
    await inner(page).locator('#crop').click(); await page.waitForTimeout(200);
    ok(await eventually(async () => (await ring()).join() === '#ffffff,rgb(255, 255, 255),rgb(255, 255, 255)'), `on a dark board it’s white (${await ring()})`);
    await pull(page, 'nw', 300, 200); await inner(page).getByRole('button', { name: 'Reset', exact: true }).click(); await page.waitForTimeout(400); w1 = await win(page); s = await look(page);
    ok([w1.x - w0.x, w1.y - w0.y, w1.w - w0.w, w1.h - w0.h].every(n => Math.abs(n) <= 1) && w1.crop && s.site.x === 0 && s.site.y === 56, `Reset puts the window and the website back (${JSON.stringify([w0, w1, s.site])})`);
    await inner(page).locator('#cdone').click(); await page.waitForTimeout(200);
    ok(!(await win(page)).crop && (await saved(page)).view === null, 'and Done then keeps no crop');
    // A window that fills the board gets edges to drag, and the website doesn't move.
    await page.evaluate(k => window.__board21.setMaximized(k, true), K); await page.waitForTimeout(400); const f0 = await place(page);
    await inner(page).locator('#crop').click(); await page.waitForTimeout(400); const f1 = await place(page); w1 = await win(page);
    ok(!w1.max && w1.crop && f1.every((n, i) => Math.abs(n - f0[i]) <= 1), `Crop from a full board: a window as big as the board, and the website stays put (${JSON.stringify([w1, f0, f1])})`);
    const back = async () => { const m = (await win(page)).max; await page.evaluate(k => window.__board21.setMaximized(k, false), K); await page.waitForTimeout(400); const q = await win(page); await page.evaluate(k => window.__board21.setMaximized(k, true), K); await page.waitForTimeout(400); return [m, q.w, q.h - 40]; };
    await inner(page).locator('#cdone').click(); await page.waitForTimeout(400); let bk = await back();
    ok(bk.join() === 'true,1040,700', `Done with nothing cropped: it still fills the board, and Zoom back out gives its size (${bk})`);
    await inner(page).locator('#crop').click(); await page.waitForTimeout(400); await pull(page, 'se', -300, -200); await inner(page).locator('#cdone').click(); await page.waitForTimeout(300);
    await choose(page, 'Reset crop'); await page.waitForTimeout(500); bk = await back();
    ok(bk.join() === 'true,1040,700' && (await saved(page)).view === null, `Reset crop fills the board again, and Zoom back out gives its size (${bk})`);
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: a site that refuses, no Internet, a tap in the website, a second tab, and a locked board', async browser => {
    const { ctx, page, errors, asked } = await start(browser);
    const dialogs = []; page.on('dialog', d => { dialogs.push(d.type()); d.dismiss().catch(() => {}); });
    await type(page, 'pbskids.org');
    let s = await look(page);
    ok(s.wont === 'PBS Kids won’t open here.' && s.tab && s.tryIt && !siteFrame(page) && !asked.length, `a site known to refuse says so and asks for nothing (${s.wont})`);
    // A website's own messages never show, and it can't ask to stay.
    await type(page, 'loud.example/in'); await shows(page, '/in'); await siteFrame(page).click('#at'); await type(page, 'planets.example');
    ok(await shows(page, '/') && !dialogs.length, `a website can’t put a message over the board, or keep another from opening (${dialogs})`);
    // A tap in the website brings its window to the front. A website that takes the keyboard by itself doesn't.
    await page.evaluate(() => window.__board21.openWidget('notes')); await must(ZC.connected(page, 'notes:1'), 'Notes opening');
    await page.evaluate(() => { window.__board21.setRect('notes:1', { x: 1100, y: 600, w: 220, h: 200 }); window.__board21.focusWin('notes:1'); }); await page.waitForTimeout(400);
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.waitForSelector('#menu.open');
    await siteFrame(page).click('#at');
    ok(await eventually(async () => (await win(page)).focused && !(await page.locator('#menu.open').count())), 'a tap in the website brings its window to the front and closes an open menu');
    await type(page, 'search.example/s'); await shows(page, '/s'); await page.evaluate(() => window.__board21.focusWin('notes:1')); await page.waitForTimeout(400); await page.mouse.move(1200, 850);
    const front = () => page.evaluate(k => { const i = window.__board21.state.insts; return i.get(k).z > i.get('notes:1').z; }, K), before = await front();
    await page.reload(); await boardUp(page); await must(shows(page, '/s'), 'the website opening with the board'); await must(eventually(() => siteFrame(page).evaluate(() => document.hasFocus())), 'the website taking the keyboard'); await page.waitForTimeout(700);   // (two looks at it, 300 ms apart)
    ok(!before && !await front(), 'as the board opens, a website that takes the keyboard by itself stays behind the window in front');
    // Another tab of the same board follows.
    const two = await ctx.newPage(); await two.goto(BASE); await boardUp(two); await must(shows(two, '/s'), 'the second tab opening the website');
    await page.bringToFront(); await type(page, 'maps.example/m');
    ok(await shows(two, '/m') && (await saved(two)).url === 'https://maps.example/m', 'a second tab opens the same website');
    await sizeTo(page, 900, 640); await inner(page).locator('#crop').click(); await page.waitForTimeout(200); await pull(page, 'e', -300, 0); await inner(page).locator('#cdone').click(); await page.waitForTimeout(400);
    await choose(page, 'Reset crop'); const sizes = async () => (await Promise.all([page, two].map(win))).map(w => [w.w, w.h - 40]).join(' ');
    ok(await eventually(async () => await sizes() === '900,640 900,640') && (await page.waitForTimeout(500), await sizes()) === '900,640 900,640', `Reset crop gives the window its size back, in both tabs (${await sizes()})`);
    await two.close();
    // Locked: no typing, star, Add, or Crop. Bookmarks still open.
    await inner(page).locator('#star').click(); await inner(page).locator('#syes').click(); await page.waitForTimeout(150);
    await lockBoard(page); await page.waitForTimeout(300); s = await look(page);
    ok(!s.star && await inner(page).locator('#shown').isDisabled() && await inner(page).locator('#crop').isDisabled(), 'locked: no typing, no star, and no Crop');
    await inner(page).locator('#ribbon').click(); s = await look(page);
    ok(s.tiles.join() === 'Maps' && !s.add && await inner(page).locator('#medit').isHidden(), 'locked: the tiles have no Add or Edit');
    const m = await menuOf(page); ok(/Add bookmark….*(disabled|grey|✗|\()/i.test(m) || await page.evaluate(k => window.__board21.state.wins.get(k).menuItems.filter(i => ['add', 'tab', 'crop', 'bar'].includes(i.id)).every(i => i.disabled), K), `locked: those rows are greyed in the menu (${m})`);
    await inner(page).locator('.tile').first().click(); ok(await shows(page, '/m'), 'locked: a bookmark still opens');
    await unlockBoard(page);
    // Show toolbar off: the website gets the room. In Zoom its row still shows.
    const h0 = (await look(page)).stage; await choose(page, 'Show toolbar'); await page.waitForTimeout(200); s = await look(page);
    ok(!s.bar && s.stage[1] === 0 && s.stage[3] === h0[3] + 56 && (await conf(page)).bar === false, `Show toolbar off gives the website its room (${h0} → ${s.stage})`);
    // Their row takes its own room: what Crop shows is what stays.
    const part = async () => { const q = await look(page), k = q.site.scale; return [q.stage[0] - q.site.x, q.stage[1] - q.site.y, q.stage[2], q.stage[3]].map(n => Math.round(n / k)); }, p0 = await part(), z0 = await win(page);
    await choose(page, 'Zoom website…'); await page.waitForTimeout(200); s = await look(page);
    ok(s.bar && s.stage[1] === 56 && (await part()).join() === p0.join(), `and Zoom still has its slider, over none of the website (${s.stage})`);
    await inner(page).locator('#zdone').click(); await page.waitForTimeout(200);
    ok(JSON.stringify(await win(page)) === JSON.stringify(z0) && (await part()).join() === p0.join(), `Done gives the row's room back (${JSON.stringify([z0, await win(page)])})`);
    await choose(page, 'Crop website…'); await page.waitForTimeout(200); await pull(page, 'n', 0, 120); s = await look(page); const p1 = await part(); await inner(page).locator('#cdone').click(); await page.waitForTimeout(400); const p2 = await part();
    ok(s.stage[1] === 56 && p1[1] > 100 && p2.every((n, i) => Math.abs(n - p1[i]) <= 1) && !(await look(page)).bar, `with the toolbar off, the part Crop shows is the part that stays (${p1} → ${p2})`);
    await choose(page, 'Reset crop'); await page.waitForTimeout(400); ok([(await win(page)).w, (await win(page)).h].join() === [z0.w, z0.h].join(), 'and Reset crop gives its size back');
    await choose(page, 'Show toolbar');
    // No Internet: it says so, and the website comes back by itself.
    await ctx.setOffline(true); await inner(page).locator('#re').click(); await page.waitForTimeout(200);
    ok((await look(page)).wont === 'You’re offline.', `offline, it says so (${(await look(page)).wont})`);
    await ctx.setOffline(false); ok(await shows(page, '/m'), 'and the website comes back once online');
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: with Board Sync, bookmarks added on one device stay when another opens a website', async browser => {
    const errors = [], A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    for (const d of [A, B]) await sites(d.p.context());
    const mark = (id, name) => ({ id, url: `https://${id}.example/`, name }), names = async p => (((await saved(p)) || {}).bookmarks || []).map(b => b.name).join();
    await A.p.evaluate(() => window.__board21.openWidget('mini-browser')); await must(ZC.connected(A.p, K), 'Mini Browser opening');
    await saveData(A.p, K, { bookmarks: [mark('planets', 'Planet Pages')], url: '', view: null });   // (saveData waits 1 s: a window just saved doesn't sync yet)
    await linkFolder(A.p); await syncNow(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    await must(eventually(async () => await names(B.p) === 'Planet Pages'), 'the board reaching the smartboard'); await must(ZC.connected(B.p, K), 'its Mini Browser opening');
    // The laptop adds two. The smartboard, not synced since, only opens one.
    await saveData(A.p, K, { bookmarks: [mark('planets', 'Planet Pages'), mark('maps', 'Map Room'), mark('music', 'Music Lab')], url: '', view: null });   // (1 s, as above)
    await inner(B.p).locator('#ribbon').click(); await inner(B.p).locator('.tile').first().click(); await must(eventually(async () => (await saved(B.p)).url === URL1), 'the smartboard opening one');
    await B.p.evaluate(() => document.activeElement.blur()); await B.p.waitForTimeout(1000);   // (a window in use doesn't sync: Link.waits.busy)
    await exchange(A, B);
    const got = [await names(A.p), await names(B.p), (await saved(A.p)).url, (await copiesOf(A.p)).length];
    ok(got.join(' ') === ['Planet Pages,Map Room,Music Lab', 'Planet Pages,Map Room,Music Lab', URL1, 0].join(' '), `both devices have all three, and the website opened last, with no copy (${JSON.stringify(got)})`);
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await A.p.context().close(); await B.p.context().close();
  }],

  ['Mini Browser: in a small window the address box gives way first, to a round button with the website\'s icon', async browser => {
    const { ctx, page, errors } = await start(browser, { viewport: { width: 1600, height: 1000 } });
    // The buttons that show, left to right, and the address box: its width, and what the round button has on it.
    const row = () => inner(page).locator('#main').evaluate(m => {
      const seen = e => e.getBoundingClientRect().width > 0, a = m.querySelector('#shown'), r = a.getBoundingClientRect(), words = [...a.children].some(seen) || getComputedStyle(a, '::after').content !== 'none';
      const on = ['fav', 'globe'].filter(id => { const e = m.querySelector('#' + id), q = e && e.getBoundingClientRect(); return q && q.width >= 24 && q.width === q.height && Math.abs(q.x + q.width / 2 - r.x - r.width / 2) < 1 && Math.abs(q.y + q.height / 2 - r.y - r.height / 2) < 1; });
      return { ids: [...m.querySelectorAll('#main > *')].filter(seen).map(e => e.id).join(' '), box: Math.round(m.querySelector('#addr').getBoundingClientRect().width), round: r.width === r.height && r.width >= 44 && !words && on.join(' ') };
    });
    const ALL = 'back fwd re addr zoom crop ribbon', bad = [];
    for (const [w, h] of [[320, 260], [400, 300], [519, 360], [520, 360], [1040, 700]]) {
      await sizeTo(page, w, h); const r = await row();
      if (!r.ids.endsWith('addr zoom crop ribbon') || r.box < 150 || r.round !== false) bad.push(`${w}: ${JSON.stringify(r)}`);
    }
    ok(!bad.length, `with no website open, the box stays, beside Zoom, Crop, and Bookmarks (${bad.join(' | ')})`);
    await type(page, 'planets.example'); await must(shows(page, '/'), 'the website opening'); await must(eventually(() => inner(page).locator('#fav').isVisible()), 'its icon');
    for (const [w, h] of [[320, 260], [360, 280], [400, 300], [519, 360], [520, 360], [1040, 700]]) {
      await sizeTo(page, w, h); const r = await row();
      if (r.ids !== ALL || r.round !== (w < 520 && 'fav') || (w >= 520 && r.box < 190)) bad.push(`${w}: ${JSON.stringify(r)}`);
    }
    ok(!bad.length, `with one open, the box turns into a round button with its icon, and every other button stays (${bad.join(' | ')})`);
    await page.evaluate(() => window.__board21.setBoardScale(2)); await sizeTo(page, 1040, 700); const big = await row();
    ok(big.ids === ALL, `and in the usual window at Size 200% (${big.ids})`);
    await page.evaluate(() => window.__board21.setBoardScale(1)); await sizeTo(page, 320, 260);
    await inner(page).locator('#zoom').click(); const z = await inner(page).locator('#zrow').isVisible(); await inner(page).locator('#zdone').click();
    await inner(page).locator('#crop').click(); const c = await inner(page).locator('#crow').isVisible(); await inner(page).locator('#cdone').click();
    ok(z && c, `Zoom and Crop work in the smallest window (${[z, c]})`);
    // A tap on the round button opens the box across the toolbar.
    await inner(page).locator('#shown').click(); const typing = await row(), text = await inner(page).locator('#typed').inputValue();
    ok(typing.ids === 'addr' && typing.box > 290 && text === 'https://planets.example/', `a tap on it opens the whole box to type in (${JSON.stringify(typing)}, ${text})`);
    await inner(page).locator('#typed').press('Escape'); ok((await row()).ids === ALL, 'Escape puts the buttons back');
    await type(page, 'maps.example/m'); ok(await shows(page, '/m') && (await row()).ids === ALL, 'and an address typed there opens');
    ok(await eventually(async () => (await row()).round === 'globe'), 'a website with no icon gets a globe');
    // Website icons are drawn for light tabs, so on a dark board they get a light circle. The globe doesn't need one.
    const light = () => inner(page).locator('#shown').evaluate(e => +getComputedStyle(e).backgroundColor.match(/\d+/)[0] > 200);
    await setTheme(page, 'dark'); const globe = await light(); await type(page, 'planets.example'); await must(eventually(() => inner(page).locator('#fav').isVisible()), 'the icon coming back');
    ok(await light() && !globe, `on a dark board, an icon sits on a light circle (${[globe]})`); await setTheme(page, 'light');
    await lockBoard(page); ok(await eventually(() => inner(page).locator('#shown').isDisabled()), 'a locked board greys it'); await unlockBoard(page);
    await sizeTo(page, 900, 600, 100, 100); await inner(page).locator('#crop').click(); await pull(page, 'se', -800, -560); await inner(page).locator('#cdone').click(); await page.waitForTimeout(200);
    const least = [(await win(page)).w, (await row()).ids];
    ok(least[0] < 232 && least[1] === 'back zoom crop ribbon', `the least a crop leaves still has Zoom, Crop, and Bookmarks (${least})`);
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],

  ['Mini Browser: nothing cut off or overlapping, small, medium, and filling the board, in every language', async browser => {
    const marks = ['Planet Pages', 'Fraction Kitchen', 'National Geographic Kids', 'Україна в цифрах', 'Maps', 'A', 'Music Lab'].map((name, i) => ({ id: 'b' + i, url: `https://s${i}.example/`, name, emoji: '🪐' }));
    const { ctx, page, errors } = await start(browser, { viewport: { width: 1600, height: 1000 }, data: { bookmarks: marks, url: '', view: null } });
    // Text cut off, or parts of the toolbar, the sheet, or the start page outside the window or over each other.
    const wrong = () => inner(page).locator('html').evaluate(() => {
      const out = [], vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const cut = e => vis(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
      for (const e of document.querySelectorAll('.pill, #hint, #pc, #start p, .say h2, .say p, #sheet h2, #sheet label, .mhead h2')) if (cut(e)) out.push(`cut off: ${e.id || e.textContent.trim().slice(0, 24)}`);
      // (With a website open, a long address ends in …. With nothing open, the box's own words must fit.)
      const box = document.querySelector('#shown'); if (!box.querySelector('b') && cut(box)) out.push('cut off: Website address');
      const inside = (e, box) => { const r = e.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1; };
      for (const row of document.querySelectorAll('#bar .row, .end, .btns, .line')) {
        const kids = [...row.children].filter(vis), b = row.getBoundingClientRect();
        for (const k of kids) if (!inside(k, b)) out.push(`outside its row: ${k.id}`);
        for (let i = 1; i < kids.length; i++) { const p = kids[i - 1].getBoundingClientRect(), q = kids[i].getBoundingClientRect(); if (q.left < p.right - 1 && q.top < p.bottom - 1 && q.bottom > p.top + 1) out.push(`${kids[i - 1].id} over ${kids[i].id}`); }
      }
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('wider than the window');
      for (const p of document.querySelectorAll('.page')) if (vis(p) && p.scrollHeight > p.clientHeight + 1) out.push('the page scrolls');
      return out;
    });
    const bad = [];
    for (const lang of ['en', 'es', 'ru', 'uk']) {
      await setLanguage(page, K, lang); await must(ZC.connected(page, K), `${lang} starting`);
      for (const [w, h] of [[320, 260], [600, 420], [0, 0]]) {   // (0: it fills the board, at Size 200%)
        const say = async what => { for (const x of await wrong()) bad.push(`${lang} ${w ? w + '×' + h : 'full board'} ${what}: ${x}`); };
        if (w) await sizeTo(page, w, h); else { await page.evaluate(k => { window.__board21.setBoardScale(2); window.__board21.setMaximized(k, true); }, K); await page.waitForTimeout(350); }
        await say('start');
        await inner(page).locator('#ribbon').click(); await inner(page).locator('#medit').click(); await say('Edit');
        await inner(page).locator('.tile').first().click(); await say('sheet'); await inner(page).locator('#sno').click();
        await inner(page).locator('#medit').click(); await inner(page).locator('#ribbon').click();
        await type(page, 'pbskids.org'); await say('refused');
        await type(page, 'planets.example'); await shows(page, '/'); await say('site');
        await choose(page, 'Zoom website…'); await say('Zoom'); await inner(page).locator('#zdone').click();
        await choose(page, 'Crop website…'); await say('Crop'); await inner(page).locator('#cdone').click();
        await page.evaluate(([k, d]) => { const b = window.__board21; b.state.data.set(k, d); b.state.wins.get(k).post('data', { data: d, reason: 'remote' }); }, [K, { bookmarks: marks, url: '', view: null }]); await page.waitForTimeout(150);
      }
      // The least a crop leaves.
      await page.evaluate(() => window.__board21.setBoardScale(1));
      await type(page, 'planets.example'); await shows(page, '/'); await sizeTo(page, 900, 600, 100, 100);
      await choose(page, 'Crop website…'); await pull(page, 'se', -800, -560); for (const x of await wrong()) bad.push(`${lang} smallest crop, Crop: ${x}`);
      await inner(page).locator('#cdone').click(); await page.waitForTimeout(150); for (const x of await wrong()) bad.push(`${lang} smallest crop: ${x}`);
      await choose(page, 'Zoom website…'); for (const x of await wrong()) bad.push(`${lang} smallest crop, Zoom: ${x}`); await inner(page).locator('#zdone').click();
      await choose(page, 'Reset crop'); await page.waitForTimeout(300);
      await page.evaluate(([k, d]) => { const b = window.__board21; b.state.data.set(k, d); b.state.wins.get(k).post('data', { data: d, reason: 'remote' }); }, [K, { bookmarks: marks, url: '', view: null }]); await page.waitForTimeout(150);
    }
    ok(!bad.length, `every view fits (${bad.length}: ${bad.slice(0, 12).join(' | ')})`);
    ok(!errors.length, `no page errors (${errors.join(' | ')})`);
    await ctx.close();
  }],
  ];
};
