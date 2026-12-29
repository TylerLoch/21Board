// N2 and N5. store.js against a fake chrome.storage that counts as Chrome does: the budget, put and get, in-place
// writes, arriving, newer, big, full, busy, mine, drop, off, on, IT's switches, and the test policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const F = require('../chrome/format.js');
const S = require('../chrome/store.js');
const { FakeArea } = require('./fake-storage.js');

const A = 'aaaaaaaaaaaa', B = 'bbbbbbbbbbbb';
function setup(opts = {}) {
  let t = opts.t || 1_800_000_000_000;
  const clock = { now: () => t, add: ms => { t += ms; } };
  const sync = new FakeArea({ now: clock.now }), local = new FakeArea({ name: 'local', now: clock.now, quota: false, throttle: false });
  let pol = Object.assign({}, opts.policy);
  const st = S.make({ sync, local, now: clock.now, policy: () => S.policyOf(pol) });
  return { st, sync, local, clock, setPolicy: p => { pol = p; } };
}
// A device file as 21Board would send it: gzipped in the page, base64.
async function file(text, extra = {}) {
  const gz = await F.gzip(text);
  return Object.assign({ dev: A, n: `21Board (laptop) [${A.slice(0, 4)}].21board`, s: Buffer.byteLength(text), gz: F.b64(gz), seq: 1, at: 1, b: 'board1abc' }, extra);
}
// Text that gzips to about n bytes (random letters barely compress).
function noisy(n, seed = 1) {
  let x = seed | 0 || 1, s = '';
  while (s.length < n * 1.3) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; s += String.fromCharCode(33 + ((x >>> 0) % 90)); }
  return s;
}

test('put then get gives the same text back, with a head and chunks', async () => {
  const { st, sync } = setup();
  const text = JSON.stringify({ format: '21board', notes: noisy(12000) });
  const r = await st.run('put', await file(text));
  assert.equal(r.ok, true);
  const head = (await sync.get(F.key.head(A)))[F.key.head(A)];
  assert.equal(head.f, 1);
  assert.equal(head.b, 'board1abc');
  assert.ok(head.c >= 2, 'chunks: ' + head.c);
  assert.equal((await st.run('get', { dev: A })).text, text);
  const l = await st.run('list', {});
  assert.deepEqual(Object.keys(l.heads), [A]);
  assert.ok(l.bytes > 12000);
});

test('in place: a smaller write removes the chunks past its count', async () => {
  const { st, sync } = setup();
  await st.run('put', await file(noisy(15000)));
  const before = Object.keys(await sync.get(null)).filter(k => k.startsWith('b21.c.'));
  await st.run('put', await file('small', { seq: 2 }));
  const after = Object.keys(await sync.get(null)).filter(k => k.startsWith('b21.c.'));
  assert.ok(before.length >= 2);
  assert.deepEqual(after, [F.key.chunk(A, 0)]);
  assert.equal((await st.run('get', { dev: A })).text, 'small');
});

test('arriving: a missing chunk or a wrong hash; newer; missing', async () => {
  const { st, sync } = setup();
  await st.run('put', await file(noisy(15000)));
  await sync.remove(F.key.chunk(A, 1));
  assert.deepEqual(await st.run('get', { dev: A }), { arriving: true });
  await st.run('put', await file('hello', { seq: 2 }));
  sync.force({ [F.key.chunk(A, 0)]: F.b64(await F.gzip('other')) });
  assert.deepEqual(await st.run('get', { dev: A }), { arriving: true });
  sync.force({ [F.key.head(A)]: Object.assign((await sync.get(F.key.head(A)))[F.key.head(A)], { f: 2 }) });
  assert.deepEqual(await st.run('get', { dev: A }), { newer: true });
  assert.deepEqual(await st.run('get', { dev: B }), { missing: true });
});

test('big: a file over 20,000 bytes of gzip is never put', async () => {
  const { st, sync } = setup();
  const r = await st.run('put', await file(noisy(26000)));
  assert.equal(r.big, true);
  assert.ok(r.gz > 20000);
  assert.equal(Object.keys(await sync.get(null)).length, 0);
});

