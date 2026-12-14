// The 21Board Helper itself (the labs-chrome experiment), loaded for real in full Chromium: the bridge to 21Board,
// Chrome Sync locked to its worker, IT's switches, arriving late and updating, two profiles through a relay, school
// sites, and new-tab links. Checks H, F, and L of r-chrome/design.md, with design-check.md's corrections.
// Every site is a stand-in on 127.0.0.1 (helperProfile's flags). Skipped, with a note, where full Chromium isn't here.
'use strict';
module.exports = T => {
  const { fs, path, http, ROOT, ok, helperBuild, helperProfile, helperMissing, relaySync, TYPES, openSettings, boardUp, addWin } = T;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const FIX = path.join(ROOT, 'tests', 'fixtures', 'helper');
  const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads';
  const MINI = 'allow-scripts allow-same-origin allow-forms allow-modals allow-downloads';
  const page = (title, body) => `<!doctype html><meta charset="utf-8"><title>${title}</title><body>${body}</body>`;

  // One server for every stand-in site; the Host header picks the site. board.test serves 21Board at /app/ (the base
  // path) with the fixtures at /app/__helper/, and a sibling app at /sib/.
  let server = null, PORT = 0, stuck = 0, held = [];
  const waiting = [], flips = {}, pings = new Set();   // (answers a check lets go, each /flip address's loads, and /ping's)
  const start = () => server ? Promise.resolve() : new Promise(res => {
    server = http.createServer((req, rs) => {
      const host = (req.headers.host || '').replace(/:\d+$/, ''), u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
      const send = (body, headers = {}, type = 'text/html; charset=utf-8') => { rs.writeHead(200, Object.assign({ 'content-type': type, 'cache-control': 'no-store' }, headers)); rs.end(body); };
      const fixture = (f, headers) => { const file = path.join(FIX, f); if (!file.startsWith(FIX) || !fs.existsSync(file)) { rs.writeHead(404); rs.end(); return; } send(fs.readFileSync(file), headers); };
      if (host === 'board.test' || host === 'board.test.evil.test') {
        if (p.startsWith('/app/__helper/')) return fixture(p.slice('/app/__helper/'.length));
        if (p === '/sib/' || p === '/sib/board.html') return fixture('board.html');
        if (p === '/sib/held') { held.push(() => fixture('board.html')); return; }   // (answered when a check lets it go)
        if (p === '/app/held') { waiting.push(() => fixture('board.html')); return; }
        if (p === '/app/nocontent' || p === '/sib/nocontent') { rs.writeHead(204); rs.end(); return; }   // (the tab stays where it was)
        if (p === '/app/tosib') { rs.writeHead(302, { location: '/sib/' + u.search }); rs.end(); return; }   // (a board address that goes on to the sibling app)
        if (host === 'board.test' && p.startsWith('/app/')) {
          let f = p.slice('/app'.length);
          if (f.endsWith('/')) f += 'index.html';
          const file = path.join(ROOT, f);
          if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { rs.writeHead(404); rs.end('Not found'); return; }
          return send(fs.readFileSync(file), {}, TYPES[path.extname(file)] || 'application/octet-stream');
        }
      }
      if (['site.test', 'www.site.test', 'site2.test', 'sketchapp.ccsd21.org', 'accounts.google.com'].includes(host)) {
        if (p === '/deny') return send(page('SHOWN', 'deny'), { 'x-frame-options': 'DENY' });
        if (p === '/same') return send(page('SHOWN', 'same'), { 'x-frame-options': 'SAMEORIGIN' });
        if (p === '/fa') return send(page('SHOWN', 'fa'), { 'content-security-policy': "frame-ancestors 'none'" });
        // No frame-ancestors: script-src 'none' keeps the inline script from running while the CSP is there.
        if (p === '/plaincsp') return send(page('KEPT', '<script>document.title = "RAN"</script>'), { 'content-security-policy': "script-src 'none'" });
        // A CSP that already names the board: left whole.
        if (p === '/okcsp') return send(page('KEPT', '<script>document.title = "RAN"</script>'), { 'content-security-policy': `frame-ancestors http://board.test:${PORT}; script-src 'none'` });
        // A CSP that names the board and still refuses every frame: kept whole, so it stays refused. Counts its loads.
        if (p === '/stuck') { stuck++; return send(page('SHOWN', 'stuck'), { 'content-security-policy': `frame-ancestors 'none'; img-src http://board.test:${PORT}` }); }
        if (p === '/towww') { rs.writeHead(302, { location: `http://www.site.test:${PORT}/stuck` }); rs.end(); return; }
        // Each address's first load is a page. After that it's refused whatever the Helper does, as /stuck is.
        if (p === '/flip') { const n = flips[u.search] = (flips[u.search] || 0) + 1; return n === 1 ? send(page('FLIP', 'flip')) : send(page('SHOWN', 'flip'), { 'content-security-policy': `frame-ancestors 'none'; img-src http://board.test:${PORT}` }); }
        if (p === '/toflip') { rs.writeHead(302, { location: '/flip' + u.search }); rs.end(); return; }
        // Refused without the help. Shown, its picture loads, so the server hears it even while its page can't be reached.
        if (p === '/pinged') return send(page('SHOWN', `<img src="/ping${u.search}">`), { 'x-frame-options': 'DENY' });
        if (p === '/ping') { pings.add(u.search); rs.writeHead(204); rs.end(); return; }
        if (p === '/slow') { waiting.push(() => send(page('TARGET-slow', 'slow'))); return; }
        if (p === '/links') return fixture('links.html');
        if (p === '/base') return fixture('base.html');
        if (p === '/nest') return send(page('NEST', '<iframe name="_new" src="/links" style="width:700px;height:400px"></iframe>'));
        if (p === '/target') return send(page('TARGET-' + (u.searchParams.get('k') || ''), 'target'));
        if (p === '/plain') return send(page('PLAIN', '<a id="blank" href="/target?k=blank" target="_blank">blank</a>'));
      }
      if (host === 'other.test' && p === '/top') {
        const nm = u.searchParams.get('name');
        return send(page('OTHER', `<iframe id="w" ${nm ? `name="${nm}" sandbox="${MINI}"` : `sandbox="${SANDBOX}"`} src="${u.searchParams.get('inner')}" style="width:900px;height:600px"></iframe>`));
      }
      rs.writeHead(404, { 'content-type': 'text/plain' }); rs.end('Not found');
    });
    server.listen(0, '127.0.0.1', () => { PORT = server.address().port; server.unref(); res(); });
  });
  const B = () => `http://board.test:${PORT}`, S = () => `http://site.test:${PORT}`;
  const top = (q = '') => `${B()}/app/__helper/board.html${q}`;
  const widget = inner => '/app/__helper/widget.html?inner=' + encodeURIComponent(inner);
  const build = (o = {}) => helperBuild(B(), '/app/', o);
  const policy = (P, pol) => P.sw().then(w => w.evaluate(p => chrome.storage.local.set({ 'test:policy': p }), pol));
  // The site frame: whether it shows (its title), or was refused (Chrome's error page). host: the site's. tries: 100 ms
  // each.
  async function shown(p, host = 'site.test', title = 'SHOWN', tries = 30) {
    for (let i = 0; i < tries; i++) {
      for (const f of p.frames()) {
        if (f.url().startsWith('chrome-error:')) return false;
        if (f.url().startsWith(`http://${host}:`)) { let t = ''; try { t = await f.evaluate(() => document.title); } catch (e) { /* loading */ } if (t === title) return true; }
      }
      await sleep(100);
    }
    return false;
  }
  // A frame whose address starts with prefix shows this title, within tries x 100 ms. Refusals on the way are passed over.
  async function showing(p, prefix, title, tries = 30) {
    for (let i = 0; i < tries; i++) {
      for (const f of p.frames()) if (f.url().startsWith(prefix)) { let t = ''; try { t = await f.evaluate(() => document.title); } catch (e) { /* loading */ } if (t === title) return true; }
      await sleep(100);
    }
    return false;
  }
  const frameTitle = async (p, host = 'site.test') => { await sleep(500); for (const f of p.frames()) if (f.url().startsWith(`http://${host}:`) && new URL(f.url()).pathname !== '/target') { try { return await f.evaluate(() => document.title); } catch (e) { return ''; } } return null; };

  return [
    ['21Board Helper, real: the bridge, About, Chrome Sync locked to the worker, and IT\'s switches (H1, H2, H5, H6, H9, H10, H13)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const ext = build(), P = await helperProfile(ext);
      try {
        const sw = await P.sw();
        const id = await sw.evaluate(() => chrome.runtime.id);
        ok(/^[a-p]{32}$/.test(id), 'H1: the Helper loads (' + id + ')');
        // H2: hello answers through the bridge, with no extension ID anywhere in the page.
        const p = await P.ctx.newPage();
        await p.goto(top('?w=' + encodeURIComponent(widget(`${S()}/plain`))));
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready'), null, { timeout: 5000 }).catch(() => {});
        ok(await p.evaluate(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '0.2.0')), 'H2: the page hears ready, with the Helper\'s version: ' + JSON.stringify(await p.evaluate(() => window.__msgs.map(m => m.data))));
        const h = await p.evaluate(() => window.ask('hello'));
        ok(h.ext === '0.2.0' && h.v === 1 && h.parts && h.parts.chrome === 'on' && h.parts.links === true && h.parts.frames === 0, 'H2: hello gives ext, v, and parts: ' + JSON.stringify(h));
        ok(h.pid === '' && h.loc === '' && h.asset === '', 'whoami: no device details in an unpacked Helper');
        const l0 = await p.evaluate(() => window.ask('list'));
        ok(l0.heads && Object.keys(l0.heads).length === 0 && l0.b === null, 'list answers: an empty store');
        // A put and a get round trip through the real worker.
        const put = await p.evaluate(async () => {
          const gz = new Uint8Array(await new Response(new Blob(['{"hello":"board"}']).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
          let s = ''; for (const b of gz) s += String.fromCharCode(b);
          return window.ask('put', { dev: 'aaaaaaaaaaaa', n: '21Board (laptop) [aaaa].21board', s: 17, gz: btoa(s), seq: 1, at: 1, b: 'board1abc' });
        });
        ok(put.ok === true, 'put answers ok: ' + JSON.stringify(put));
        const got = await p.evaluate(() => window.ask('get', { dev: 'aaaaaaaaaaaa' }));
        ok(got.text === '{"hello":"board"}', 'get gives the text back');
        // H5: the bridge refuses a widget's message, a sealed widget's, bad shapes, and big text.
        const wf = p.frames().find(f => f.url().includes('/__helper/widget.html'));
        const before = await p.evaluate(() => window.__msgs.filter(m => m.data.re !== undefined).length);
        await wf.evaluate(() => window.tryBridge());
        await sleep(600);
        ok(await p.evaluate(n => window.__msgs.filter(m => m.data.re !== undefined).length === n, before), 'H5: a widget frame\'s message gets no answer');
        const ps = await P.ctx.newPage();
        await ps.goto(top('?sb=sealed&w=' + encodeURIComponent(widget(`${S()}/plain`))));
        await sleep(500);
        const sf = ps.frames().find(f => f.url().includes('/__helper/widget.html'));
        await sf.evaluate(() => window.tryBridge());
        await sleep(600);
        ok(await ps.evaluate(() => !window.__msgs.some(m => m.data.re === 99)), 'H5: a sealed widget\'s message gets no answer');
        await ps.close();
        const bad = await p.evaluate(async () => [
          await window.ask('put', { dev: 'theme', n: 'x', s: 1, gz: 'AAAA', seq: 1, at: 1, b: 'board1abc' }),
          await window.ask('get', { dev: '../../x' }),
          await window.ask('drop', { devs: ['b21.b'] }),
          await window.ask('put', { dev: 'aaaaaaaaaaaa', n: 'x', s: 1, gz: 'A'.repeat(420 * 1024), seq: 1, at: 1, b: 'board1abc' }),
          await window.ask('nosuch', {}, 1500)
        ]);
        ok(bad[0].bad && bad[1].bad && bad[2].bad && bad[3].bad, 'H5: wrong shapes, keys outside b21., and text over 400 KB are refused: ' + JSON.stringify(bad.slice(0, 4)));
        ok(bad[4].timeout, 'H5: an unknown op gets no answer');
        // H5: a page outside the base path, on the same host, has no bridge at all.
        const sib = await P.ctx.newPage();
        await sib.goto(`${B()}/sib/`);
        ok((await sib.evaluate(() => window.ask('hello', {}, 2000))).timeout === true, 'H5: a sibling page on the board\'s host, outside the base path, gets no answer');
        await sib.close();
        // H6: a board op sent from the Helper's own script in a widget frame gets no answer (the worker's sender check).
        await wf.evaluate(() => window.dispatchEvent(new CustomEvent('b21-test-op', { detail: 'list' })));
        await wf.waitForFunction(() => document.documentElement.getAttribute('data-b21-test-op') !== 'sent', null, { timeout: 5000 }).catch(() => {});
        ok(await wf.evaluate(() => document.documentElement.getAttribute('data-b21-test-op')) === 'none', 'H6: a board op from a widget frame gets no answer');
        // H13: no content script can read Chrome Sync; the worker still can.
        const level = await sw.evaluate(async () => { try { await chrome.storage.sync.get(null); return 'reads'; } catch (e) { return e.message; } });
        ok(level === 'reads', 'H13: the worker reads Chrome Sync');
        const cs = await p.evaluate(() => window.ask('list'));
        ok(cs.heads && cs.heads.aaaaaaaaaaaa, 'H13: list through the worker still answers');
        const csRead = await sw.evaluate(async () => {
          // (a content script's view: chrome.scripting runs a function in the board tab's isolated world)
          const [t] = await chrome.tabs.query({ url: self.B21.origin + self.B21.base + '__helper/board.html*' });
          const r = await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, func: async () => { try { await chrome.storage.sync.get(null); return 'read'; } catch (e) { return e.message; } } });
          return r.map(x => x.result);
        });
        ok(csRead.length >= 2 && csRead.every(x => /not allowed/i.test(x)), 'H13: content scripts in the board and in a website frame can\'t read Chrome Sync: ' + JSON.stringify(csRead));
        // H9: boardInChrome false pauses every op but hello, and deletes nothing.
        await policy(P, { boardInChrome: false });
        await sleep(400);
        const paused = await p.evaluate(async () => ({ hello: await window.ask('hello'), list: await window.ask('list'), get: await window.ask('get', { dev: 'aaaaaaaaaaaa' }), off: await window.ask('off', {}) }));
        ok(paused.hello.parts.chrome === 'paused' && paused.list.paused && paused.get.paused && paused.off.paused, 'H9: paused: every op but hello answers { paused }');
        ok(Object.keys(await sw.evaluate(() => chrome.storage.sync.get(null))).filter(k => k.startsWith('b21.')).length === 2, 'H9: nothing deleted');
        await policy(P, {});
        await sleep(400);
        ok((await p.evaluate(() => window.ask('get', { dev: 'aaaaaaaaaaaa' }))).text === '{"hello":"board"}', 'H9: back on, as before');
        ok(await p.evaluate(() => window.__msgs.filter(m => m.data.ev === 'ready').length >= 3), 'a policy change says ready again: ' + JSON.stringify(await p.evaluate(() => window.__msgs.filter(m => m.data.ev).map(m => m.data))));
        // H10: clearBoardInChrome deletes every b21. item, once.
        await sw.evaluate(() => chrome.storage.sync.set({ 'not.ours': 1 }));
        await policy(P, { clearBoardInChrome: true });
        await sleep(600);
        const left = Object.keys(await sw.evaluate(() => chrome.storage.sync.get(null)));
        ok(left.length === 1 && left[0] === 'not.ours', 'H10: every b21. item gone, and nothing else: ' + JSON.stringify(left));
        // Status: each part, and never board content.
        const st = await P.ctx.newPage();
        await st.goto(`chrome-extension://${id}/status.html`);
        await sleep(700);
        const text = await st.evaluate(() => document.body.innerText);
        ok(/Board in Chrome\s+On/.test(text) && /New-tab links\s+On/.test(text) && /Sites that open inside 21Board\s+Off/.test(text), 'H1, F12: status shows each part');
        ok(!/hello/.test(text) && /Device details: not available/.test(text), 'H1: status shows no board content');
        await st.close();
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + P.outside.slice(0, 3).join(' '));
      } finally { await P.close(); }
    }],

    ['21Board Helper, real: About on the real board, arriving late, an update, and an uninstall (H2, H3, H4, H11)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      // H2 on the real board: About names the Helper and its version once ready is heard. Without it, About is as today.
      const ext = build();
      for (const withHelper of [true, false]) {
        const P = await helperProfile(withHelper ? ext : null);
        try {
          const p = await P.ctx.newPage();
          await p.goto(`${B()}/app/`);
          await boardUp(p, { fonts: false });
          await sleep(withHelper ? 1500 : 800);
          await openSettings(p, ['about']);
          const about = await p.evaluate(() => (document.querySelector('#settings .about') || {}).innerText || '');
          if (withHelper) ok(/21Board Helper 0\.2\.0/.test(about), 'H2: About shows "21Board Helper 0.2.0" on the real board: ' + JSON.stringify(about));
          else ok(!/Helper/.test(about), 'H2: without the Helper, About is as today');
        } finally { await P.close(); }
      }
      // H3: the Helper arrives after the board is up.
      const late = build({ version: '0.1.0' });
      const P = await helperProfile(null, { late: true });
      try {
        const p = await P.ctx.newPage();
        await p.goto(top());
        await sleep(300);
        const cdp = await P.cdp();
        const r1 = await cdp.send('Extensions.loadUnpacked', { path: late });
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready'), null, { timeout: 8000 }).catch(() => {});
        ok(await p.evaluate(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '0.1.0')), 'H3: arriving late, the Helper says ready to a board already open');
        ok((await p.evaluate(() => window.ask('hello'))).ext === '0.1.0', 'H3: hello follows');
        // H4: an update. The orphan goes quiet; the new script says ready; one answer to one hello.
        fs.writeFileSync(path.join(late, 'manifest.json'), fs.readFileSync(path.join(late, 'manifest.json'), 'utf8').replace('"0.1.0"', '"0.2.0"'));
        await cdp.send('Extensions.loadUnpacked', { path: late });
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '0.2.0'), null, { timeout: 8000 }).catch(() => {});
        ok(await p.evaluate(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '0.2.0')), 'H4: after an update, the new script says ready');
        const answers = await p.evaluate(async () => { const n = window.__msgs.length; const r = await window.ask('hello'); await new Promise(x => setTimeout(x, 500)); return { ext: r.ext, n: window.__msgs.slice(n).filter(m => m.data.re !== undefined).length }; });
        ok(answers.ext === '0.2.0' && answers.n === 1, 'H4: exactly one answer to one hello: ' + JSON.stringify(answers));
        // H11: an uninstall clears this profile's items. (Whether Chrome Sync then removes them elsewhere is Tyler's question.)
        await p.evaluate(async () => {
          const gz = new Uint8Array(await new Response(new Blob(['x']).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
          let s = ''; for (const b of gz) s += String.fromCharCode(b);
          return window.ask('put', { dev: 'aaaaaaaaaaaa', n: 'f', s: 1, gz: btoa(s), seq: 1, at: 1, b: 'board1abc' });
        });
        await cdp.send('Extensions.uninstall', { id: r1.id });
        await sleep(800);
        await cdp.send('Extensions.loadUnpacked', { path: late });
        const sw = await P.sw();
        await sleep(500);
        const after = Object.keys(await sw.evaluate(() => chrome.storage.sync.get(null))).filter(k => k.startsWith('b21.'));
        ok(after.length === 0, 'H11: an uninstall clears the profile\'s items: ' + JSON.stringify(after));
      } finally { await P.close(); }
    }],

    ['21Board Helper, real: two profiles through the relay (H8, H10, H12)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const ext = build(), A = await helperProfile(ext), Bp = await helperProfile(ext);
      let relay = null;
      try {
        const [wa, wb] = [await A.sw(), await Bp.sw()];
        ok(await wa.evaluate(() => chrome.runtime.id) === await wb.evaluate(() => chrome.runtime.id), 'H1: one ID in two profiles');
        relay = relaySync(A, Bp);
        const pa = await A.ctx.newPage(), pb = await Bp.ctx.newPage();
        await pa.goto(top()); await pb.goto(top());
        await sleep(400);
        await pb.evaluate(() => window.ask('hello'));
        // H8: an item written in A arrives in B, and B's page hears changed.
        await pa.evaluate(() => window.ask('board', { board: 'board1abc', name: null, by: 'aaaaaaaaaaaa' }));
        await pb.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'changed' && m.data.keys.includes('b21.b')), null, { timeout: 5000 }).catch(() => {});
        ok(await pb.evaluate(() => window.__msgs.some(m => m.data.ev === 'changed' && m.data.keys.includes('b21.b'))), 'H8: B\'s page hears changed');
        ok(((await pb.evaluate(() => window.ask('list'))).b || {}).id === 'board1abc', 'H8: the item arrives in B');
        // H12: the ping. status.html open in A writes b21.ping.<rid>; B's status lists it.
        const id = await wa.evaluate(() => chrome.runtime.id);
        const sa = await A.ctx.newPage();
        await sa.goto(`chrome-extension://${id}/status.html`);
        const sb = await Bp.ctx.newPage();
        await sb.goto(`chrome-extension://${id}/status.html`);
        let pings = 0;
        for (let i = 0; i < 40 && pings < 2; i++) { await sleep(250); pings = await sb.evaluate(() => document.querySelectorAll('#pings tr').length - 1); }
        ok(pings >= 2, 'H12: B\'s status lists A\'s ping and its own');
        await sa.close(); await sb.close();
        // H10 through the relay: a clear in A removes every b21. item in B too.
        await policy(A, { clearBoardInChrome: true });
        let left = 1;
        for (let i = 0; i < 30 && left; i++) { await sleep(200); left = Object.keys(await wb.evaluate(() => chrome.storage.sync.get(null))).filter(k => k.startsWith('b21.') && !k.startsWith('b21.ping.')).length; }
        ok(left === 0, 'H10: through the relay, the items are gone in B too');
      } finally { if (relay) relay.stop(); await A.close(); await Bp.close(); }
    }],

    ['21Board Helper, real: school sites in 21Board\'s own tabs only (F1 to F10, F12 to F15)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const ext = build();
      // F1 without the Helper: refused.
      const N = await helperProfile(null);
      try {
        const p = await N.ctx.newPage();
        await p.goto(top('?w=' + encodeURIComponent(widget(`${S()}/deny`))));
        ok(!await shown(p), 'F1: without the Helper, a site with X-Frame-Options DENY refuses');
      } finally { await N.close(); }
      const P = await helperProfile(ext);
      try {
        const sw = await P.sw();
        // F5: an empty list, every site refuses.
        let p = await P.ctx.newPage();
        await p.goto(top('?w=' + encodeURIComponent(widget(`${S()}/deny`))));
        ok(!await shown(p), 'F5: an empty list: the site refuses');
        await policy(P, { frameSites: ['https://Site.test/', 'sketchapp.ccsd21.org', 'accounts.google.com'] });
        await sleep(500);
        const go = async (inner, q = '') => { await p.goto(top(q + (q ? '&' : '?') + 'w=' + encodeURIComponent(widget(inner)))); };
        await go(`${S()}/deny`);
        ok(await shown(p), 'F1: a listed site sending X-Frame-Options DENY shows');
        await go(`${S()}/same`);
        ok(await shown(p), 'F1: and SAMEORIGIN');
        await go(`${S()}/fa`);
        ok(await shown(p), 'F2: a listed site sending frame-ancestors \'none\' shows');
        await go(`${S()}/plaincsp`);
        ok(await frameTitle(p) === 'KEPT', 'F3: a CSP with no frame-ancestors is kept (its script still blocked)');
        await go(`${S()}/okcsp`);
        ok(await frameTitle(p) === 'KEPT', 'F4: a CSP that names the board is kept whole');
        await go(`${S()}/deny`, '?sb=sealed');
        ok(await shown(p), 'F9: the help reaches a sealed test widget\'s frame too');
        await go(`http://site2.test:${PORT}/deny`);
        ok(!await shown(p, 'site2.test'), 'F5: an unlisted site refuses');
        await go(`http://sketchapp.ccsd21.org:${PORT}/deny`);
        ok(!await shown(p, 'sketchapp.ccsd21.org'), 'F6: ccsd21.org on IT\'s list still refuses');
        await go(`http://accounts.google.com:${PORT}/deny`);
        ok(!await shown(p, 'accounts.google.com'), 'F6: accounts.google.com on IT\'s list still refuses');
        // F7: another top page, and a lookalike, refuse.
        await p.goto(`http://other.test:${PORT}/top?inner=${encodeURIComponent(`${S()}/deny`)}`);
        ok(!await shown(p), 'F7: under another top page: refuses');
        await p.goto(`http://board.test.evil.test:${PORT}/app/__helper/board.html?w=${encodeURIComponent(`${S()}/deny`)}`);
        ok(!await shown(p), 'F7: under a lookalike host: refuses');
        // F13: a sibling page on the board's host, outside the base path: refuses (the tab scope).
        await p.goto(`${B()}/sib/?w=${encodeURIComponent(`${S()}/deny`)}`);
        ok(!await shown(p), 'F13: a sibling page on the board\'s host refuses');
        // F14: a board tab that goes to the sibling page loses the help.
        await go(`${S()}/deny`);
        ok(await shown(p), 'F14: in the board tab: shows');
        await p.goto(`${B()}/sib/?w=${encodeURIComponent(`${S()}/deny`)}`);
        ok(!await shown(p), 'F14: the same tab on the sibling page: refuses');
        // F8: the site in a tab of its own keeps its headers.
        const own = await P.ctx.newPage();
        const resp = await own.goto(`${S()}/deny`);
        ok(resp.headers()['x-frame-options'] === 'DENY', 'F8: the site in its own tab keeps X-Frame-Options');
        await own.close();
        // F15: a fresh tab with the site frame in the HTML, the worker stopped first.
        const cdpS = await P.ctx.newCDPSession(p);
        const stopWorker = async () => { const { targetInfos } = await cdpS.send('Target.getTargets'); const t = targetInfos.find(x => x.type === 'service_worker' && x.url.startsWith('chrome-extension://')); if (t) await cdpS.send('Target.closeTarget', { targetId: t.targetId }).catch(() => {}); await sleep(400); };
        let fresh = 0;
        for (let i = 0; i < 3; i++) {
          await stopWorker();
          const q = await P.ctx.newPage();
          await q.goto(`${B()}/app/__helper/inline.html?inner=${encodeURIComponent(`${S()}/deny`)}`);
          if (await shown(q)) fresh++;
          await q.close();
        }
        ok(fresh === 3, `F15: fresh tabs with the frame in the HTML, the worker stopped first: ${fresh} of 3 show`);
        // F15: a refused frame loads once more, after the tab's rules. A site the rules can't help stays refused.
        await go(`${S()}/stuck`);
        for (let i = 0; i < 30 && stuck < 2; i++) await sleep(100);
        ok(!await shown(p) && stuck === 2, `F15: a listed site refused with the rules in loads once more, then stays refused: ${stuck} loads`);
        // F15: one that went on to www first is found too.
        await go(`${S()}/towww`);
        for (let i = 0; i < 30 && stuck < 4; i++) await sleep(100);
        ok(!await shown(p, 'www.site.test') && stuck === 4, `F15: and after a redirect to www: ${stuck - 2} loads`);
        // F15: a frame beside a refused one keeps the page the teacher went to.
        const add = (src, ms = 0) => p.frames().find(f => f.url().includes('/__helper/widget.html'))
          .evaluate(([src, ms]) => { setTimeout(() => { const f = document.createElement('iframe'); f.src = src; document.body.appendChild(f); }, ms); }, [src, ms]);
        const siteFrame = path => p.frames().find(f => f.url().startsWith(S() + path));
        await go(`${S()}/plain`);
        await shown(p, 'site.test', 'PLAIN');
        await siteFrame('/plain').evaluate(() => { location.href = '/target?k=on'; });
        await shown(p, 'site.test', 'TARGET-on');
        let n = stuck;
        await add(`${S()}/towww`);
        for (let i = 0; i < 30 && stuck < n + 1; i++) await sleep(100);
        await sleep(1000);   // (the worker's turn to load the refused one again)
        ok(!!siteFrame('/target?k=on'), 'F15: a frame beside a refused one keeps the page the teacher went to');
        // F15: a page the teacher goes to inside a site, refused with the help in, loads once more. The window stays on it.
        await go(`${S()}/plain`);
        await shown(p, 'site.test', 'PLAIN');
        n = stuck;
        await siteFrame('/plain').evaluate(() => { location.href = '/stuck'; });
        for (let i = 0; i < 30 && stuck < n + 2; i++) await sleep(100);
        ok(stuck === n + 2 && !await shown(p, 'site.test', 'PLAIN', 5), `F15: a page the teacher goes to loads once more, and the window never goes back to its start: ${stuck - n} loads`);
        // F14 and F15: a board tab on its way to the sibling page stays without the help there, even when a worker that
        // woke since hears a refusal in the board it leaves. The sibling page's answer is held, so the board stays meanwhile.
        await go(`${S()}/plain`);
        await add(`${S()}/deny`, 3000);   // (3 s: after the worker stops)
        await p.evaluate(u => { setTimeout(() => { location.href = u; }, 50); }, `${B()}/sib/held?w=${encodeURIComponent(widget(`${S()}/deny`))}`);
        for (let i = 0; i < 50 && !held.length; i++) await sleep(100);
        await stopWorker();
        for (let i = 0; i < 60 && !p.frames().some(f => f.url().startsWith(`${S()}/deny`) || f.url().startsWith('chrome-error:')); i++) await sleep(100);
        await sleep(1500);   // (the woken worker's turn, as a fresh tab's takes)
        while (held.length) held.shift()();
        await p.waitForURL(/\/sib\/held/, { timeout: 5000 }).catch(() => {});
        ok(!await shown(p), 'F14: a board tab that left while the worker slept refuses on the sibling page');
        // F9: the real board: a listed site in a frame added inside a built-in widget's page. (The board's own page
        // allows frames from its site only, so the site goes inside a widget, as the Mini Browser's will.)
        await p.goto(`${B()}/app/`);
        await p.waitForFunction(() => window.__board21 && document.querySelector('.picker-btn'), null, { timeout: 15000 });
        const ik = await addWin(p, 'clock', { fonts: false });
        const wf = ik && await (await p.$(`.win[data-ikey="${ik}"] iframe`)).contentFrame();
        if (wf) await wf.evaluate(src => { const f = document.createElement('iframe'); f.src = src; document.body.appendChild(f); }, `${S()}/deny`);
        ok(!!wf && await shown(p), 'F9: on the real board, a listed site in a frame inside a built-in widget shows');
        // F10: a policy change at run time.
        await policy(P, { frameSites: [] });
        await sleep(500);
        await go(`${S()}/deny`);
        ok(!await shown(p), 'F10: removed from the list: refuses on its next load');
        await policy(P, { frameSites: ['site.test'] });
        await sleep(500);
        await go(`${S()}/deny`);
        ok(await shown(p), 'F10: added: shows on its next load');
        const rules = await sw.evaluate(() => chrome.declarativeNetRequest.getSessionRules());
        ok(rules.length === 2 && rules.every(r => r.condition.tabIds && r.condition.tabIds.length >= 1), 'D2: session rules, scoped by tabIds');
        ok((await sw.evaluate(() => chrome.declarativeNetRequest.getDynamicRules())).length === 0, 'D2: no dynamic rules');
        // F12: status shows the count and that the rules are on.
        const id = await sw.evaluate(() => chrome.runtime.id), st = await P.ctx.newPage();
        await st.goto(`chrome-extension://${id}/status.html`);
        await sleep(600);
        ok(/1 site\. On in 21Board’s tabs\./.test(await st.evaluate(() => document.body.innerText)), 'F12: status shows the site count and the rules on');
        await st.close();
        // F15: a board tab opened as Chrome starts. The tab can load before the worker hears of it, and before IT's list
        // is read, which here takes MANAGED_MS (1.5 s), since no policy comes. So up to 6 s.
        await P.restart();
        p = P.ctx.pages()[0] || await P.ctx.newPage();
        await p.goto(`${B()}/app/__helper/inline.html?inner=${encodeURIComponent(`${S()}/deny`)}`);
        ok(await shown(p, 'site.test', 'SHOWN', 60), 'F15: a board tab opened as Chrome starts shows the site');
        // F15: and one Chrome restores as it starts, which can load before the worker hears anything.
        await P.restart(['--restore-last-session']);
        p = null;
        for (let i = 0; i < 50 && !p; i++) { p = P.ctx.pages().find(x => x.url().includes('/inline.html')); if (!p) await sleep(100); }
        ok(!!p && await shown(p, 'site.test', 'SHOWN', 60), 'F15: a board tab Chrome restores as it starts shows the site');
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + JSON.stringify(P.outside.slice(0, 5)));
      } finally { await P.close(); }
      // F15: IT moves from the narrow Helper to the whole one with a board open. A listed site the narrow one refused loads
      // once more, after the whole one reads IT's list (MANAGED_MS, 1.5 s, here). So up to 6 s. A sibling page it never
      // heard of stays without the help.
      const L = await helperProfile(null, { late: true });
      try {
        const dir = build({ version: '0.1.0', parts: 'chrome' }), cdp = await L.cdp();
        await cdp.send('Extensions.loadUnpacked', { path: dir });
        await policy(L, { frameSites: ['site.test'] });
        const p = await L.ctx.newPage(), sib = await L.ctx.newPage();
        await p.goto(top('?w=' + encodeURIComponent(widget(`${S()}/deny`))));
        await sib.goto(`${B()}/sib/?w=${encodeURIComponent(`${S()}/deny`)}`);
        ok(!await shown(p), 'F15: with the narrow Helper, a listed site refuses');
        fs.cpSync(build(), dir, { recursive: true });
        await cdp.send('Extensions.loadUnpacked', { path: dir });
        ok(await shown(p, 'site.test', 'SHOWN', 60), 'F15: updated to the whole Helper with the board open, the site shows');
        await sib.evaluate(src => { document.getElementById('w').src = src; }, `${S()}/deny?again`);
        ok(!await shown(sib), 'F13: a sibling page the whole Helper never heard of still refuses');
      } finally { await L.close(); }
    }],

    ['21Board Helper, real: a refused school site loads once more only in a board, only in its own frame, and when IT\'s list comes late (F13 and F15)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const enc = encodeURIComponent, S2 = `http://site2.test:${PORT}`;
      const P = await helperProfile(build());
      const open = async url => { const q = await P.ctx.newPage(); await q.goto(url); return q; };
      const at = (q, prefix) => q.frames().find(f => f.url().startsWith(prefix));
      const inWidget = (q, src) => q.frames().find(f => f.url().includes('/__helper/widget.html'))
        .evaluate(src => { const f = document.createElement('iframe'); f.src = src; document.body.appendChild(f); }, src);
      const until = async (done, tries = 50) => { for (let i = 0; i < tries && !(await done()); i++) await sleep(100); };
      const letGo = () => { while (waiting.length) waiting.shift()(); };
      // IT's list, and the worker's storage, from the Helper's own page (the worker can stop while it's asked).
      let id = '';
      const inHelper = async (fn, arg) => { const st = await P.ctx.newPage(); await st.goto(`chrome-extension://${id}/status.html`); try { return await st.evaluate(fn, arg); } finally { await st.close(); } };
      const itSays = pol => inHelper(p => chrome.storage.local.set({ 'test:policy': p }), pol);
      // What the worker did with each refusal, as a test build notes it: 'loaded' (once more) or 'left'. next() waits
      // for one more note, up to 4 s, so a check waits for the worker's answer, not a fixed time.
      const notes = () => inHelper(() => chrome.storage.session.get(null).then(s => Object.keys(s).filter(k => k.startsWith('again:')).map(k => s[k])));
      const next = async before => { let now = before; await until(async () => (now = await notes()).length > before.length, 20); return now; };
      const loaded = list => list.filter(x => x === 'loaded').length;
      // The top frame starts for the board, whose answer is held, so the page it leaves stays. 300 ms later, in the same
      // call, the page stops, or its site frame goes to src. (A page on its way somewhere can't be reached until then.)
      const leave = async (q, { stop = false, src = '' } = {}) => {
        await q.evaluate(([u, stop, src]) => {
          location.href = u;
          setTimeout(() => {
            if (stop) window.stop();
            const w = document.getElementById('w'), d = w && w.contentDocument;
            if (src) ((d && d.getElementById('s')) || w).src = src;
          }, 300);
        }, [`${B()}/app/held`, stop, src]);
        await until(() => waiting.length);
      };
      // Then the board answers, and the tab gets there before it closes. (Closed on its way, the next new tab can hang.)
      const land = async q => { letGo(); await q.waitForURL(/\/app\/held/, { timeout: 5000 }).catch(() => {}); await q.close(); };
      try {
        id = await (await P.sw()).evaluate(() => chrome.runtime.id);
        // F15: IT's list comes after the Helper's first read of it. A listed site refused before then loads once more.
        let q = await open(top('?w=' + enc(widget(`${S()}/deny?late`))));
        ok(!await shown(q), 'F15: before IT\'s list comes, the site refuses');
        for (let i = 0; i < 50 && !(await inHelper(() => chrome.storage.session.get('policy'))).policy; i++) await sleep(100);
        await itSays({ frameSites: ['site.test'] });
        ok(await showing(q, `${S()}/deny?late`, 'SHOWN'), 'F15: IT\'s list comes after the Helper read it: a site refused before then shows');
        await q.close();
        // F13: a sibling page whose top starts for the board and never gets there keeps no help: an answer with no page
        // (a 204), and the Stop button.
        for (const [name, how] of [['an answer with no page', 'nocontent'], ['Stop', 'stop']]) {
          q = await open(`${B()}/sib/?w=${enc(widget(`${S()}/plain`))}`);
          await showing(q, `${S()}/plain`, 'PLAIN');
          if (how === 'stop') await leave(q, { stop: true }); else await q.evaluate(u => { location.href = u; }, `${B()}/app/nocontent`);
          await sleep(800);   // (the worker's turn)
          await inWidget(q, `${S()}/deny?${how}`);
          ok(!await shown(q), `F13: a sibling page whose top started for the board and never got there refuses (${name})`);
          letGo(); await q.close();
        }
        // F13: a page on its way to the board isn't the board yet. A site refused in it never loads again there: in a
        // sibling page, and in another site's page. (/stuck stays refused, with the help or without it.)
        for (const [name, url] of [['a sibling page', `${B()}/sib/?w=${enc(widget(`${S()}/plain`))}`], ['another site\'s page', `http://other.test:${PORT}/top?inner=${enc(`${S()}/plain`)}`]]) {
          q = await open(url);
          await showing(q, `${S()}/plain`, 'PLAIN');
          const n = stuck, b = await notes();
          await leave(q, { src: `${S()}/stuck` });
          await until(() => stuck > n, 30);
          const a = await next(b);   // (the worker's answer)
          ok(stuck === n + 1 && loaded(a) === loaded(b), `F13: ${name} on its way to the board: a site refused there never loads again (${stuck - n} loads)`);
          await land(q);
        }
        // F13: nor when IT's list changes then, to add the site.
        q = await open(`${B()}/sib/?w=${enc(widget(`${S2}/plain`))}`);
        await showing(q, `${S2}/plain`, 'PLAIN');
        let n = stuck;
        await leave(q, { src: `${S2}/stuck` });
        await until(() => stuck > n, 30);
        await next(await notes()).catch(() => {});   // (the worker's answer, with the site not listed)
        await itSays({ frameSites: ['site.test', 'site2.test'] });
        await sleep(800);   // (the worker's turn, with the site listed)
        ok(stuck === n + 1, `F13: and when IT's list adds the site then, it never loads again there (${stuck - n} loads)`);
        await land(q);
        await itSays({ frameSites: ['site.test'] });
        // F15: a frame at a refused site's address, where the teacher went on, keeps the page they went to. So does one
        // whose own address went on to the refused one, as a redirect does.
        for (const [name, a, b] of [['the same address', '/flip?same', '/flip?same'], ['an address it went on to', '/flip?went', '/toflip?went']]) {
          q = await open(top('?w=' + enc(widget(S() + a))));
          await showing(q, S() + a, 'FLIP');
          await at(q, S() + a).evaluate(() => { location.href = '/target?k=on'; });
          await showing(q, `${S()}/target?k=on`, 'TARGET-on');
          const k = a.slice(a.indexOf('?')), was = await notes();
          await inWidget(q, S() + b);
          await until(() => flips[k] > 1, 30);
          const now = await next(was);   // (the worker's answer)
          ok(!!at(q, `${S()}/target?k=on`) && flips[k] === 2 && loaded(now) === loaded(was), `F15: beside a site refused at ${name}, a frame keeps the page the teacher went to (${flips[k]} loads)`);
          await q.close();
        }
        // F15: the teacher goes on in a refused frame before the worker loads it again. Their page wins. (The worker is
        // stopped first, so it wakes after they went on. Their page's answer is held until then.)
        q = await open(top('?w=' + enc(widget(`${S()}/plain`))));
        await showing(q, `${S()}/plain`, 'PLAIN');
        const was = await notes();   // (before the worker stops: opening the Helper's page would wake it)
        const cdpS = await P.ctx.newCDPSession(q);
        const { targetInfos } = await cdpS.send('Target.getTargets');
        const w = targetInfos.find(x => x.type === 'service_worker' && x.url.startsWith('chrome-extension://'));
        if (w) await cdpS.send('Target.closeTarget', { targetId: w.targetId }).catch(() => {});
        await sleep(400);
        n = stuck;
        await q.frames().find(f => f.url().includes('/__helper/widget.html')).evaluate(([a, b]) => {
          const f = document.getElementById('s');
          f.addEventListener('load', () => { f.src = b; }, { once: true });
          f.src = a;
        }, [`${S()}/stuck`, `${S()}/slow`]);
        await until(() => waiting.length);
        await next(was);   // (the woken worker's answer)
        letGo();
        ok(await showing(q, `${S()}/slow`, 'TARGET-slow') && stuck === n + 1, `F15: the teacher goes on in a refused frame before it loads again: their page wins (${stuck - n} loads of the refused one)`);
        await q.close();
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + JSON.stringify(P.outside.slice(0, 5)));
      } finally { letGo(); await P.close(); }
    }],

    ['21Board Helper, real: school sites reach a tab only once the board shows in it (F13 and F15)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const enc = encodeURIComponent;
      const P = await helperProfile(build());
      const open = async url => { const q = await P.ctx.newPage(); await q.goto(url); return q; };
      const inWidget = (q, src) => q.frames().find(f => f.url().includes('/__helper/widget.html'))
        .evaluate(src => { const f = document.createElement('iframe'); f.src = src; document.body.appendChild(f); }, src);
      const until = async (done, tries = 50) => { for (let i = 0; i < tries && !(await done()); i++) await sleep(100); };
      const letGo = () => { while (waiting.length) waiting.shift()(); };
      const stopWorker = async q => {
        const cdpS = await P.ctx.newCDPSession(q), { targetInfos } = await cdpS.send('Target.getTargets');
        const w = targetInfos.find(x => x.type === 'service_worker' && x.url.startsWith('chrome-extension://'));
        if (w) await cdpS.send('Target.closeTarget', { targetId: w.targetId }).catch(() => {});
        await cdpS.detach().catch(() => {});
        await sleep(400);
      };
      // The Helper's own page, open throughout: IT's list, and what the worker keeps (it can stop while it's asked).
      const id = await (await P.sw()).evaluate(() => chrome.runtime.id), hp = await P.ctx.newPage();
      await hp.goto(`chrome-extension://${id}/status.html`);
      const kept = key => hp.evaluate(k => chrome.storage.session.get(k).then(s => s[k]), key);
      // What the worker did with each refusal, as a test build notes it: 'loaded' (once more) or 'left'.
      const notes = () => hp.evaluate(() => chrome.storage.session.get(null).then(s => Object.keys(s).filter(k => k.startsWith('again:')).map(k => s[k])));
      const next = async before => { let now = before; await until(async () => (now = await notes()).length > before.length, 40); return now; };
      const loaded = list => list.filter(x => x === 'loaded').length;
      // The tab at this address, and whether the worker keeps it as 21Board's.
      const tabAt = pre => hp.evaluate(async pre => {
        const t = (await chrome.tabs.query({})).find(x => (x.url || '').startsWith(pre));
        return t ? { id: t.id, board: ((await chrome.storage.session.get('tabs')).tabs || []).includes(t.id) } : null;
      }, pre);
      const offBoard = pre => until(async () => { const t = await tabAt(pre); return !!t && !t.board; }, 30);
      // A listed page (/pinged?tag): shown, the server hears its picture. Refused, its frame shows Chrome's error page.
      async function pinged(q, tag) {
        for (let i = 0; i < 30 && !pings.has(tag) && !q.frames().some(f => f.url().startsWith('chrome-error:')); i++) await sleep(100);
        await sleep(200);   // (a picture on its way)
        return pings.has(tag);
      }
      try {
        await hp.evaluate(() => chrome.storage.local.set({ 'test:policy': { frameSites: ['site.test'] } }));
        await until(async () => { const p = await kept('policy'); return !!p && (p.frameSites || []).includes('site.test'); });
        // F13: a sibling page that changes its address to the board's, then starts somewhere and stays: an answer with no
        // page (a 204), and the Stop button. It gets no help, and nothing loads again in it.
        for (const [name, how] of [['an answer with no page', 'nocontent'], ['Stop', 'stop']]) {
          const q = await open(`${B()}/sib/?w=${enc(widget(`${S()}/plain`))}`);
          await showing(q, `${S()}/plain`, 'PLAIN');
          await q.evaluate(([u, stop]) => { history.pushState(null, '', '/app/x'); location.href = u; if (stop) setTimeout(() => window.stop(), 300); }, [`${B()}/sib/${how === 'stop' ? 'held' : 'nocontent'}`, how === 'stop']);
          if (how === 'stop') await until(() => held.length);
          await sleep(800);   // (the worker's turn)
          held.splice(0);
          await q.evaluate(src => { const f = document.createElement('iframe'); f.src = src; document.body.appendChild(f); }, `${S()}/pinged?ps-${how}`);
          ok(!await pinged(q, `?ps-${how}`) && q.url().endsWith('/app/x'), `F13: a sibling page that changed its address to the board's, then stayed, gets no help (${name}): ${q.url()}`);
          // (the window's only frame, so a once-more load could reach it)
          const b = await notes(), n = stuck;
          await q.frames().find(f => f.url().includes('/__helper/widget.html')).evaluate(src => { document.getElementById('s').src = src; }, `${S()}/stuck?ps-${how}`);
          const a = await next(b);
          ok(stuck === n + 1 && loaded(a) === loaded(b), `F13: and nothing loads again in it (${name}): ${stuck - n} loads`);
          await q.close();
        }
        // F13: a sibling page opens the board in a new window, and puts a listed site in the blank page the window shows
        // while it waits for the board. In a tab, in a popup, and in a tab whose opener it cleared.
        for (const [name, feat, clear] of [['a tab', '', false], ['a popup', 'popup,width=600,height=400', false], ['a tab whose opener it cleared', '', true]]) {
          // (The new window can't be reached from here until the board comes, so the sibling page says when the frame
          // has loaded, as a page or as Chrome's error page.)
          const q = await open(`${B()}/sib/`), tag = '?open-' + feat.length + clear;
          await q.evaluate(([u, feat, clear]) => { window.__w = window.open(u, '_blank', feat); if (clear) window.__w.opener = null; }, [`${B()}/app/held`, feat, clear]);
          await until(() => waiting.length);
          await sleep(300);   // (the worker's turn)
          await q.evaluate(src => {
            const d = window.__w.document, f = d.createElement('iframe');
            f.onload = () => { window.__in = true; };
            f.src = src; (d.body || d.documentElement).appendChild(f);
          }, `${S()}/pinged${tag}`);
          await until(() => q.evaluate(() => !!window.__in), 30);
          await sleep(300);   // (a picture on its way)
          ok(!pings.has(tag) && await q.evaluate(() => !!window.__in), `F13: a sibling page opens the board in ${name}: the blank page it can reach never shows a listed site`);
          letGo(); await sleep(300); await q.evaluate(() => window.__w.close()).catch(() => {}); await q.close();
        }
        // F13: a sibling page whose top waits for the board's answer: a listed site there never shows.
        {
          const q = await open(`${B()}/sib/?w=${enc(widget(`${S()}/plain`))}`);
          await showing(q, `${S()}/plain`, 'PLAIN');
          await q.evaluate(([u, src]) => { location.href = u; setTimeout(() => { document.getElementById('w').contentDocument.getElementById('s').src = src; }, 300); }, [`${B()}/app/held`, `${S()}/pinged?wait`]);
          await until(() => waiting.length);
          ok(!await pinged(q, '?wait'), 'F13: a sibling page whose top waits for the board: a listed site there never shows');
          letGo(); await q.waitForURL(/\/app\/held/, { timeout: 5000 }).catch(() => {}); await q.close();
        }
        // F15: the board opened from another page gets the help once it shows. A site frame in its HTML that loaded before
        // then loads once more. With the worker running, and stopped first.
        for (const [name, stop] of [['running', false], ['stopped first', true]]) {
          const q = await open(`${B()}/sib/`);
          if (stop) await stopWorker(q);
          await q.goto(`${B()}/app/__helper/inline.html?inner=${enc(`${S()}/deny?fromsib-${stop}`)}`);
          ok(await showing(q, `${S()}/deny?fromsib-${stop}`, 'SHOWN', 50), `F15: the board opened from another page shows a listed site, the worker ${name}`);
          await q.close();
        }
        // F13: a board address that goes on to the sibling app (a redirect): once the worker hears where the tab went, the
        // sibling page gets no help. From a fresh tab, and from a board tab.
        for (const [name, from] of [['a fresh tab', ''], ['a board tab', top()]]) {
          const u = `${B()}/app/tosib?w=${enc(widget(''))}`, tag = '?tosib-' + !!from;
          const q = from ? await open(from) : await open(u);
          if (from) { await q.evaluate(u => { location.href = u; }, u); await q.waitForURL(/\/sib\//, { timeout: 5000 }).catch(() => {}); }
          await offBoard(`${B()}/sib/`);
          await inWidget(q, `${S()}/pinged${tag}`);
          ok(!await pinged(q, tag) && q.url().startsWith(`${B()}/sib/`), `F13: a board address that goes on to the sibling app, from ${name}: the sibling page gets no help`);
          await q.close();
        }
        // F13: a board tab whose address leaves the board, with no new page: no help from then on.
        {
          const q = await open(top('?w=' + enc(widget(`${S()}/plain`))));
          await showing(q, `${S()}/plain`, 'PLAIN');
          await q.evaluate(() => history.pushState(null, '', '/sib/moved'));
          await offBoard(`${B()}/sib/moved`);
          await inWidget(q, `${S()}/pinged?moved`);
          ok(!await pinged(q, '?moved'), 'F13: a board tab whose address leaves the board, with no new page, loses the help');
          await q.close();
        }
        // F13: a board request heard as its tab goes on: the page the tab went to gets no help. (The Helper's own script in
        // the board sends it as the board leaves.)
        {
          const q = await open(top());
          await q.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready'), null, { timeout: 5000 }).catch(() => {});
          await hp.evaluate(async () => {
            const [t] = await chrome.tabs.query({ url: '*://board.test/app/__helper/board.html*' });
            await chrome.scripting.executeScript({ target: { tabId: t.id, frameIds: [0] }, func: () => { addEventListener('pagehide', () => { chrome.runtime.sendMessage({ b21: 'hello' }).catch(() => {}); }); } });
          });
          const h0 = (await kept('helloAt')) || 0;
          await q.goto(`${B()}/sib/?w=${enc(widget(''))}`);
          await until(async () => ((await kept('helloAt')) || 0) > h0, 40);
          const heard = ((await kept('helloAt')) || 0) > h0;
          await inWidget(q, `${S()}/pinged?asked`);
          ok(!await pinged(q, '?asked'), `F13: a board request heard as its tab goes on: the page it went to gets no help (heard: ${heard})`);
          await q.close();
        }
        // F15: IT's list that came while the worker was stopped, with no change event (as Chrome can give a stopped worker
        // its policy only when it starts again). A listed site refused before then loads once more when the worker wakes.
        {
          let n = stuck;
          const q = await open(top('?w=' + enc(widget(`${S()}/stuck?was`))));
          await until(() => stuck >= n + 2, 50);   // (refused, and loaded once more)
          await sleep(300);
          n = stuck;
          await stopWorker(q);
          await hp.evaluate(async () => { const { policy } = await chrome.storage.session.get('policy'); await chrome.storage.session.set({ policy: Object.assign({}, policy, { frameSites: [] }) }); });
          const w = await open(`${S()}/plain`);   // (any navigation wakes the worker)
          await w.close();
          await until(() => stuck > n, 80);   // (it reads IT's list twice: MANAGED_MS, 1.5 s, each here)
          ok(stuck === n + 1, `F15: IT's list that came while the worker was stopped: a site refused before then loads once more when it wakes (${stuck - n} loads)`);
          await q.close();
        }
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + JSON.stringify(P.outside.slice(0, 5)));
      } finally { letGo(); held.splice(0); await P.close(); }
    }],

    ['21Board Helper, real: new-tab links kept in a website window (L1 to L12)', async browser => {
      const missing = await helperMissing();
      if (missing) { console.log('  - skipped: ' + missing); return; }
      await start();
      const ext = build();
      const site = (k = 'links') => `${S()}/${k}`;
      const win = (inner, extra = '') => top('?w=' + encodeURIComponent(`/app/__helper/widget.html?name=_new&isb=mini${extra}&inner=${encodeURIComponent(inner)}`));
      const inner = p => p.frames().find(f => f.name() === '_new');
      // One kind of link: tapped, then where it went. Returns { title, tabs }.
      async function tryLink(P, url, act) {
        const p = await P.ctx.newPage();
        await p.goto(url);
        let f = null;
        for (let i = 0; i < 30 && !(f = inner(p)); i++) await sleep(100);
        await sleep(600);
        const tabs0 = P.ctx.pages().length;
        try { await act(f, p); } catch (e) { /* the frame may navigate under the action */ }
        await sleep(900);
        f = inner(p);
        let title = '';
        try { title = f ? await f.evaluate(() => document.title) : ''; } catch (e) { title = 'ERR'; }
        const tabs = P.ctx.pages().length - tabs0;
        for (const x of P.ctx.pages()) if (x !== p && /TARGET/.test(await x.title().catch(() => ''))) await x.close();
        await p.close();
        return { title, tabs };
      }
      const KINDS = [
        ['_blank', f => f.click('#blank')],
        ['window.open(url)', f => f.click('#open')],
        ['w = open(); w.location = url', f => f.click('#open2')],
        ['_top', f => f.click('#top')],
        ['_parent', f => f.click('#parent')],
        ['a name no frame has', f => f.click('#nameless')],
        ['a form with target _blank', f => f.click('#fb')],
        ['a formtarget', f => f.click('#gb')]
      ];
      const want = { '_blank': 'blank', 'window.open(url)': 'open', 'w = open(); w.location = url': 'open2', '_top': 'top', '_parent': 'parent', 'a name no frame has': 'nameless', 'a form with target _blank': 'form', 'a formtarget': 'formtarget' };
      const P = await helperProfile(ext);
      try {
        for (const [name, act] of KINDS) {
          const r = await tryLink(P, win(site()), act);
          ok(r.title === 'TARGET-' + want[name] && r.tabs === 0, `L1: ${name} stays in the window: ${JSON.stringify(r)}`);
        }
        const rb = await tryLink(P, win(site('base')), f => f.click('#b'));
        ok(rb.title === 'TARGET-base' && rb.tabs === 0, 'L1: <base target> stays in the window: ' + JSON.stringify(rb));
        const rr = await tryLink(P, win(site(), '&ref=no-referrer'), f => f.click('#blank'));
        ok(rr.title === 'TARGET-blank', 'L1: with referrerpolicy no-referrer too');
        // L2: Ctrl, Shift, and middle clicks.
        for (const [name, act] of [['Ctrl', f => f.click('#plain', { modifiers: ['Control'] })], ['Shift', f => f.click('#plain', { modifiers: ['Shift'] })], ['middle', f => f.click('#plain', { button: 'middle' })]]) {
          const r = await tryLink(P, win(site()), act);
          ok(r.title === 'TARGET-plain' && r.tabs === 0, `L2: a ${name} click stays in the window: ${JSON.stringify(r)}`);
        }
        // L8: download and mailto left alone; L9: a link aimed at a frame inside the site still loads there.
        const rd = await tryLink(P, win(site()), f => f.click('#mail'));
        ok(rd.title === 'LINKS' && rd.tabs === 0, 'L8: a mailto link is left alone');
        const rk = await tryLink(P, win(site()), async f => { await f.click('#inner'); });
        ok(rk.title === 'LINKS', 'L9: a link aimed at a frame inside the site loads there, not in the window');
        // L5: a frame not named _new with allow-popups: _blank still opens a tab.
        const r5 = await tryLink(P, top('?w=' + encodeURIComponent(`/app/__helper/widget.html?isb=mini&pop=1&inner=${encodeURIComponent(site('plain'))}`)), async (f, p) => { await p.frames().find(x => x.url().includes('/plain')).click('#blank'); });
        ok(r5.tabs === 1, 'L5: a frame not named _new, with allow-popups: _blank opens a tab');
        // L6: a _new frame under another top page, or two levels down inside a site.
        const r6 = await tryLink(P, `http://other.test:${PORT}/top?name=_new&inner=${encodeURIComponent(site())}`, f => f.click('#blank'));
        ok(r6.title === 'LINKS' && r6.tabs === 0, 'L6: under another top page, no help (the frame has no allow-popups: nothing happens)');
        const r6b = await tryLink(P, top('?w=' + encodeURIComponent(`/app/__helper/widget.html?isb=mini&inner=${encodeURIComponent(site('nest'))}`)), async (f, p) => { await p.frames().find(x => x.name() === '_new').click('#blank'); });
        ok(r6b.title === 'LINKS', 'L6: a _new frame two levels down inside a site: no help');
        // L10: 21Board's own _blank link in its top frame still opens a tab.
        const p10 = await P.ctx.newPage();
        await p10.goto(top());
        await p10.evaluate(() => { const a = document.createElement('a'); a.id = 'guide'; a.href = '/app/__helper/widget.html'; a.target = '_blank'; a.textContent = 'Guide'; document.body.prepend(a); });
        const n0 = P.ctx.pages().length;
        await p10.click('#guide'); await sleep(800);
        ok(P.ctx.pages().length === n0 + 1, 'L10: 21Board\'s own _blank link in its top frame opens a tab');
        for (const x of P.ctx.pages()) if (x !== p10 && x.url().includes('widget.html')) await x.close();
        await p10.close();
        // L11: a page that sends b21-links itself outside a website window: nothing changes beyond its own frame.
        const r11 = await tryLink(P, top('?w=' + encodeURIComponent(`/app/__helper/widget.html?isb=mini&pop=1&inner=${encodeURIComponent(site('plain'))}`)), async (f, p) => { const g = p.frames().find(x => x.url().includes('/plain')); await g.evaluate(() => window.dispatchEvent(new CustomEvent('b21-links'))); await g.click('#blank'); });
        ok(r11.tabs === 1, 'L11: b21-links sent by a page outside a website window changes nothing');
        // L12: known gap, recorded not failed: the right-click "Open link in new tab" (Chrome's own menu) isn't reachable headless.
        console.log('  - known gap (L12): Chrome\'s own "Open link in new tab" still opens a tab, as 21Cast Touch leaves it');
        // L4: keepLinks false: as without the Helper.
        await policy(P, { keepLinks: false });
        await sleep(400);
        const r4 = await tryLink(P, win(site()), f => f.click('#blank'));
        ok(r4.title === 'LINKS' && r4.tabs === 0, 'L4: keepLinks false: _blank does nothing, as without the Helper');
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + JSON.stringify(P.outside.slice(0, 5)));
      } finally { await P.close(); }
      // L3 and L7: without the Helper, and a site named _new outside 21Board.
      const N = await helperProfile(null);
      try {
        const r3 = await tryLink(N, win(site()), f => f.click('#blank'));
        ok(r3.title === 'LINKS' && r3.tabs === 0, 'L3: without the Helper, _blank does nothing in a website window');
      } finally { await N.close(); }
      const P2 = await helperProfile(ext);
      try {
        const r7 = await tryLink(P2, `http://other.test:${PORT}/top?name=_new&inner=${encodeURIComponent(site())}`, f => f.click('#open'));
        ok(r7.title === 'LINKS', 'L7: a site framed as _new outside 21Board: no help');
      } finally { await P2.close(); }
      if (server) { server.close(); server = null; }
    }]
  ];
};
