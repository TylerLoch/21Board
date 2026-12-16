// An animated GIF from PNG frames, with nothing to install: the Teacher Guide's and What's New's moving pictures.
//   const { makeGif } = require('./gif.js');
//   makeGif(frames, { fps: 25, dip: 0.5 }) -> Buffer
// frames: [{ t: ms, png: Buffer }], all the same size, in time order. The film is sampled at fps from those times (the
// last frame at or before each tick). One palette for the whole film: the 32 commonest colors exactly, then a median cut
// of the rest, 255 in all. Index 255 is see-through: a frame keeps only the box that changed, and in it only the pixels
// that did. Runs of unchanged frames become one longer frame. dip: seconds to fade the last frame out to the color in the
// first frame's corner, and the first frame in from it, so the loop doesn't jump. It loops forever.
'use strict';
const zlib = require('zlib');

// ---- PNG: 8-bit RGB or RGBA, not interlaced (Chromium's screenshots)
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let off = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), kind = buf.toString('ascii', off + 4, off + 8), d = buf.subarray(off + 8, off + 8 + len);
    if (kind === 'IHDR') {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9];
      if (d[8] !== 8 || (type !== 2 && type !== 6) || d[12] !== 0) throw new Error('PNG kind not handled');
    } else if (kind === 'IDAT') idat.push(d);
    else if (kind === 'IEND') break;
    off += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = zlib.inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      out[o] = cur[x * bpp]; out[o + 1] = cur[x * bpp + 1]; out[o + 2] = cur[x * bpp + 2]; out[o + 3] = 255;
    }
    [prev, cur] = [cur, prev];
  }
  return { w, h, rgba: out };
}

// ---- The palette
function buildPalette(images) {
  const exact = new Map(), bins = new Uint32Array(1 << 18);
  for (const im of images) {
    const d = im.rgba;
    for (let o = 0; o < d.length; o += 4 * 3) {   // (every third pixel)
      const c = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2];
      exact.set(c, (exact.get(c) || 0) + 1);
      bins[((d[o] >> 2) << 12) | ((d[o + 1] >> 2) << 6) | (d[o + 2] >> 2)]++;
    }
  }
  const top = [...exact.entries()].sort((a, b) => b[1] - a[1]).slice(0, 32).map(e => [e[0] >> 16, (e[0] >> 8) & 255, e[0] & 255]);
  // The rest, by median cut on the 6-bit bins, with the top colors' own bins taken out.
  for (const [r, g, b] of top) bins[((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2)] = 0;
  let pts = [];
  for (let i = 0; i < bins.length; i++) if (bins[i]) pts.push([((i >> 12) << 2) + 2, (((i >> 6) & 63) << 2) + 2, ((i & 63) << 2) + 2, bins[i]]);
  const want = 255 - top.length, boxes = [pts];
  while (boxes.length < want) {
    let bi = -1, best = -1;
    boxes.forEach((bx, i) => {
      if (bx.length < 2) return;
      const n = bx.reduce((s, p) => s + p[3], 0);
      const span = [0, 1, 2].map(k => Math.max(...bx.map(p => p[k])) - Math.min(...bx.map(p => p[k])));
      const score = Math.max(...span) * Math.sqrt(n);
      if (score > best) { best = score; bi = i; }
    });
    if (bi < 0) break;
    const bx = boxes[bi], span = [0, 1, 2].map(k => Math.max(...bx.map(p => p[k])) - Math.min(...bx.map(p => p[k])));
    const k = span.indexOf(Math.max(...span));
    bx.sort((a, b) => a[k] - b[k]);
    const n = bx.reduce((s, p) => s + p[3], 0);
    let acc = 0, cut = 1;
    for (let i = 0; i < bx.length - 1; i++) { acc += bx[i][3]; if (acc >= n / 2) { cut = i + 1; break; } }
    boxes.splice(bi, 1, bx.slice(0, cut), bx.slice(cut));
  }
  const rest = boxes.filter(b => b.length).map(bx => {
    const n = bx.reduce((s, p) => s + p[3], 0);
    return [0, 1, 2].map(k => Math.round(bx.reduce((s, p) => s + p[k] * p[3], 0) / n));
  });
  const pal = top.concat(rest).slice(0, 255);
  while (pal.length < 256) pal.push([0, 0, 0]);
  // Each 6-bit color's nearest palette color, and the exact colors kept exact.
  const lut = new Uint8Array(1 << 18);
  for (let i = 0; i < lut.length; i++) {
    const r = ((i >> 12) << 2) + 2, g = (((i >> 6) & 63) << 2) + 2, b = ((i & 63) << 2) + 2;
    let bi = 0, bd = Infinity;
    for (let j = 0; j < 255; j++) { const p = pal[j], d = (p[0] - r) ** 2 * 3 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 2; if (d < bd) { bd = d; bi = j; } }
    lut[i] = bi;
  }
  const exactIdx = new Map(top.map((c, i) => [(c[0] << 16) | (c[1] << 8) | c[2], i]));
  return { pal, lut, exactIdx };
}
function indexOf(im, P) {
  const d = im.rgba, n = im.w * im.h, out = new Uint8Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const c = (d[o] << 16) | (d[o + 1] << 8) | d[o + 2], e = P.exactIdx.get(c);
    out[i] = e !== undefined ? e : P.lut[((d[o] >> 2) << 12) | ((d[o + 1] >> 2) << 6) | (d[o + 2] >> 2)];
  }
  return out;
}

