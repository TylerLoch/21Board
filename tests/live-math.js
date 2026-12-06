/*
 * 21Board — Node test of Live sync's pairing math (board.js section 13f), no browser:  node tests/live-math.js
 *
 * Loads the "// #region Live sync pairing math" region of board.js into a vm, then checks:
 *   1. SPAKE2 (RFC 9382, P256-SHA256-HKDF-HMAC) against every test vector in its Appendix B: pA, pB, K, TT, Ke, KcA,
 *      KcB, and both confirmations. M and N are RFC 9382 section 6's points, copied with the vectors.
 *   2. A point off the curve, the point at infinity, and a point of the wrong length are refused.
 *   3. Two runs with different passwords, or different fingerprints in the identities, never agree.
 *   4. The code: 8 characters from matchWSS's alphabet, the first group as long as the server says, spaces and case
 *      ignored, other characters dropped, and the second group evenly spread (a chi-square over 100,000 characters).
 *   5. Chunks: id and index round-trip; a chunk out of order, from another transfer, or past the size is refused.
 *   6. gzip both ways, and a gzip bomb stopped at the limit without filling memory.
 *   7. DTLS fingerprints read from an SDP at media or session level, in any case.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), nodeCrypto = require('crypto');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'board.js'), 'utf8');
let passes = 0, fails = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('  ✗ FAIL ' + msg); } if (cond && process.argv.includes('--verbose')) console.log('  ✓ ' + msg); };

const start = SRC.indexOf('// #region Live sync pairing math'), end = SRC.indexOf('// #endregion', start);
if (start < 0 || end < 0) { ok(false, 'board.js has a "// #region Live sync pairing math" region'); console.log(`\n${passes} passed, ${fails} failed`); process.exit(1); }
const ctx = { crypto: nodeCrypto.webcrypto, btoa, atob, TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, Uint8Array, DataView, BigInt, Math, console };
vm.createContext(ctx);
vm.runInContext(SRC.slice(start, end) + '\nthis.LiveMath = LiveMath;', ctx, { filename: 'board.js (Live sync pairing math)' });
const L = ctx.LiveMath;
const hex = u => Buffer.from(u).toString('hex'), unhex = s => Uint8Array.from(Buffer.from(s.replace(/\s+/g, ''), 'hex'));
const big = s => BigInt('0x' + s.replace(/\s+/g, ''));
const bytes = s => new TextEncoder().encode(s);

// RFC 9382 Appendix B, every vector, as printed (line breaks joined).
const V = [
  { A: 'server', B: 'client',
    w: '2ee57912099d31560b3a44b1184b9b4866e904c49d12ac5042c97dca461b1a5f', x: '43dd0fd7215bdcb482879fca3220c6a968e66d70b1356cac18bb26c84a78d729',
    pA: '04a56fa807caaa53a4d28dbb9853b9815c61a411118a6fe516a8798434751470f9010153ac33d0d5f2047ffdb1a3e42c9b4e6be662766e1eeb4116988ede5f912c',
    y: 'dcb60106f276b02606d8ef0a328c02e4b629f84f89786af5befb0bc75b6e66be',
    pB: '0406557e482bd03097ad0cbaa5df82115460d951e3451962f1eaf4367a420676d09857ccbc522686c83d1852abfa8ed6e4a1155cf8f1543ceca528afb591a1e0b7',
    K: '0412af7e89717850671913e6b469ace67bd90a4df8ce45c2af19010175e37eed69f75897996d539356e2fa6a406d528501f907e04d97515fbe83db277b715d3325',
    TT: '06000000000000007365727665720600000000000000636c69656e74410000000000000004a56fa807caaa53a4d28dbb9853b9815c61a411118a6fe516a8798434751470f9010153ac33d0d5f2047ffdb1a3e42c9b4e6be662766e1eeb4116988ede5f912c41000000000000000406557e482bd03097ad0cbaa5df82115460d951e3451962f1eaf4367a420676d09857ccbc522686c83d1852abfa8ed6e4a1155cf8f1543ceca528afb591a1e0b741000000000000000412af7e89717850671913e6b469ace67bd90a4df8ce45c2af19010175e37eed69f75897996d539356e2fa6a406d528501f907e04d97515fbe83db277b715d332520000000000000002ee57912099d31560b3a44b1184b9b4866e904c49d12ac5042c97dca461b1a5f',
    Ke: '0e0672dc86f8e45565d338b0540abe69', KcA: '00c12546835755c86d8c0db7851ae86f', KcB: 'a9fa3406c3b781b93d804485430ca27a',
    cA: '58ad4aa88e0b60d5061eb6b5dd93e80d9c4f00d127c65b3b35b1b5281fee38f0', cB: 'd3e2e547f1ae04f2dbdbf0fc4b79f8ecff2dff314b5d32fe9fcef2fb26dc459b' },
  { A: '', B: 'client',
    w: '0548d8729f730589e579b0475a582c1608138ddf7054b73b5381c7e883e2efae', x: '403abbe3b1b4b9ba17e3032849759d723939a27a27b9d921c500edde18ed654b',
    pA: '04a897b769e681c62ac1c2357319a3d363f610839c4477720d24cbe32f5fd85f44fb92ba966578c1b712be6962498834078262caa5b441ecfa9d4a9485720e918a',
    y: '903023b6598908936ea7c929bd761af6039577a9c3f9581064187c3049d87065',
    pB: '04e0f816fd1c35e22065d5556215c097e799390d16661c386e0ecc84593974a61b881a8c82327687d0501862970c64565560cb5671f696048050ca66ca5f8cc7fc',
    K: '048f83ec9f6e4f87cc6f9dc740bdc2769725f923364f01c84148c049a39a735ebda82eac03e00112fd6a5710682767cff5361f7e819e53d8d3c3a2922e0d837aa6',
    TT: '00000000000000000600000000000000636c69656e74410000000000000004a897b769e681c62ac1c2357319a3d363f610839c4477720d24cbe32f5fd85f44fb92ba966578c1b712be6962498834078262caa5b441ecfa9d4a9485720e918a410000000000000004e0f816fd1c35e22065d5556215c097e799390d16661c386e0ecc84593974a61b881a8c82327687d0501862970c64565560cb5671f696048050ca66ca5f8cc7fc4100000000000000048f83ec9f6e4f87cc6f9dc740bdc2769725f923364f01c84148c049a39a735ebda82eac03e00112fd6a5710682767cff5361f7e819e53d8d3c3a2922e0d837aa620000000000000000548d8729f730589e579b0475a582c1608138ddf7054b73b5381c7e883e2efae',
    Ke: '642f05c473c2cd79909f9a841e2f30a7', KcA: 'c6be376fc7cd1301fd0a13adf3e7bffd', KcB: 'b7243f4ae60440a49b3f8cab3c1fba07',
    cA: '47d29e6666af1b7dd450d571233085d7a9866e4d49d2645e2df975489521232b', cB: '3313c5cefc361d27fb16847a91c2a73b766ffa90a4839122a9b70a2f6bd1d6df' },
  { A: 'server', B: '',
    w: '626e0cdc7b14c9db3e52a0b1b3a768c98e37852d5db30febe0497b14eae8c254', x: '07adb3db6bc623d3399726bfdbfd3d15a58ea776ab8a308b00392621291f9633',
    pA: '04f88fb71c99bfffaea370966b7eb99cd4be0ff1a7d335caac4211c4afd855e2e15a873b298503ad8ba1d9cbb9a392d2ba309b48bfd7879aefd0f2cea6009763b0',
    y: 'b6a4fc8dbb629d4ba51d6f91ed1532cf87adec98f25dd153a75accafafedec16',
    pB: '040c269d6be017dccb15182ac6bfcd9e2a14de019dd587eaf4bdfd353f031101e7cca177f8eb362a6e83e7d5e729c0732e1b528879c086f39ba0f31a9661bd34db',
    K: '0445ee233b8ecb51ebd6e7da3f307e88a1616bae2166121221fdc0dadb986afaf3ec8a988dc9c626fa3b99f58a7ca7c9b844bb3e8dd9554aafc5b53813504c1cbe',
    TT: '06000000000000007365727665720000000000000000410000000000000004f88fb71c99bfffaea370966b7eb99cd4be0ff1a7d335caac4211c4afd855e2e15a873b298503ad8ba1d9cbb9a392d2ba309b48bfd7879aefd0f2cea6009763b0410000000000000004' + '0c269d6be017dccb15182ac6bfcd9e2a14de019dd587eaf4bdfd353f031101e7cca177f8eb362a6e83e7d5e729c0732e1b528879c086f39ba0f31a9661bd34db4100000000000000' + '0445ee233b8ecb51ebd6e7da3f307e88a1616bae2166121221fdc0dadb986afaf3ec8a988dc9c626fa3b99f58a7ca7c9b844bb3e8dd9554aafc5b53813504c1cbe2000000000000000626e0cdc7b14c9db3e52a0b1b3a768c98e37852d5db30febe0497b14eae8c254',
    Ke: '005184ff460da2ce59062c87733c299c', KcA: 'f3da53604f0aeecea5a33be7bddf6edf', KcB: '9e3f86848736f159bd92b6e107ec6799',
    cA: 'bc9f9bbe99f26d0b2260e6456e05a86196a3307ec6663a18bf6ac825736533b2', cB: 'c2370e1bf813b086dff0d834e74425a06e6390f48f5411900276dcccc5a297ec' },
  { A: '', B: '',
    w: '7bf46c454b4c1b25799527d896508afd5fc62ef4ec59db1efb49113063d70cca', x: '8cef65df64bb2d0f83540c53632de911b5b24b3eab6cc74a97609fd659e95473',
    pA: '04a65b367a3f613cf9f0654b1b28a1e3a8a40387956c8ba6063e8658563890f46ca1ef6a676598889fc28de2950ab8120b79a5ef1ea4c9f44bc98f585634b46d66',
    y: 'd7a66f64074a84652d8d623a92e20c9675c61cb5b4f6a0063e4648a2fdc02d53',
    pB: '04589f13218822710d98d8b2123a079041052d9941b9cf88c6617ddb2fcc0494662eea8ba6b64692dc318250030c6af045cb738bc81ba35b043c3dcb46adf6f58d',
    K: '041a3c03d51b452537ca2a1fea6110353c6d5ed483c4f0f86f4492ca3f378d40a994b4477f93c64d928edbbcd3e85a7c709b7ea73ee97986ce3d1438e135543772',
    TT: '00000000000000000000000000000000410000000000000004a65b367a3f613cf9f0654b1b28a1e3a8a40387956c8ba6063e8658563890f46ca1ef6a676598889fc28de2950ab8120b79a5ef1ea4c9f44bc98f585634b46d66410000000000000004589f13218822710d98d8b2123a079041052d9941b9cf88c6617ddb2fcc0494662eea8ba6b64692dc318250030c6af045cb738bc81ba35b043c3dcb46adf6f58d410000000000000004' + '1a3c03d51b452537ca2a1fea6110353c6d5ed483c4f0f86f4492ca3f378d40a994b4477f93c64d928edbbcd3e85a7c709b7ea73ee97986ce3d1438e13554377220000000000000007bf46c454b4c1b25799527d896508afd5fc62ef4ec59db1efb49113063d70cca',
    Ke: 'fc6374762ba5cf11f4b2caa08b2cd1b9', KcA: '5dbd2f477166b7fb6d61febbd77a5563', KcB: '7689b4654407a5faeffdc8f18359d8a3',
    cA: 'dfb4db8d48ae5a675963ea5e6c19d98d4ea028d8e898dad96ea19a80ade95dca', cB: 'd0f0609d1613138d354f7e95f19fb556bf52d751947241e8c7118df5ef0ae175' }
];

(async () => {
  // ---- 1. RFC 9382's vectors
  ok(hex(L.pointBytes(L.M, true)) === '02886e2f97ace46e55ba9dd7242579f2993b64e16ef3dcab95afd497333d8fa12f', 'M is RFC 9382 section 6’s point for P-256');
  ok(hex(L.pointBytes(L.N, true)) === '03d8bbd6c639c62937b04d997f38c3770719c629d7014d49a24b4f98baa1292b49', 'N is RFC 9382 section 6’s point for P-256');
  for (const [i, v] of V.entries()) {
    const tag = `vector ${i + 1} (A='${v.A}', B='${v.B}')`;
    const a = L.spakeStart('A', big(v.w), big(v.x)), b = L.spakeStart('B', big(v.w), big(v.y));
    ok(hex(a.p) === v.pA, `${tag}: pA`);
    ok(hex(b.p) === v.pB, `${tag}: pB`);
    const ra = await L.spakeFinish(a, b.p, bytes(v.A), bytes(v.B)), rb = await L.spakeFinish(b, a.p, bytes(v.A), bytes(v.B));
    ok(hex(ra.K) === v.K && hex(rb.K) === v.K, `${tag}: K, the same on both sides`);
    ok(hex(ra.TT) === v.TT.replace(/\s+/g, ''), `${tag}: the transcript TT`);
    ok(hex(ra.Ke) === v.Ke && hex(rb.Ke) === v.Ke, `${tag}: Ke`);
    ok(hex(ra.KcA) === v.KcA && hex(ra.KcB) === v.KcB, `${tag}: KcA and KcB`);
    ok(hex(ra.mine) === v.cA && hex(ra.theirs) === v.cB, `${tag}: A's confirmation, and the one it expects from B`);
    ok(hex(rb.mine) === v.cB && hex(rb.theirs) === v.cA, `${tag}: B's confirmation, and the one it expects from A`);
  }

  // ---- 2. bad points
  const good = L.spakeStart('B', 12345n).p;
  const offCurve = Uint8Array.from(good); offCurve[64] ^= 1;
  const infinity = new Uint8Array([0]);
  const short = good.slice(0, 64);
  const zeroes = new Uint8Array(65); zeroes[0] = 4;
  const a0 = L.spakeStart('A', 12345n);
  for (const [name, p] of [['a point off the curve', offCurve], ['the point at infinity', infinity], ['a point of the wrong length', short], ['all zeroes', zeroes], ['a point given compressed', L.pointBytes(L.N, true)]]) {
    let threw = false;
    try { await L.spakeFinish(a0, p, bytes('a'), bytes('b')); } catch (e) { threw = true; }
    ok(threw, `refused: ${name}`);
  }
  // pA - w*M = the point at infinity (pB chosen as w*N): refused, never K = infinity
  { let threw = false; try { await L.spakeFinish(a0, L.pointBytes(L.mul(12345n, L.N)), bytes('a'), bytes('b')); } catch (e) { threw = true; } ok(threw, 'refused: a point that makes K the point at infinity'); }

  // ---- 3. different passwords or fingerprints never agree; the same ones always do
  const run = async (wa, wb, ida, idb) => {
    const A = L.spakeStart('A', wa), B = L.spakeStart('B', wb);
    const ra = await L.spakeFinish(A, B.p, bytes(ida[0]), bytes(ida[1])), rb = await L.spakeFinish(B, A.p, bytes(idb[0]), bytes(idb[1]));
    return { keys: hex(ra.Ke) === hex(rb.Ke), macs: hex(ra.mine) === hex(rb.theirs) && hex(rb.mine) === hex(ra.theirs) };
  };
  const w1 = await L.passwordW('3MPA', 'K7QX'), w2 = await L.passwordW('3MPC', 'K7QX'), w3 = await L.passwordW('3MPA', 'K7QY');
  ok(typeof w1 === 'bigint' && w1 > 0n && w1 < L.n, 'w is a number below the group order');
  ok(w1 !== w2 && w1 !== w3, 'w changes with either group of the code');
  const ids = ['21board-live/1 guest AA:BB', '21board-live/1 host CC:DD'];
  const same = await run(w1, w1, ids, ids);
  ok(same.keys && same.macs, 'the same code and fingerprints: both sides agree');
  const wrong = await run(w1, w2, ids, ids);
  ok(!wrong.keys && !wrong.macs, 'another second group: the keys and confirmations differ');
  const relay = await run(w1, w1, ids, ['21board-live/1 guest AA:BB', '21board-live/1 host EE:FF']);
  ok(!relay.keys && !relay.macs, 'the same code but another fingerprint on one side (a relay in the middle): they differ');
  const k1 = await L.pairKey(unhex('0e0672dc86f8e45565d338b0540abe69'));
  ok(k1.length === 32, 'the pair key is 32 bytes');

  // ---- 4. codes
  ok(L.ALPHABET === 'ACDEFGHJKMNPQRTUVWXYZ234679', 'the alphabet is matchWSS’s');
  for (const n of [4, 6]) {
    const g = L.group(n);
    ok(g.length === n && [...g].every(c => L.ALPHABET.includes(c)), `a group of ${n} from the alphabet`);
  }
  const p1 = L.parseCode(' k7qx-3m pa ', 4);
  ok(p1 && p1.first === 'K7QX' && p1.second === '3MPA', 'spaces, case, and other characters are ignored');
  ok(L.parseCode('K7QX3MP', 4) === null, 'a code one character short isn’t whole');
  ok(L.parseCode('K7QX3MPA9', 4) === null, 'a code one character long isn’t a code');
  const p6 = L.parseCode('ACDEFG HJKM', 6);
  ok(p6 && p6.first === 'ACDEFG' && p6.second === 'HJKM', 'the first group is as long as the server says');
  ok(L.parseCode('BI0S1 58LO', 4) === null, 'letters outside the alphabet are dropped');
  ok(L.showCode('K7QX', '3MPA') === 'K7QX 3MPA', 'shown as two groups');
  const counts = new Map(), N = 100000;
  let s = '';
  while (s.length < N) s += L.group(1000);
  for (const c of s.slice(0, N)) counts.set(c, (counts.get(c) || 0) + 1);
  const e = N / 27, chi = [...L.ALPHABET].reduce((t, c) => t + ((counts.get(c) || 0) - e) ** 2 / e, 0);
  ok(counts.size === 27 && chi < 60, `second groups evenly spread (chi-square ${chi.toFixed(1)} over 26 degrees, under 60)`);

  // ---- 5. chunks
  const data = new Uint8Array(40000).map((_, i) => i * 7);
  const f = L.frame(77, 3, data.subarray(0, 100));
  const u = L.unframe(f.buffer);
  ok(u && u.id === 77 && u.idx === 3 && u.bytes.length === 100 && u.bytes[5] === data[5], 'a chunk’s id and index round-trip');
  ok(L.unframe(new Uint8Array(5).buffer) === null, 'a chunk shorter than its header is refused');
  const parts = L.chunks(data, 16384);
  ok(parts.length === 3 && parts[2].length === 40000 - 32768, 'a file in 16 KiB pieces');
  const take = (order, id = 9, size = data.length) => {
    const box = L.inbound(9, size, parts.length);
    try { for (const i of order) { const r = box.add(L.unframe(L.frame(id, i, parts[i]).buffer)); if (r === true) return box.bytes(); } return 'more'; } catch (e) { return 'refused'; }
  };
  const whole = take([0, 1, 2]);
  ok(whole instanceof Uint8Array && whole.length === 40000 && whole[39999] === data[39999], 'chunks in order make the file whole');
  ok(take([0, 2, 1]) === 'refused', 'a chunk out of order is refused');
  ok(take([0, 1, 2], 10) === 'refused', 'a chunk of another transfer is refused');
  ok(take([0, 1, 2], 9, 30000) === 'refused', 'chunks past the size told are refused');
  ok(take([0, 1]) === 'more', 'a file still arriving isn’t whole');
  ok(L.chunkSize(262144) === 65528 && L.chunkSize(65536) === 65528 && L.chunkSize(20000) === 19992 && L.chunkSize(undefined) === 16384, 'chunk size: from the channel’s limit, at most 64 KiB with its header, at least 16 KiB');

  // ---- 6. gzip
  const text = JSON.stringify({ format: '21board', notes: 'A line of a note. '.repeat(2000) });
  const gz = await L.gzip(text);
  ok(gz.length < text.length / 10, `gzip makes a board text small (${text.length} → ${gz.length} bytes)`);
  ok(await L.gunzip(gz, 1e6) === text, 'and back');
  const bomb = await L.gzip('0'.repeat(5e6));
  let stopped = false;
  try { await L.gunzip(bomb, 1e6); } catch (err) { stopped = err.code === 'big'; }
  ok(stopped, 'a gzip bomb stops at the limit');

  // ---- 7. fingerprints
  const fpA = 'AB:CD:' + '01:'.repeat(29) + 'EF', fpB = 'ab:cd:' + '02:'.repeat(29) + 'ef';
  ok(L.fingerprint(`v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=fingerprint:sha-256 ${fpA}\r\n`) === fpA.toLowerCase(), 'a fingerprint at media level, lowercased');
  ok(L.fingerprint(`v=0\r\na=fingerprint:SHA-256 ${fpB}\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n`) === fpB, 'a fingerprint at session level');
  ok(L.fingerprint('v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n') === null, 'no fingerprint: null');

  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})().catch(err => { console.log('  ✗ FAIL crashed: ' + (err && err.stack || err)); console.log(`\n${passes} passed, ${fails + 1} failed`); process.exit(1); });
