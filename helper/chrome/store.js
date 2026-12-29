// 21Board Helper, Board in Chrome: the rules for what's kept. Takes a storage area (chrome.storage.sync, or the tests'
// stand-in), so the same file runs in the background page and in Node. Every op checks its own arguments: the bridge refuses keys
// outside "b21.", wrong shapes, and text over 400 KB.
//
// Ops (run(op, msg)):
//   hello                         { chrome: 'on'|'paused', cleared, off, bytes, quota }
//   list                          { b, off, heads: { dev: head }, maps: { pid: map }, bytes }
//   get   { dev }                 { text } | { arriving } | { newer } | { missing }
//   put   { dev, n, s, gz, seq, at, b, pid? }
//                                 { ok, bytes, gz } | { full, bytes, need } | { big, gz } | { busy } | { paused } | { off }
//   drop  { devs }                { ok }: removes those devices' files
//   board { board, name, by }     { ok }: writes b21.b (board, not id: id is the bridge's request number)
//   mine  { dev, pid? }           { ok }: removes every item that device wrote
//   off   { by }                  { ok }: writes b21.off, then removes every other b21. item. Ok only once the mark is there.
//   on                            { ok }: removes b21.off
// While boardInChrome is false, or IT's clearBoardInChrome is true, every op but hello answers { paused }, and hello
// says chrome: 'paused'. So no board writes back what IT's clear deleted.
(function (root) {
  'use strict';
  const F = root.B21F || (typeof require === 'function' ? require('./format.js') : null);
  const FILE_MAX = 20000;              // bytes of gzip one device may put
  const TEXT_MAX = 400 * 1024;         // the most the bridge takes in one message
  const PER_MIN = 6, PER_HOUR = 240;   // puts, per profile: a bug in a page can't use Chrome's 120 a minute up
  const HEAD_F = 1;                    // the head's format; a higher one is from a newer Helper

  // Chrome's quota errors, by kind. kQuotaBytes is a prefix of kQuotaBytesPerItem, so PerItem goes first.
  function errOf(e) {
    const m = String(e && e.message || e);
    if (m.includes('kQuotaBytesPerItem')) return 'item';
    if (m.includes('kQuotaBytes') || m.includes('kMaxItems')) return 'full';
    if (m.includes('MAX_WRITE_OPERATIONS_PER')) return 'busy';
    return 'other';
  }

  // IT's settings, with their defaults.
  function policyOf(got) {
    const src = got && typeof got === 'object' ? got : {}, bool = (v, d) => (typeof v === 'boolean' ? v : d);
    return { boardInChrome: bool(src.boardInChrome, true), clearBoardInChrome: bool(src.clearBoardInChrome, false) };
  }

  const str = (v, n) => typeof v === 'string' && v.length <= n;
  const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;

  function make({ sync, local, now = () => Date.now(), policy = () => policyOf({}), limits = {} }) {
    const perMin = limits.min || PER_MIN, perHour = limits.hour || PER_HOUR;   // (the board's tests use more)
    const queue = new Map();   // per device key: puts never interleave
    const allOurs = async () => Object.keys(await sync.get(null)).filter(F.ours);
    const bytesOf = async () => (typeof sync.getBytesInUse === 'function' ? sync.getBytesInUse(null) : 0);
    const quota = () => sync.QUOTA_BYTES || 102400;

    async function budget() {
      const t = now(), got = (await local.get('budget')).budget;
      const was = Array.isArray(got) ? got.filter(x => typeof x === 'number' && t - x < 3600e3 && t - x >= 0) : [];
      if (was.filter(x => t - x < 60e3).length >= perMin || was.length >= perHour) return 0;
      was.push(t);
      await local.set({ budget: was });
      return t;
    }
    // A put Chrome refused gives its place back, so refusals can't lock out the next good write.
    async function unspend(t) {
      const got = (await local.get('budget')).budget;
      if (!Array.isArray(got)) return;
      const i = got.lastIndexOf(t);
      if (i >= 0) { got.splice(i, 1); await local.set({ budget: got }); }
    }
    const paused = () => { const p = policy(); return !p.boardInChrome || p.clearBoardInChrome; };
    // A device's items: its head, chunks, and any panel map that names it.
    async function itemsOf(dev, all) {
      all = all || await sync.get(null);
      return Object.keys(all).filter(k => { const p = F.parse(k); return p && ((p.dev === dev && (p.kind === 'head' || p.kind === 'chunk')) || (p.kind === 'map' && all[k] && all[k].id === dev)); });
    }

    const ops = {
      async hello() {
        const all = await sync.get([F.key.off]);
        return { chrome: paused() ? 'paused' : 'on', cleared: !!policy().clearBoardInChrome, off: all[F.key.off] || null, bytes: await bytesOf(), quota: quota() };
      },
      async list() {
        const all = await sync.get(null), heads = {}, maps = {};
        for (const [k, v] of Object.entries(all)) {
          const p = F.parse(k);
          if (!p) continue;
          if (p.kind === 'head' && v && typeof v === 'object') heads[p.dev] = v;
          if (p.kind === 'map' && v && typeof v === 'object') maps[p.pid] = v;
        }
        return { b: all[F.key.board] || null, off: all[F.key.off] || null, heads, maps, bytes: await bytesOf() };
      },
      async get(m) {
        if (!F.DEV_RE.test(m.dev || '')) return { bad: true };
        const hk = F.key.head(m.dev), head = (await sync.get(hk))[hk];
        if (!head || typeof head !== 'object') return { missing: true };
        if (num(head.f) && head.f > HEAD_F) return { newer: true };
        const c = Math.floor(head.c);
        if (!(c >= 1 && c <= 40)) return { arriving: true };
        const keys = Array.from({ length: c }, (_, i) => F.key.chunk(m.dev, i)), got = await sync.get(keys);
        if (keys.some(k => typeof got[k] !== 'string')) return { arriving: true };
        let bytes;
        try { bytes = F.unb64(keys.map(k => got[k]).join('')); } catch (e) { return { arriving: true }; }
        if (await F.hash(bytes) !== head.k) return { arriving: true };
        try { return { text: await F.gunzip(bytes) }; } catch (e) { return { arriving: true }; }
      },
      async put(m) {
        if (!F.DEV_RE.test(m.dev || '') || !str(m.gz, TEXT_MAX) || !str(m.n, 200) || !num(m.s) || !num(m.seq) || !num(m.at) || !F.ID_RE.test(m.b || '') || (m.pid != null && !F.PID_RE.test(m.pid))) return { bad: true };
        let bytes;
        try { bytes = F.unb64(m.gz); } catch (e) { return { bad: true }; }
        if (bytes.length > FILE_MAX) return { big: true, gz: bytes.length };
        const prev = queue.get(m.dev) || Promise.resolve();
        const run = prev.catch(() => {}).then(async () => {
          if ((await sync.get(F.key.off))[F.key.off]) return { off: true };
          const spent = await budget();
          if (!spent) return { busy: true };
          const chunks = F.cut(m.gz), t = now();
          const head = { f: HEAD_F, n: m.n, s: m.s, t, c: chunks.length, k: await F.hash(bytes), gz: bytes.length, seq: m.seq, at: m.at, b: m.b };
          const hk = F.key.head(m.dev), was = (await sync.get(hk))[hk], items = { [hk]: head };
          chunks.forEach((c, i) => { items[F.key.chunk(m.dev, i)] = c; });
          if (m.pid) items[F.key.map(m.pid)] = { id: m.dev, at: t };
          try { await sync.set(items); }
          catch (e) {
            await unspend(spent);
            const kind = errOf(e);
            if (kind === 'busy') return { busy: true };
            if (kind === 'full') {
              const used = await bytesOf();
              let mine = 0;
              for (const k of await itemsOf(m.dev)) mine += F.size(k, (await sync.get(k))[k]);
              let add = 0;
              for (const [k, v] of Object.entries(items)) add += F.size(k, v);
              return { full: true, bytes: used, need: Math.max(1, used - mine + add - quota()) };
            }
            return { error: kind };
          }
          // In place: the chunks past the new count go. (Removes aren't throttled.)
          const old = was && Math.floor(was.c) > chunks.length ? Math.min(40, Math.floor(was.c)) : 0;
          if (old) await sync.remove(Array.from({ length: old - chunks.length }, (_, i) => F.key.chunk(m.dev, chunks.length + i)));
          return { ok: true, bytes: await bytesOf(), gz: bytes.length };
        });
        queue.set(m.dev, run);
        return run;
      },
      async drop(m) {
        if (!Array.isArray(m.devs) || !m.devs.length || m.devs.some(d => !F.DEV_RE.test(d || ''))) return { bad: true };
        const all = await sync.get(null), gone = [];
        for (const d of m.devs) gone.push(...await itemsOf(d, all));
        if (gone.length) await sync.remove(gone);
        return { ok: true };
      },
      async board(m) {
        if (!F.ID_RE.test(m.board || '') || (m.name != null && !str(m.name, 200)) || (m.by != null && !F.DEV_RE.test(m.by))) return { bad: true };
        try { await sync.set({ [F.key.board]: { v: 1, id: m.board, name: m.name || null, at: now(), by: m.by || '' } }); }
        catch (e) { const k = errOf(e); return k === 'busy' ? { busy: true } : k === 'full' ? { full: true, bytes: await bytesOf(), need: 1 } : { error: k }; }
        return { ok: true };
      },
      async mine(m) {
        if (!F.DEV_RE.test(m.dev || '') || (m.pid != null && !F.PID_RE.test(m.pid))) return { bad: true };
        const gone = await itemsOf(m.dev);
        if (gone.length) await sync.remove(gone);
        return { ok: true };
      },
      async off(m) {
        if (m.by != null && !F.DEV_RE.test(m.by)) return { bad: true };
        // The mark first, so no device writes back; then everything else. A mark refused for room goes again once the
        // rest is gone. With no mark, other devices would write the board back, so the answer isn't ok.
        const mark = async () => { try { await sync.set({ [F.key.off]: { at: now(), by: m.by || '' } }); return ''; } catch (e) { return errOf(e); } };
        let err = await mark();
        const gone = (await allOurs()).filter(k => k !== F.key.off);
        if (gone.length) await sync.remove(gone);
        if (err) err = await mark();
        return err ? (err === 'busy' ? { busy: true } : { error: err }) : { ok: true };
      },
      async on() {
        await sync.remove(F.key.off);
        return { ok: true };
      }
    };

    async function run(op, m) {
      if (!Object.prototype.hasOwnProperty.call(ops, op)) return { bad: true };
      if (op !== 'hello' && paused()) return { paused: true };
      return ops[op](m && typeof m === 'object' ? m : {});
    }
    // IT's clearBoardInChrome: every b21. item goes, once on this device. Set to false and back to true, it clears again.
    async function clearOnce() {
      const done = !!(await local.get('cleared')).cleared;
      if (!policy().clearBoardInChrome) { if (done) await local.remove('cleared'); return false; }
      if (done) return false;
      const gone = await allOurs();
      if (gone.length) await sync.remove(gone);
      await local.set({ cleared: now() });
      return true;
    }
    // Turned off: a device that hadn't heard it yet may still write. Whatever arrives while b21.off is here goes, so
    // nothing waits in Chrome for its own device to open 21Board. (background.js runs this at each change and at start.)
    async function sweep() {
      const all = await sync.get(null);
      if (!all[F.key.off]) return false;
      const gone = Object.keys(all).filter(k => F.ours(k) && k !== F.key.off);
      if (gone.length) await sync.remove(gone);
      return gone.length > 0;
    }
    return { run, clearOnce, sweep, ops };
  }

  // Chrome Sync has one store for the whole Helper. A second 21Board (keep, from origin.js) has a copy of its own there,
  // under that name, so a board for trying things never mixes with a real one. The first one's keys stay as they are.
  function area(a, keep) {
    if (!keep) return a;
    const to = k => (typeof k === 'string' ? keep + k : Array.isArray(k) ? k.map(to) : k);
    const own = all => Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(keep)).map(([k, v]) => [k.slice(keep.length), v]));
    return {
      get QUOTA_BYTES() { return a.QUOTA_BYTES; },
      get: async k => own(await a.get(to(k))),
      set: items => a.set(Object.fromEntries(Object.entries(items).map(([k, v]) => [keep + k, v]))),
      remove: k => a.remove(to(k)),
      getBytesInUse: () => (typeof a.getBytesInUse === 'function' ? a.getBytesInUse(null) : 0)   // (all of it: they share the room)
    };
  }

  const api = { make, area, policyOf, errOf, FILE_MAX, TEXT_MAX, PER_MIN, PER_HOUR, HEAD_F };
  root.B21Store = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