test('the budget: 6 puts a minute, 240 an hour', async () => {
  const { st, clock } = setup();
  const f = await file('x');
  for (let i = 0; i < 6; i++) assert.equal((await st.run('put', Object.assign({}, f, { seq: i + 1 }))).ok, true, 'put ' + i);
  assert.deepEqual(await st.run('put', f), { busy: true });
  clock.add(61e3);
  assert.equal((await st.run('put', f)).ok, true);
  // 240 an hour: one put every 11 s stays under 6 a minute, and the hour's 241st is refused.
  const { st: st2, clock: c2 } = setup();
  let n = 0, refused = 0;
  for (let i = 0; i < 300; i++) { const r = await st2.run('put', f); if (r.ok) n++; else if (r.busy) refused++; c2.add(11e3); if (i === 299) break; }
  assert.ok(refused > 0, 'some refused');
  const { st: st3, clock: c3 } = setup();
  let m = 0;
  for (let t = 0; t < 3590e3; t += 11e3) { if ((await st3.run('put', f)).ok) m++; c3.add(11e3); }
  assert.equal(m, 240);
});

test('full: Chrome refuses for space, and its errors map by kind, PerItem first', async () => {
  assert.equal(S.errOf(new Error('Resource::kQuotaBytesPerItem quota exceeded')), 'item');
  assert.equal(S.errOf(new Error('Resource::kQuotaBytes quota exceeded')), 'full');
  assert.equal(S.errOf(new Error('Resource::kMaxItems quota exceeded')), 'full');
  assert.equal(S.errOf(new Error('This request exceeds the MAX_WRITE_OPERATIONS_PER_MINUTE quota.')), 'busy');
  assert.equal(S.errOf(new Error('This request exceeds the MAX_WRITE_OPERATIONS_PER_HOUR quota.')), 'busy');
  const { st, sync } = setup();
  const filler = {};
  for (let i = 0; i < 12; i++) filler['b21.c.cccccccccccc.' + i] = 'y'.repeat(8000);
  sync.force(filler);
  const r = await st.run('put', await file(noisy(9000)));
  assert.equal(r.full, true);
  assert.ok(r.bytes > 90000 && r.need > 0, JSON.stringify(r));
});

test('busy: Chrome\'s own write limit', async () => {
  const { st, sync } = setup();
  for (let i = 0; i < 120; i++) await sync.set({ ['z' + i]: i });
  const r = await st.run('put', await file('x'));
  assert.deepEqual(r, { busy: true });
});

test('mine removes every item a device wrote; drop removes other devices\' files', async () => {
  const { st, sync } = setup();
  await st.run('put', await file(noisy(9000), { pid: '0123456789abcdef' }));
  await st.run('put', await file('b', { dev: B, n: '21Board (smartboard) [bbbb].21board' }));
  assert.ok(Object.keys(await sync.get(null)).includes('b21.p.0123456789abcdef'));
  await st.run('mine', { dev: A, pid: '0123456789abcdef' });
  assert.deepEqual(Object.keys(await sync.get(null)).sort(), [F.key.chunk(B, 0), F.key.head(B)].sort());
  await st.run('drop', { devs: [B] });
  assert.deepEqual(Object.keys(await sync.get(null)), []);
});

test('board, off, and on', async () => {
  const { st, sync, clock } = setup();
  assert.equal((await st.run('board', { board: 'board1abc', name: null, by: A })).ok, true);
  assert.equal((await st.run('list', {})).b.id, 'board1abc');
  await st.run('put', await file('x'));
  await sync.set({ other: 1 });   // (not Board in Chrome's: left alone)
  assert.equal((await st.run('off', { by: A })).ok, true);
  assert.deepEqual(Object.keys(await sync.get(null)).sort(), ['b21.off', 'other']);
  assert.deepEqual(await st.run('put', await file('y')), { off: true });
  assert.equal((await st.run('list', {})).off.by, A);
  clock.add(1000);
  assert.equal((await st.run('on', {})).ok, true);
  assert.deepEqual(Object.keys(await sync.get(null)), ['other']);
});

test('off still empties the store past Chrome\'s minute limit (removes aren\'t throttled)', async () => {
  const { st, sync } = setup();
  await st.run('put', await file(noisy(15000)));
  for (let i = 0; i < 119; i++) await sync.set({ ['z' + i]: i });
  const r = await st.run('off', { by: A });
  const left = Object.keys(await sync.get(null)).filter(k => k.startsWith('b21.') && k !== 'b21.off');
  assert.deepEqual(left, []);
  // (b21.off itself is a set: past the limit it is refused, and the items are gone all the same. With no mark, the
  // answer isn't ok, so the board says to try again: review finding 4.)
  assert.deepEqual(r, { busy: true });
});