// ---- LZW, 8-bit codes, in 255-byte blocks
function lzw(pixels) {
  const MIN = 8, CLEAR = 256, EOI = 257, out = [];
  let size = MIN + 1, next = 258, dict = new Map(), bits = 0, nbits = 0;
  const emit = c => { bits |= c << nbits; nbits += size; while (nbits >= 8) { out.push(bits & 255); bits >>>= 8; nbits -= 8; } };
  emit(CLEAR);
  let w = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i], key = (w << 8) | k, hit = dict.get(key);
    if (hit !== undefined) { w = hit; continue; }
    emit(w);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
    else { emit(CLEAR); dict = new Map(); next = 258; size = MIN + 1; }
    w = k;
  }
  emit(w); emit(EOI);
  if (nbits > 0) out.push(bits & 255);
  const blocks = [MIN];
  for (let i = 0; i < out.length; i += 255) { const n = Math.min(255, out.length - i); blocks.push(n); for (let j = 0; j < n; j++) blocks.push(out[i + j]); }
  blocks.push(0);
  return Buffer.from(blocks);
}

function makeGif(frames, { fps = 25, dip = 0.5, log = () => {} } = {}) {
  if (!frames.length) throw new Error('no frames');
  const t0 = frames[0].t, t1 = frames[frames.length - 1].t, step = 1000 / fps, ticks = [];
  // The film at fps: each tick shows the last frame taken at or before it.
  for (let t = t0, j = 0; t <= t1 + 0.5; t += step) { while (j + 1 < frames.length && frames[j + 1].t <= t) j++; ticks.push(j); }
  const used = [...new Set(ticks)];
  log(`  ${frames.length} frames taken, ${ticks.length} ticks at ${fps} fps, ${used.length} different`);
  const decoded = new Map();
  const get = j => { if (!decoded.has(j)) decoded.set(j, decodePng(frames[j].png)); return decoded.get(j); };
  const first = get(0), W = first.w, H = first.h;
  // The dip: the last frame out to the corner's color, then the first frame in from it.
  const half = Math.max(1, Math.round(dip * fps / 2)), fades = [];
  if (dip > 0) {
    const a = get(ticks[ticks.length - 1]).rgba, b = first.rgba, c = [b[0], b[1], b[2]];
    const mix = (src, m) => { const d = Buffer.alloc(src.length); for (let i = 0; i < src.length; i++) d[i] = (i & 3) === 3 ? 255 : Math.round(src[i] * (1 - m) + c[i & 3] * m); return { w: W, h: H, rgba: d }; };
    const sm = k => k * k * (3 - 2 * k);
    for (let k = 1; k <= half; k++) fades.push(mix(a, sm(k / half)));
    for (let k = half - 1; k >= 1; k--) fades.push(mix(b, sm(k / half)));
  }
  const sample = used.filter((_, i) => i % 3 === 0).map(get).concat(fades.filter((_, i) => i % 2 === 0));
  const P = buildPalette(sample);
  // The frames to write: [indexed pixels, ticks shown]
  const seq = [];
  for (const j of ticks) { if (seq.length && seq[seq.length - 1].j === j) seq[seq.length - 1].n++; else seq.push({ j, n: 1 }); }
  const parts = [];
  const head = Buffer.alloc(13);
  head.write('GIF89a', 0, 'ascii'); head.writeUInt16LE(W, 6); head.writeUInt16LE(H, 8); head[10] = 0xf7; head[11] = 0; head[12] = 0;
  parts.push(head, Buffer.from(P.pal.flat()));
  parts.push(Buffer.from([0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0'), 3, 1, 0, 0, 0]));   // (loop forever)
  let prev = null, written = 0, pendingDelay = 0, pendingFrame = null;
  const flush = () => {
    if (!pendingFrame) return;
    const { x, y, w, h, px } = pendingFrame;
    let cs = Math.max(2, Math.round(pendingDelay));
    parts.push(Buffer.from([0x21, 0xf9, 4, (1 << 2) | 1, cs & 255, cs >> 8, 255, 0]));
    const id = Buffer.alloc(10); id[0] = 0x2c; id.writeUInt16LE(x, 1); id.writeUInt16LE(y, 3); id.writeUInt16LE(w, 5); id.writeUInt16LE(h, 7); id[9] = 0;
    parts.push(id, lzw(px));
    written++; pendingFrame = null; pendingDelay = 0;
  };
  const add = (cur, ticksShown) => {
    const cs = ticksShown * 100 / fps;
    if (prev) {
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0, i = y * W; x < W; x++, i++) if (cur[i] !== prev[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) { pendingDelay += cs; return; }   // (nothing changed: the frame before stays longer)
      flush();
      const w = x1 - x0 + 1, h = y1 - y0 + 1, px = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * W + x0 + x; px[y * w + x] = cur[i] === prev[i] ? 255 : cur[i]; }
      pendingFrame = { x: x0, y: y0, w, h, px };
    } else pendingFrame = { x: 0, y: 0, w: W, h: H, px: cur };
    pendingDelay += cs;
    prev = cur;
  };
  for (const s of seq) { add(indexOf(get(s.j), P), s.n); decoded.delete(s.j); }
  for (const f of fades) add(indexOf(f, P), 1);
  flush();
  parts.push(Buffer.from([0x3b]));
  const gif = Buffer.concat(parts);
  log(`  ${written} GIF frames, ${W} x ${H}, ${(gif.length / 1024).toFixed(0)} KB`);
  return gif;
}

module.exports = { makeGif, decodePng };
