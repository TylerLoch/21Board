// N1. format.js: chunks of 8,100, the base64 round trip, the hash, and the key shapes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const F = require('../chrome/format.js');

test('chunks are at most 8,100 characters, and a chunk with its key fits in one item', () => {
  const s = 'A'.repeat(8100 * 3 + 17);
  const c = F.cut(s);
  assert.equal(c.length, 4);
  assert.ok(c.every(x => x.length <= 8100));
  assert.equal(c.join(''), s);
  // Chrome counts key plus JSON value: 8,192 at most.
  assert.ok(F.size(F.key.chunk('abcdefghijkl', 99), c[0]) <= 8192);
  assert.equal(F.size('b21.c.aaaaaaaaaaaa.0', 'A'.repeat(8100)), 8122);
});

test('gzip and base64 round trip, in any language', async () => {
  const text = JSON.stringify({ format: '21board', pages: [{ name: 'Математика', notes: 'Hola, ¿qué tal? Привіт' }] }).repeat(20);
  const gz = await F.gzip(text);
  assert.ok(gz.length < Buffer.byteLength(text));
  const back = await F.gunzip(F.unb64(F.b64(gz)));
  assert.equal(back, text);
});

test('the hash is the first 16 hex of SHA-256', async () => {
  const h = await F.hash(new TextEncoder().encode('abc'));
  assert.equal(h, 'ba7816bf8f01cfea');
});

test('key shapes', () => {
  assert.deepEqual(F.parse('b21.b'), { kind: 'board' });
  assert.deepEqual(F.parse('b21.off'), { kind: 'off' });
  assert.deepEqual(F.parse('b21.h.abc123def456'), { kind: 'head', dev: 'abc123def456' });
  assert.deepEqual(F.parse('b21.c.abc123def456.3'), { kind: 'chunk', dev: 'abc123def456', i: 3 });
  assert.deepEqual(F.parse('b21.p.0123456789abcdef'), { kind: 'map', pid: '0123456789abcdef' });
  assert.deepEqual(F.parse('b21.ping.abcd1234'), { kind: 'ping', rid: 'abcd1234' });
  for (const bad of ['b21.h.short', 'b21.h.ABCDEFGHIJKL', 'b21.c.abc123def456.x', 'other', 'b21.p.xyz', 'b21.h.abc123def4567']) assert.equal(F.parse(bad), null, bad);
  assert.equal(F.ours('b21.h.abc123def456'), true);
  assert.equal(F.ours('theme'), false);
});
