// 21Board Helper's status page: each part, IT's site count, each device file's name, size, chunks, and write time,
// bytes used, the board id, the pings, and the last arrival times. Never board content. While it's open, it pings
// once a minute (b21.ping.<rid>), so IT can see Chrome Sync carry an item between two Chromebooks.
(() => {
  const B21 = self.B21, F = self.B21F;
  const $ = s => document.querySelector(s);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const time = t => (t ? new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '');
  const num = n => Number(n || 0).toLocaleString('en-US');
  function table(head, rows) {
    const t = el('table'), tr = el('tr');
    head.forEach(([h, n]) => tr.append(el('th', h, n ? 'n' : '')));
    t.append(tr);
    for (const r of rows) { const x = el('tr'); r.forEach((v, i) => x.append(el('td', v, head[i][1] ? 'n' : ''))); t.append(x); }
    return t;
  }
  let rid = '', n = 0;
  async function ping() {
    if (!rid) {
      rid = (await chrome.storage.local.get('rid')).rid || '';
      if (!F.RID_RE.test(rid)) { rid = Array.from(crypto.getRandomValues(new Uint8Array(10)), b => '0123456789abcdefghijklmnopqrstuvwxyz'[b % 36]).join(''); await chrome.storage.local.set({ rid }); }
    }
    n++;
    try { await chrome.storage.sync.set({ [F.key.ping(rid)]: { at: Date.now(), n } }); } catch (e) { /* busy or full: next minute */ }
  }
  async function draw() {
    let managed = {}, test = null;
    try { managed = await chrome.storage.managed.get(null); } catch (e) { /* none */ }
    if (B21.test) test = (await chrome.storage.local.get('test:policy'))['test:policy'] || null;
    const pol = B21Store.policyOf(managed, test, B21.test);
    const all = await chrome.storage.sync.get(null), session = await chrome.storage.session.get(['frames']).catch(() => ({}));
    const frames = session.frames || { on: false };
    const narrow = B21.parts === 'chrome';
    $('#ver').textContent = chrome.runtime.getManifest().version;
    const sites = B21Frames.sitesOf(pol.frameSites, B21.host).length;
    // (the worker's last word, and this Chrome's version, which holds before the worker's first word too)
    const able = frames.able !== false && B21Frames.state({ sites: pol.frameSites, host: B21.host, major: B21Frames.chromeMajor(navigator.userAgent) }).able;
    const parts = [
      ['Board in Chrome', !pol.boardInChrome ? 'Paused' : all[F.key.off] ? 'Off' : 'On'],
      ['Sites that open inside 21Board', narrow ? 'Not in this build' : !sites ? 'Off' : `${sites} ${sites === 1 ? 'site' : 'sites'}. ${frames.on ? 'On in 21Board’s tabs.' : !able ? 'Needs Chrome 141 or newer.' : 'On once 21Board is open.'}`],
      ['New-tab links', narrow ? 'Not in this build' : pol.keepLinks ? 'On' : 'Off']
    ];
    const pt = $('#parts'); pt.textContent = '';
    for (const [k, v] of parts) { const tr = el('tr'); tr.append(el('td', k), el('td', v, v === 'On' ? 'on' : '')); pt.append(tr); }
    const b = all[F.key.board], heads = [], pings = [];
    let used = 0;
    for (const [k, v] of Object.entries(all)) {
      used += F.size(k, v);
      const p = F.parse(k);
      if (p && p.kind === 'head' && v) heads.push([String(v.n || ''), num(v.s) + ' B', num(v.gz) + ' B', String(v.c || 0), time(v.t), v.b === (b && b.id) ? 'This board' : 'Another board']);
      if (p && p.kind === 'ping' && v) pings.push([p.rid + (p.rid === rid ? ' (here)' : ''), time(v.at), num(v.n)]);
    }
    const bd = $('#board'); bd.textContent = '';
    bd.append(el('p', b ? `Board ${b.id}. Set ${time(b.at)}.` : 'No board in Chrome yet.'));
    if (all[F.key.off]) bd.append(el('p', `Turned off ${time(all[F.key.off].at)}.`));
    bd.append(el('p', `${num(used)} of ${num(chrome.storage.sync.QUOTA_BYTES)} bytes used.`, 'dim'));
    if (heads.length) bd.append(table([['Device file'], ['Size', 1], ['Gzip', 1], ['Chunks', 1], ['Written'], ['Board']], heads));
    const pg = $('#pings'); pg.textContent = '';
    pg.append(pings.length ? table([['From'], ['Last'], ['Count', 1]], pings) : el('p', 'No pings yet.', 'dim'));
    const arr = ((await chrome.storage.local.get('arrivals')).arrivals || []).slice().reverse();
    const ar = $('#arrivals'); ar.textContent = '';
    if (!arr.length) ar.append(el('p', 'Nothing has arrived yet.', 'dim'));
    else { const ol = el('ol'); arr.forEach(t => ol.append(el('li', time(t)))); ar.append(ol); }
    const da = chrome.enterprise && chrome.enterprise.deviceAttributes, dv = $('#device'); dv.textContent = '';
    dv.append(el('p', da ? 'Device details: available.' : 'Device details: not available.'));
  }
  ping(); draw();
  setInterval(ping, 60e3);
  setInterval(draw, 5e3);
  chrome.storage.onChanged.addListener(() => draw());
})();
