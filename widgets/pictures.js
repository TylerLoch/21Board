// Pictures from a file: what a file is, by its bytes, and a picture made ready to save. The Player shows pictures with
// it (widgets/youtube-player), and First/Then makes its teachers' photos with it (widgets/first-then-board). The board
// makes the emoji picker's own images with it, and loads it when the first one is added (board.js, MyImages). Any widget
// may load it, after the SDK, with a relative path: a script tag with src="../pictures.js". It adds BOARD21_PICTURES:
//   prepare(file, { side, still, quality })   a File or Blob made ready to save: a promise of { src, w, h, bytes }, src
//                                    a data: URL. It fails with an Error whose why says what is wrong (see prepare).
//                                    Each widget says it in its own words.
//   kindOf(bytes), sizeOf(bytes, kind), moves(bytes, kind)   what a file is, its size from its header, whether it moves
//   MAX_FILE, MAX_PIXELS, MAX_ANIM, MAX_SVG                   the limits it turns a file away above
// A file is checked by its first bytes, never by its name or type (they only choose the message). Stills of 1 MB or
// less, 3840 px or less on the long side, are kept exactly as they are; others are drawn again at 2560 px at most, as
// the board's background photo is, and saved as a WebP (a JPEG where WebP can't be made; where any pixel is
// see-through, a WebP that keeps it, or a PNG), at a lower quality if it is still over 1.2 MB. Animations (a GIF of more
// than one frame, an animated PNG, a WebP with its animation flag, an AVIF image sequence) are kept byte for byte, so
// they still move: at most 5 MB. An SVG drawing is drawn as a picture, 2560 px on its long side, and saved as a still:
// nothing in it ever runs or loads, and it is never kept as SVG (drawSvg). With { still: true, side }, every picture is
// drawn again as a still, side px at most on its long side and never larger, at quality (0 to 1) when one is given.
// Board history keeps each picture once
// (board.js, BoardHistory.pack), and so does Board Sync's Photos folder (Merge.picType).
// (board.js's LINK_PIC_PIXELS and LINK_PIC_ANIM are MAX_PIXELS and MAX_ANIM, for Board Sync's pictures in Photos.
// Change both. The Player's messages pic.big, pic.anim, and pic.svgBig, and First/Then's pic.big, name MAX_FILE,
// MAX_ANIM, and MAX_SVG in MB, in all four languages: change them too.)
var BOARD21_PICTURES = (() => {
  'use strict';
  const MAX_FILE = 25 * 1048576, MAX_PIXELS = 50e6, MAX_ANIM = 5 * 1048576, MAX_SVG = 5 * 1048576;   // turned away above these
  const KEEP_BYTES = 1048576, KEEP_SIDE = 3840, DRAW_SIDE = 2560;            // kept as they are / drawn again at most

  // ---- what a file is, by its bytes
  const text4 = (b, i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
  const u32 = (b, i) => (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0;
  // An ISO media file's brands (AVIF, HEIC): its ftyp box's major brand and compatible brands.
  function brands(b) {
    const size = Math.min(b.length, u32(b, 0) || 0), out = [];
    for (let i = 8; i + 4 <= Math.max(12, size); i += 4) if (i !== 12) out.push(text4(b, i));
    return out;
  }
  // 'png', 'jpeg', 'gif', 'webp' or 'avif'; 'svg' (drawn as a picture); 'heic' (turned away, with a message of its own);
  // '' otherwise. board.js has a copy for Board Sync's pictures in Photos, Merge.sniff, without 'svg' and 'heic'.
  // Change both.
  function kindOf(b) {
    if (b.length < 12) return '';
    if (b[0] === 0x89 && text4(b, 1) === 'PNG\r') return 'png';
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (text4(b, 0) === 'GIF8' && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'gif';
    if (text4(b, 0) === 'RIFF' && text4(b, 8) === 'WEBP') return 'webp';
    if (text4(b, 4) === 'ftyp') {
      const br = brands(b);
      if (br.includes('avif') || br.includes('avis')) return 'avif';
      if (br.some(x => /^(heic|heix|hevc|hevx|heim|heis|mif1|msf1)$/.test(x))) return 'heic';
      return '';
    }
    const head = svgText(b.subarray(0, 1024)).trimStart();
    return /^<(\?xml|svg|!DOCTYPE svg|!--)/i.test(head) && /<svg[\s>]/i.test(head) ? 'svg' : '';
  }
  // A drawing's text: UTF-8, or UTF-16 where it starts with that byte order mark (Windows' "Unicode"). The mark is
  // left out.
  function svgText(b) {
    const enc = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8';
    return new TextDecoder(enc).decode(b);
  }
  // Its size in pixels from its header, so a huge picture is turned away before it is decoded. null: not found.
  // board.js has a copy for Board Sync's pictures in Photos, pixelsOf. Change both.
  function sizeOf(b, kind) {
    const u16 = i => b[i] << 8 | b[i + 1];
    const l16 = i => b[i] | b[i + 1] << 8, l24 = i => b[i] | b[i + 1] << 8 | b[i + 2] << 16;
    if (kind === 'png' && b.length >= 24) return { w: u32(b, 16), h: u32(b, 20) };
    if (kind === 'gif' && b.length >= 10) return { w: l16(6), h: l16(8) };
    if (kind === 'webp' && b.length >= 30) {
      const t = text4(b, 12);
      if (t === 'VP8X') return { w: l24(24) + 1, h: l24(27) + 1 };
      if (t === 'VP8L') { const v = (b[21] | b[22] << 8 | b[23] << 16 | b[24] << 24) >>> 0; return { w: (v & 0x3fff) + 1, h: ((v >>> 14) & 0x3fff) + 1 }; }
      if (t === 'VP8 ') return { w: l16(26) & 0x3fff, h: l16(28) & 0x3fff };
    }
    if (kind === 'jpeg') {   // (its frame header, after any EXIF)
      for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m === 0xff) { i++; continue; }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: u16(i + 7), h: u16(i + 5) };
        if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
        i += 2 + u16(i + 2);
      }
    }
    if (kind === 'avif') {   // (its first image's ispe box)
      for (let i = 4; i + 16 <= b.length && i < 65536; i++) if (b[i] === 0x69 && b[i + 1] === 0x73 && b[i + 2] === 0x70 && b[i + 3] === 0x65) return { w: u32(b, i + 8), h: u32(b, i + 12) };
    }
    return null;
  }
  // Whether it moves: a GIF of more than one frame, a PNG whose acTL chunk (before its first IDAT) says more than one
  // frame, a WebP with its animation flag, an AVIF image sequence. board.js has a copy for Board Sync's pictures in
  // Photos, movesOf. Change both.
  function moves(b, kind) {
    if (kind === 'png') {
      for (let i = 8; i + 12 <= b.length;) {
        const t = text4(b, i + 4);
        if (t === 'acTL') return i + 12 <= b.length && u32(b, i + 8) > 1;
        if (t === 'IDAT' || t === 'IEND') return false;
        i += 12 + u32(b, i);
      }
      return false;
    }
    if (kind === 'webp') return text4(b, 12) === 'VP8X' && !!(b[20] & 2);
    if (kind === 'avif') return brands(b).includes('avis');
    if (kind !== 'gif') return false;
    const skip = j => { while (j < b.length && b[j]) j += b[j] + 1; return j + 1; };   // past a run of sub-blocks
    let i = 13 + (b[10] & 0x80 ? 3 << ((b[10] & 7) + 1) : 0), frames = 0;
    while (i < b.length) {
      if (b[i] === 0x2c) {
        if (++frames > 1) return true;
        i = skip(i + 10 + (b[i + 9] & 0x80 ? 3 << ((b[i + 9] & 7) + 1) : 0) + 1);
      } else if (b[i] === 0x21) i = skip(i + 2);
      else break;   // the end (0x3b), or something that isn't GIF
    }
    return false;
  }
  const dataUrl = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });
  const no = why => Object.assign(new Error(why), { why });   // (why: what is wrong, for the widget's own message)

  // ---- a file, made ready to save: { src, w, h, bytes }, or an error whose why says what is wrong: 'big', 'heic',
  // 'type', 'pixels', 'anim', 'svgBig', 'svgBroken', or 'broken'. o.side: the most on the long side, for a picture drawn
  // again (2560 px). o.still: always drawn again, as a still, at o.side at most and never larger (First/Then's photos,
  // and the emoji picker's images): an animation keeps its first frame. o.quality: the WebP's, or the JPEG's where WebP
  // can't be made, in place of redraw's own.
  async function prepare(file, o) {
    o = o || {};
    const side = o.side || DRAW_SIDE, still = !!o.still, quality = o.quality > 0 && o.quality <= 1 ? o.quality : 0;
    if (!file || typeof file.arrayBuffer !== 'function') throw no('broken');
    if (file.size > MAX_FILE) throw no('big');
    const b = new Uint8Array(await file.arrayBuffer()), name = String(file.name || ''), type0 = String(file.type || '');
    let kind = kindOf(b);
    if (!kind && (/svg/i.test(type0) || /\.svgz?$/i.test(name))) kind = 'svg';
    if (!kind && (/hei[cf]/i.test(type0) || /\.hei[cf]$/i.test(name))) kind = 'heic';
    if (kind === 'heic') throw no('heic');
    if (!kind) throw no('type');
    if (kind === 'svg') return drawSvg(b, side, quality);
    const head = sizeOf(b, kind), anim = !still && moves(b, kind);
    if (head && head.w * head.h > MAX_PIXELS) throw no('pixels');
    if (anim && b.length > MAX_ANIM) throw no('anim');
    const blob = new Blob([b], { type: 'image/' + kind });
    let bmp;
    try { bmp = await createImageBitmap(blob); } catch (e) { throw no('broken'); }
    try {
      const w = bmp.width, h = bmp.height;
      if (!w || !h) throw no('broken');
      if (w * h > MAX_PIXELS) throw no('pixels');
      const asIs = async () => ({ src: await dataUrl(blob), w, h, bytes: b.length });
      if (!still && (anim || (b.length <= KEEP_BYTES && Math.max(w, h) <= KEEP_SIDE))) return asIs();
      const out = await redraw(bmp, w, h, kind, side, quality);
      if (still && !out) throw no('broken');
      if (still) return { src: await dataUrl(out.blob), w: out.w, h: out.h, bytes: out.blob.size };
      if (!out || (out.blob.size >= b.length && Math.max(w, h) <= KEEP_SIDE)) return asIs();   // (the original is smaller)
      return { src: await dataUrl(out.blob), w: out.w, h: out.h, bytes: out.blob.size };
    } finally { if (bmp.close) bmp.close(); }
  }
  // A still (an ImageBitmap, or a drawing's <img>) drawn again at side px at most on its long side: a WebP at 0.85,
  // which looks like the JPEG at 0.85 that 21Board saved before and is about a fifth smaller (a JPEG where WebP can't be
  // made). Where any pixel is see-through, a WebP at 0.9 that keeps it (a PNG where WebP can't be made), so the window
  // shows through it. Over 1.2 MB, at a lower quality. quality: that one instead, whatever its size.
  async function redraw(src, w, h, kind, side = DRAW_SIDE, quality = 0) {
    const k = Math.min(1, side / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: kind !== 'jpeg' }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, cw, ch);
    const enc = (type, q) => new Promise(res => c.toBlob(res, type, q));
    const smaller = async (type, q, q2) => {
      if (quality) return enc(type, quality);
      const a = await enc(type, q);
      if (!a || a.type !== type || a.size <= 1200000) return a;
      const b = await enc(type, q2);
      return b && b.size < a.size ? b : a;
    };
    let blob;
    if (kind !== 'jpeg' && seeThrough(g, cw, ch)) {   // (a JPEG never is)
      blob = await smaller('image/webp', 0.9, 0.75);
      if (!blob || blob.type !== 'image/webp') blob = await enc('image/png');
    } else {
      blob = await smaller('image/webp', 0.85, 0.72);
      if (!blob || blob.type !== 'image/webp') blob = await smaller('image/jpeg', 0.85, 0.72);   // (a browser that can't make a WebP gives a PNG)
    }
    c.width = c.height = 0;   // (its memory goes now)
    return blob ? { blob, w: cw, h: ch } : null;
  }
  // An SVG drawing, made a picture: drawn at side px on its long side, in its own shape, and saved as any other still
  // (redraw). It is drawn from an <img>, where nothing in it runs or loads (scripts, links, pictures and fonts from
  // elsewhere), from a data: URL (from a blob: URL, text in a foreignObject, as diagram apps write it, would leave the
  // canvas unable to be saved). Its size: its width and height, else its viewBox (also where they're percentages),
  // else 300 × 150, the size browsers give a drawing with neither. (SVGZ, gzipped, isn't read: it can't be drawn.)
  async function drawSvg(b, side = DRAW_SIDE, quality = 0) {
    if (b.length > MAX_SVG) throw no('svgBig');
    let doc = null;
    try { doc = new DOMParser().parseFromString(svgText(b), 'image/svg+xml'); } catch (e) { /* not text */ }
    const root = doc && doc.documentElement;
    if (!root || root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg' || doc.getElementsByTagName('parsererror').length) throw no('svgBroken');
    const { w, h, box } = svgSize(root), k = side / Math.max(w, h);
    const cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
    // (Drawn at that size, its viewBox scales it: one made from its size where it has none.)
    if (!box) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
    root.setAttribute('width', cw); root.setAttribute('height', ch);
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(doc));
    let out = null;
    try { await img.decode(); out = await redraw(img, cw, ch, 'svg', side, quality); } catch (e) { /* said below */ } finally { img.removeAttribute('src'); }
    if (!out) throw no('svgBroken');
    return { src: await dataUrl(out.blob), w: out.w, h: out.h, bytes: out.blob.size };
  }
  // An SVG's size in px: { w, h, box: its viewBox's { w, h }, or null }.
  function svgSize(root) {
    const UNIT = { '': 1, px: 1, pt: 4 / 3, pc: 16, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, em: 16, ex: 8 };
    const len = a => {
      const m = /^\s*(\d*\.?\d+(?:e[+-]?\d+)?)\s*([a-z]*)\s*$/i.exec(root.getAttribute(a) || ''), u = m ? m[2].toLowerCase() : '';
      const n = m && Object.prototype.hasOwnProperty.call(UNIT, u) ? +m[1] * UNIT[u] : 0;
      return n > 0 && n < 1e6 ? n : 0;   // (a percentage, or nothing: 0)
    };
    const v = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const box = v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0 ? { w: v[2], h: v[3] } : null;
    let w = len('width'), h = len('height');
    if (box && !w && !h) { w = box.w; h = box.h; }
    else if (box && !h) h = w * box.h / box.w;
    else if (box && !w) w = h * box.w / box.h;
    return { w: w || 300, h: h || 150, box };
  }
  // Whether any pixel is see-through: every one is read, 256 rows at a time. (Rounded corners or a thin clear border
  // are only a few pixels.)
  function seeThrough(g, w, h) {
    for (let y = 0; y < h; y += 256) {
      const px = g.getImageData(0, y, w, Math.min(256, h - y)).data;
      for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true;
    }
    return false;
  }

  return { prepare, kindOf, sizeOf, moves, MAX_FILE, MAX_PIXELS, MAX_ANIM, MAX_SVG };
})();