test('the bridge refuses wrong shapes and keys outside b21.', async () => {
  const { st, sync } = setup();
  assert.ok((await st.run('put', await file('x', { dev: 'NOT-A-KEY' }))).bad);
  assert.ok((await st.run('put', await file('x', { gz: 12 }))).bad);
  assert.ok((await st.run('put', await file('x', { gz: 'A'.repeat(400 * 1024 + 4) }))).bad);
  assert.ok((await st.run('get', { dev: '../x' })).bad);
  assert.ok((await st.run('drop', { devs: ['theme'] })).bad);
  assert.ok((await st.run('board', { board: 'a b' })).bad);
  assert.ok((await st.run('nosuch', {})).bad);
  assert.deepEqual(Object.keys(await sync.get(null)), []);
});

test('boardInChrome false pauses every op but hello, and deletes nothing', async () => {
  const { st, sync, setPolicy } = setup();
  await st.run('put', await file('x'));
  setPolicy({ boardInChrome: false });
  for (const op of ['list', 'get', 'put', 'drop', 'board', 'mine', 'off', 'on']) assert.deepEqual(await st.run(op, await file('x')), { paused: true }, op);
  assert.equal((await st.run('hello', {})).chrome, 'paused');
  assert.ok(Object.keys(await sync.get(null)).length === 2);
  setPolicy({});
  assert.equal((await st.run('get', { dev: A })).text, 'x');
});

test('clearBoardInChrome deletes every b21. item once on each device', async () => {
  const { st, sync, setPolicy } = setup();
  await st.run('put', await file('x'));
  await sync.set({ other: 1 });
  setPolicy({ clearBoardInChrome: true });
  assert.equal(await st.clearOnce(), true);
  assert.deepEqual(Object.keys(await sync.get(null)), ['other']);
  sync.force({ 'b21.b': { v: 1, id: 'board1abc' } });   // (arrives later from a device that didn't clear yet)
  assert.equal(await st.clearOnce(), false, 'once');
  assert.ok(Object.keys(await sync.get(null)).includes('b21.b'));
  setPolicy({});
  await st.clearOnce();
  setPolicy({ clearBoardInChrome: true });
  assert.equal(await st.clearOnce(), true, 'set again after it was off: clears again');
});

test('review 1: while clearBoardInChrome is true, nothing is written back, and hello says paused', async () => {
  const { st, sync, setPolicy } = setup();
  await st.run('board', { board: 'board1abc', by: A });
  await st.run('put', await file('the board'));
  setPolicy({ clearBoardInChrome: true });
  assert.equal(await st.clearOnce(), true);
  for (const op of ['list', 'get', 'put', 'drop', 'board', 'mine', 'off', 'on']) assert.deepEqual(await st.run(op, op === 'board' ? { board: 'board1abc', by: A } : await file('the board', { seq: 2 })), { paused: true }, op);
  assert.equal((await st.run('hello', {})).chrome, 'paused');
  assert.equal((await st.run('hello', {})).cleared, true, 'and says why, so About doesn’t claim a copy');
  assert.deepEqual(Object.keys(await sync.get(null)).filter(F.ours), []);
  setPolicy({});
  assert.equal((await st.run('put', await file('the board', { seq: 3 }))).ok, true, 'the switch off: writes again');
});

test('review 3: sweep removes what arrives after Turn off, and nothing while it is on', async () => {
  const a = setup(), b = setup();
  await a.st.run('put', await file('from A'));
  await b.st.run('put', await file('from B', { dev: B, n: '21Board (panel) [bbbb].21board' }));
  a.sync.force(await b.sync.get(null));
  assert.equal(await a.st.sweep(), false, 'on: nothing swept');
  assert.equal(Object.keys((await a.st.run('list', {})).heads).length, 2);
  assert.equal((await a.st.run('off', { by: A })).ok, true);
  const late = await b.st.run('put', await file('from B, later', { dev: B, n: '21Board (panel) [bbbb].21board', seq: 2 }));
  assert.equal(late.ok, true, '(B had not heard Turn off yet)');
  const bs = await b.sync.get(null);
  a.sync.force(Object.fromEntries(Object.entries(bs).filter(([k]) => k.startsWith('b21.h.' + B) || k.startsWith('b21.c.' + B) || k === 'b21.b')));
  assert.equal(await a.st.sweep(), true);
  assert.deepEqual(Object.keys(await a.sync.get(null)).filter(F.ours), ['b21.off']);
});

