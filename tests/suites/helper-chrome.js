// Board in Chrome in the real 21Board Helper (helper/), in full Chromium: the bridge to 21Board, Chrome Sync locked to
// the background page, IT's settings, arriving late and updating, and two profiles through a relay. The websites part has
// suites of its own (helper.js). Every address is a stand-in on 127.0.0.1 (helperProfile's flags). Skipped, with a
// note, where full Chromium isn't here.
'use strict';
module.exports = T => {
  const { fs, path, http, ROOT, ok, skip, helperTestBuild, helperProfile, helperMissing, HELPER_V, relaySync, TYPES, openSettings, boardUp, syncWaits, addNote, notesText, eventually, chanWaits } = T;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const FIX = path.join(ROOT, 'tests', 'fixtures', 'helper');

  // One server: board.test has 21Board at /app/ (the base path), the fixtures at /app/__helper/, and another app at
  // /sib/. site.test has a website.
  let server = null, PORT = 0;
  const start = () => server ? Promise.resolve() : new Promise(res => {
    server = http.createServer((req, rs) => {
      const host = (req.headers.host || '').replace(/:\d+$/, ''), p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const send = (body, type = 'text/html; charset=utf-8') => { rs.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); rs.end(body); };
      if (host === 'site.test') return send('<!doctype html><meta charset="utf-8"><title>PLAIN</title>');
      const f = p === '/sib/' ? path.join(FIX, 'board.html') : p.startsWith('/app/__helper/') ? path.join(FIX, p.slice('/app/__helper/'.length)) : path.join(ROOT, p.replace(/^\/app/, '').replace(/\/$/, '/index.html'));
      if (host !== 'board.test' || !/^\/(app|sib)\//.test(p) || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rs.writeHead(404); rs.end(); return; }
      send(fs.readFileSync(f), TYPES[path.extname(f)] || 'application/octet-stream');
    });
    server.listen(0, '127.0.0.1', () => { PORT = server.address().port; server.unref(); res(); });
  });
  const B = () => `http://board.test:${PORT}`, S = () => `http://site.test:${PORT}`;
  const top = (q = '') => `${B()}/app/__helper/board.html${q}`;
  const widget = inner => '/app/__helper/widget.html?inner=' + encodeURIComponent(inner);
  const build = (o = {}) => helperTestBuild(B(), '/app/', o);
  const policy = (P, pol) => P.sw().then(w => w.evaluate(p => chrome.storage.local.set({ 'test:policy': p }), pol));

  return [
    ['21Board Helper, Board in Chrome: the bridge, About, Chrome Sync locked to the worker, and IT\'s settings', async browser => {
      const why = await helperMissing(); if (why) return skip(why);
      await start();
      const ext = build(), P = await helperProfile(ext);
      try {
        const sw = await P.sw();
        const id = await sw.evaluate(() => chrome.runtime.id);
        ok(/^[a-p]{32}$/.test(id), 'the Helper loads (' + id + ')');
        // hello answers through the bridge, with no extension ID anywhere in the page.
        const p = await P.ctx.newPage();
        await p.goto(top('?w=' + encodeURIComponent(widget(`${S()}/plain`))));
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready'), null, { timeout: 5000 }).catch(() => {});
        ok(await p.evaluate(v => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === v), HELPER_V), 'the page hears ready, with the Helper\'s version: ' + JSON.stringify(await p.evaluate(() => window.__msgs.map(m => m.data))));
        const h = await p.evaluate(() => window.ask('hello'));
        ok(h.ext === HELPER_V && h.v === 1 && h.chrome === 'on', 'hello gives ext, v, and whether it\'s on: ' + JSON.stringify(h));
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
        // the bridge refuses a widget's message, a sealed widget's, bad shapes, and big text.
        const wf = p.frames().find(f => f.url().includes('/__helper/widget.html'));
        const before = await p.evaluate(() => window.__msgs.filter(m => m.data.re !== undefined).length);
        await wf.evaluate(() => window.tryBridge());
        await sleep(600);
        ok(await p.evaluate(n => window.__msgs.filter(m => m.data.re !== undefined).length === n, before), 'a widget frame\'s message gets no answer');
        const ps = await P.ctx.newPage();
        await ps.goto(top('?sb=sealed&w=' + encodeURIComponent(widget(`${S()}/plain`))));
        await sleep(500);
        const sf = ps.frames().find(f => f.url().includes('/__helper/widget.html'));
        await sf.evaluate(() => window.tryBridge());
        await sleep(600);
        ok(await ps.evaluate(() => !window.__msgs.some(m => m.data.re === 99)), 'a sealed widget\'s message gets no answer');
        await ps.close();
        const bad = await p.evaluate(async () => [
          await window.ask('put', { dev: 'theme', n: 'x', s: 1, gz: 'AAAA', seq: 1, at: 1, b: 'board1abc' }),
          await window.ask('get', { dev: '../../x' }),
          await window.ask('drop', { devs: ['b21.b'] }),
          await window.ask('put', { dev: 'aaaaaaaaaaaa', n: 'x', s: 1, gz: 'A'.repeat(420 * 1024), seq: 1, at: 1, b: 'board1abc' }),
          await window.ask('nosuch', {}, 1500)
        ]);
        ok(bad[0].bad && bad[1].bad && bad[2].bad && bad[3].bad, 'wrong shapes, keys outside b21., and text over 400 KB are refused: ' + JSON.stringify(bad.slice(0, 4)));
        ok(bad[4].timeout, 'an unknown op gets no answer');
        // a page outside the base path, on the same host, has no bridge at all.
        const sib = await P.ctx.newPage();
        await sib.goto(`${B()}/sib/`);
        ok((await sib.evaluate(() => window.ask('hello', {}, 2000))).timeout === true, 'a sibling page on the board\'s host, outside the base path, gets no answer');
        await sib.close();
        // the Helper's own script asks from a widget's frame, then from the board's: only the board gets an answer.
        const asked = await sw.evaluate(async () => {
          const [t] = await chrome.tabs.query({ url: self.B21.boards[0].origin + self.B21.boards[0].base + '__helper/board.html*' });
          const r = await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, func: () => Promise.race([chrome.runtime.sendMessage({ b21: 'chrome', op: 'list', m: {} }).then(r => (r && r.heads ? 'answer' : 'none'), () => 'none'), new Promise(x => setTimeout(() => x('none'), 1500))]) });
          return r.map(x => [x.frameId === 0, x.result]);
        });
        ok(asked.length >= 2 && asked.every(([top, got]) => got === (top ? 'answer' : 'none')), 'a board op from a widget frame or a website gets no answer: ' + JSON.stringify(asked));
        // no content script can read Chrome Sync; the worker still can.
        const level = await sw.evaluate(async () => { try { await chrome.storage.sync.get(null); return 'reads'; } catch (e) { return e.message; } });
        ok(level === 'reads', 'the worker reads Chrome Sync');
        const cs = await p.evaluate(() => window.ask('list'));
        ok(cs.heads && cs.heads.aaaaaaaaaaaa, 'list through the worker still answers');
        const csRead = await sw.evaluate(async () => {
          // (a content script's view: chrome.scripting runs a function in the board tab's isolated world)
          const [t] = await chrome.tabs.query({ url: self.B21.boards[0].origin + self.B21.boards[0].base + '__helper/board.html*' });
          const r = await chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, func: async () => { try { await chrome.storage.sync.get(null); return 'read'; } catch (e) { return e.message; } } });
          return r.map(x => x.result);
        });
        ok(csRead.length >= 2 && csRead.every(x => /not allowed/i.test(x)), 'content scripts in the board and in a website frame can\'t read Chrome Sync: ' + JSON.stringify(csRead));
        // boardInChrome false pauses every op but hello, and deletes nothing.
        await policy(P, { boardInChrome: false });
        await sleep(400);
        const paused = await p.evaluate(async () => ({ hello: await window.ask('hello'), list: await window.ask('list'), get: await window.ask('get', { dev: 'aaaaaaaaaaaa' }), off: await window.ask('off', {}) }));
        ok(paused.hello.chrome === 'paused' && paused.list.paused && paused.get.paused && paused.off.paused, 'paused: every op but hello answers { paused }');
        ok(Object.keys(await sw.evaluate(() => chrome.storage.sync.get(null))).filter(k => k.startsWith('b21.')).length === 2, 'nothing deleted');
        await policy(P, {});
        await sleep(400);
        ok((await p.evaluate(() => window.ask('get', { dev: 'aaaaaaaaaaaa' }))).text === '{"hello":"board"}', 'back on, as before');
        ok(await p.evaluate(() => window.__msgs.filter(m => m.data.ev === 'ready').length >= 3), 'a policy change says ready again: ' + JSON.stringify(await p.evaluate(() => window.__msgs.filter(m => m.data.ev).map(m => m.data))));
        // clearBoardInChrome deletes every b21. item, once.
        await sw.evaluate(() => chrome.storage.sync.set({ 'not.ours': 1 }));
        await policy(P, { clearBoardInChrome: true });
        await sleep(600);
        const left = Object.keys(await sw.evaluate(() => chrome.storage.sync.get(null)));
        ok(left.length === 1 && left[0] === 'not.ours', 'every b21. item gone, and nothing else: ' + JSON.stringify(left));
        // Status: each part, and never board content.
        const st = await P.ctx.newPage();
        await st.goto(`chrome-extension://${id}/chrome/status.html`);
        await sleep(700);
        const text = await st.evaluate(() => document.body.innerText);
        ok(/Board in Chrome, [\w.]+\s+Paused/.test(text), 'the status page says it\'s paused while IT clears: ' + JSON.stringify(text.slice(0, 200)));
        ok(!/hello/.test(text) && /Device details: not available/.test(text), 'status shows no board content');
        await st.close();
        ok(P.outside.length === 0, 'nothing left the tests\' sites: ' + P.outside.slice(0, 3).join(' '));
      } finally { await P.close(); }
    }],

    ['21Board Helper, Board in Chrome: About on the real board, arriving late, an update, and an uninstall', async browser => {
      const why = await helperMissing(); if (why) return skip(why);
      await start();
      // The real board: About names the Helper and its version once ready is heard. Without it, About is as today.
      const ext = build();
      for (const withHelper of [true, false]) {
        const P = await helperProfile(withHelper ? ext : null);
        try {
          const p = await P.ctx.newPage();
          await p.goto(`${B()}/app/`);
          await boardUp(p, { fonts: false });
          if (withHelper) await p.waitForFunction(() => window.__board21.chan.ext, null, { timeout: 8000 }).catch(() => {}); else await sleep(800);
          await openSettings(p, ['about']);
          const about = await p.evaluate(() => (document.querySelector('#settings .about') || {}).innerText || '');
          if (withHelper) ok(about.includes('21Board Helper ' + HELPER_V), 'About names the Helper and its version on the real board: ' + JSON.stringify(about));
          else ok(!/Helper/.test(about), 'without the Helper, About is as today');
        } finally { await P.close(); }
      }
      // the Helper arrives after the board is up.
      const late = build({ version: '1.1.9' });
      const P = await helperProfile(null, { late: true });
      try {
        const p = await P.ctx.newPage();
        await p.goto(top());
        await sleep(300);
        const cdp = await P.cdp();
        const r1 = await cdp.send('Extensions.loadUnpacked', { path: late });
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready'), null, { timeout: 8000 }).catch(() => {});
        ok(await p.evaluate(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '1.1.9')), 'arriving late, the Helper says ready to a board already open');
        ok((await p.evaluate(() => window.ask('hello'))).ext === '1.1.9', 'hello follows');
        // an update. The orphan goes quiet; the new script says ready; one answer to one hello.
        fs.writeFileSync(path.join(late, 'manifest.json'), fs.readFileSync(path.join(late, 'manifest.json'), 'utf8').replace('"1.1.9"', '"1.2.0"'));
        await cdp.send('Extensions.loadUnpacked', { path: late });
        await p.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '1.2.0'), null, { timeout: 8000 }).catch(() => {});
        ok(await p.evaluate(() => window.__msgs.some(m => m.data.ev === 'ready' && m.data.ext === '1.2.0')), 'after an update, the new script says ready');
        const answers = await p.evaluate(async () => { const n = window.__msgs.length; const r = await window.ask('hello'); await new Promise(x => setTimeout(x, 500)); return { ext: r.ext, n: window.__msgs.slice(n).filter(m => m.data.re !== undefined).length }; });
        ok(answers.ext === '1.2.0' && answers.n === 1, 'exactly one answer to one hello: ' + JSON.stringify(answers));
        // an uninstall clears this profile's items. (Whether Chrome Sync then removes them elsewhere is Tyler's question.)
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
        ok(after.length === 0, 'an uninstall clears the profile\'s items: ' + JSON.stringify(after));
      } finally { await P.close(); }
    }],

    ['21Board Helper, Board in Chrome: two profiles through the relay', async browser => {
      const why = await helperMissing(); if (why) return skip(why);
      await start();
      // (Chrome treats the tests' http address as it does https, so the real board can work there)
      const args = [`--unsafely-treat-insecure-origin-as-secure=${B()}`], ext = build(), A = await helperProfile(ext, { args }), Bp = await helperProfile(ext, { args });
      let relay = null;
      try {
        const [wa, wb] = [await A.sw(), await Bp.sw()];
        ok(await wa.evaluate(() => chrome.runtime.id) === await wb.evaluate(() => chrome.runtime.id), 'one ID in two profiles');
        relay = relaySync(A, Bp);
        const pa = await A.ctx.newPage(), pb = await Bp.ctx.newPage();
        await pa.goto(top()); await pb.goto(top());
        await sleep(400);
        await pb.evaluate(() => window.ask('hello'));
        // an item written in A arrives in B, and B's page hears changed.
        await pa.evaluate(() => window.ask('board', { board: 'board1abc', name: null, by: 'aaaaaaaaaaaa' }));
        await pb.waitForFunction(() => window.__msgs.some(m => m.data.ev === 'changed' && m.data.keys.includes('b21.b')), null, { timeout: 5000 }).catch(() => {});
        ok(await pb.evaluate(() => window.__msgs.some(m => m.data.ev === 'changed' && m.data.keys.includes('b21.b'))), 'B\'s page hears changed');
        ok(((await pb.evaluate(() => window.ask('list'))).b || {}).id === 'board1abc', 'the item arrives in B');
        // the ping. status.html open in A writes b21.ping.<rid>; B's status lists it.
        const id = await wa.evaluate(() => chrome.runtime.id);
        const sa = await A.ctx.newPage();
        await sa.goto(`chrome-extension://${id}/chrome/status.html`);
        const sb = await Bp.ctx.newPage();
        await sb.goto(`chrome-extension://${id}/chrome/status.html`);
        let pings = 0;
        for (let i = 0; i < 40 && pings < 2; i++) { await sleep(250); pings = await sb.evaluate(() => document.querySelectorAll('#pings tr').length - 1); }
        ok(pings >= 2, 'B\'s status lists A\'s ping and its own');
        await sa.close(); await sb.close();
        // a clear in A removes every b21. item in B too.
        await policy(A, { clearBoardInChrome: true });
        let left = 1;
        for (let i = 0; i < 30 && left; i++) { await sleep(200); left = Object.keys(await wb.evaluate(() => chrome.storage.sync.get(null))).filter(k => k.startsWith('b21.') && !k.startsWith('b21.ping.')).length; }
        ok(left === 0, 'through the relay, the items are gone in B too');
        // The real board, with the real Helper: A's goes to Chrome, B takes it with no taps, and an edit goes back.
        await policy(A, {});
        const open = async (P, fresh) => { const p = await P.ctx.newPage(); await p.goto(`${B()}/app/`); await boardUp(p, { fonts: false }); await syncWaits(p); await chanWaits(p, { fresh }); return p; };
        const a = await open(A, 0); await addNote(a, 'Spelling words');
        const b = await open(Bp, 600000);
        ok(await eventually(async () => /Spelling words/.test(await notesText(b)), 30000), 'the real board: a new device has it, with no taps: ' + JSON.stringify(await notesText(b)));
        await addNote(b, 'From the new device');
        ok(await eventually(async () => /From the new device/.test(await notesText(a)), 30000), 'and its edit goes back: ' + JSON.stringify(await notesText(a)));
      } finally { if (relay) relay.stop(); await A.close(); await Bp.close(); }
    }]
  ];
};
