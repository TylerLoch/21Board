// 21Board Helper, Board in Chrome: the shapes of what it keeps in Chrome Sync. Shared by store.js, background.js, the
// status page, and the tests in Node. No chrome.* calls here.
//
// Keys, all under "b21.":
//   b21.b              the board in Chrome: { v: 1, id, name, at, by }
//   b21.off            while the teacher has it off: { at, by }
//   b21.h.<dev>        a device file's head: { f: 1, n, s, t, c, k, gz, seq, at, b }
//   b21.c.<dev>.<i>    chunk i of its gzip, in base64, at most CHUNK characters
//   b21.p.<pid>        a panel's device key: { id, at }
//   b21.ping.<rid>     status.html's ping: { at, n }
// <dev> is 21Board's 12-character device key. Chrome counts an item as its key plus its value's JSON, at most 8,192
// bytes, so a chunk of 8,100 characters fits with its key and quotes.
(function (root) {
  'use strict';
  const CHUNK = 8100;
  const DEV_RE = /^[0-9a-z]{12}$/, PID_RE = /^[0-9a-f]{16}$/, RID_RE = /^[0-9a-z]{8,16}$/, ID_RE = /^[0-9a-z]{6,40}$/;
  const key = {
    board: 'b21.b', off: 'b21.off',
    head: d => 'b21.h.' + d, chunk: (d, i) => 'b21.c.' + d + '.' + i, map: p => 'b21.p.' + p, ping: r => 'b21.ping.' + r
  };
  // What a key is, or null for a key that isn't Board in Chrome's.
  function parse(k) {
    if (k === key.board) return { kind: 'board' };
    if (k === key.off) return { kind: 'off' };
    let m = /^b21\.h\.([0-9a-z]{12})$/.exec(k);
    if (m) return { kind: 'head', dev: m[1] };
    m = /^b21\.c\.([0-9a-z]{12})\.(\d{1,3})$/.exec(k);
    if (m) return { kind: 'chunk', dev: m[1], i: +m[2] };
    m = /^b21\.p\.([0-9a-f]{16})$/.exec(k);
    if (m) return { kind: 'map', pid: m[1] };
    m = /^b21\.ping\.([0-9a-z]{8,16})$/.exec(k);
    if (m) return { kind: 'ping', rid: m[1] };
    return null;
  }
  const ours = k => typeof k === 'string' && k.startsWith('b21.');

  async function pipe(bytes, stream) {
    const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await out.arrayBuffer());
  }
  const gzip = text => pipe(new TextEncoder().encode(String(text)), new CompressionStream('gzip'));
  const gunzip = async bytes => new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip')));

  function b64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function unb64(str) {
    const s = atob(String(str)), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  // A base64 text in chunks of at most CHUNK characters.
  function cut(str) {
    const out = [];
    for (let i = 0; i < str.length; i += CHUNK) out.push(str.slice(i, i + CHUNK));
    return out.length ? out : [''];
  }
  // The first 16 hex characters of the SHA-256 of the bytes.
  async function hash(bytes) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(d.slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
  }
  // What Chrome counts for one item: its key and its value's JSON, in UTF-8.
  const size = (k, v) => new TextEncoder().encode(k).length + new TextEncoder().encode(JSON.stringify(v)).length;

  const api = { CHUNK, DEV_RE, PID_RE, RID_RE, ID_RE, key, parse, ours, gzip, gunzip, b64, unb64, cut, hash, size };
  root.B21F = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