test('review 4: Turn off on a full Chrome Sync still leaves its mark, or says it could not', async () => {
  let t = 1_800_000_000_000;
  const now = () => t;
  const sync = new FakeArea({ now }), local = new FakeArea({ name: 'local', now, quota: false, throttle: false });
  const st = S.make({ sync, local, now, policy: () => S.policyOf({}), limits: { min: 1000, hour: 100000 } });
  const C = 'cccccccccccc', D = 'dddddddddddd';
  for (const [i, d] of [A, B, C, D].entries()) await st.run('put', await file(noisy(15500, i + 1), { dev: d, n: `21Board (laptop) [${d.slice(0, 4)}].21board` }));
  const k = 'b21.ping.padpadpad';
  sync.force({ [k]: 'x'.repeat(Math.max(0, 102400 - sync.bytes() - k.length - 2 - 20)) });
  const off = await st.run('off', { by: A });
  assert.equal(off.ok, true, JSON.stringify(off));
  assert.ok((await sync.get(F.key.off))[F.key.off], 'the mark is there');
  assert.deepEqual(await st.run('put', await file('hello', { dev: B, n: '21Board (laptop) [bbbb].21board', seq: 5 })), { off: true });
  // Past Chrome's write limit even after the room is made: not ok, so the board says to try again.
  const s2 = new FakeArea({ now }), st2 = S.make({ sync: s2, local: new FakeArea({ name: 'local', now, quota: false, throttle: false }), now, policy: () => S.policyOf({}) });
  await st2.run('put', await file('x'));
  for (let i = 0; i < 119; i++) await s2.set({ ['z' + i]: i });
  const r2 = await st2.run('off', { by: A });
  assert.notEqual(r2.ok, true, 'no mark, no ok: ' + JSON.stringify(r2));
});

test('review 8: a refused write gives its place in the budget back', async () => {
  let t = 1_800_000_000_000;
  const now = () => t;
  const sync = new FakeArea({ now, limits: { QUOTA_BYTES: 3000 } }), local = new FakeArea({ name: 'local', now, quota: false, throttle: false });
  const st = S.make({ sync, local, now, policy: () => S.policyOf({}) });
  for (let i = 0; i < 6; i++) assert.equal((await st.run('put', await file(noisy(4000, i + 1)))).full, true, 'full ' + i);
  assert.equal((await st.run('put', await file('tiny'))).ok, true);
});

test('N5: IT’s settings, and their defaults', () => {
  assert.deepEqual(S.policyOf({}), { boardInChrome: true, clearBoardInChrome: false });
  assert.deepEqual(S.policyOf(undefined), S.policyOf({}));
  assert.deepEqual(S.policyOf({ boardInChrome: false, clearBoardInChrome: 'yes', on: false }), { boardInChrome: false, clearBoardInChrome: false });
});

test('two addresses keep two copies in one Chrome Sync, and neither sees, clears, or turns off the other’s', async () => {
  const { sync, local, clock } = setup(), KEEP = 'try.example:';
  const st = keep => S.make({ sync: S.area(sync, keep), local: S.area(local, keep), now: clock.now, policy: () => S.policyOf({}) });
  const one = st(''), two = st(KEEP);
  assert.equal((await one.run('put', await file('the real board'))).ok, true);
  assert.equal((await two.run('put', await file('a board for trying things ' + noisy(12000)))).ok, true);
  assert.equal((await one.run('get', { dev: A })).text, 'the real board');
  assert.match((await two.run('get', { dev: A })).text, /^a board for trying/);
  assert.equal((await one.run('list')).heads[A].b, 'board1abc');
  await two.run('put', await file('another', { dev: B }));
  assert.deepEqual([Object.keys((await one.run('list')).heads), Object.keys((await two.run('list')).heads).sort()], [[A], [A, B]]);
  assert.equal((await two.run('off', { by: A })).ok, true);
  assert.deepEqual([(await two.run('list')).off !== null, (await one.run('list')).off], [true, null]);
  assert.equal((await one.run('get', { dev: A })).text, 'the real board');
  assert.deepEqual(Object.keys(await sync.get(null)).filter(k => k.startsWith(KEEP)), [KEEP + 'b21.off'], 'every other item of the second one’s went');
  await one.run('mine', { dev: A });
  assert.deepEqual(Object.keys(await sync.get(null)), [KEEP + 'b21.off']);
  assert.deepEqual(Object.keys(await local.get(null)).sort(), ['budget', KEEP + 'budget']);
});
