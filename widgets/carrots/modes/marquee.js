/*
 * Marquee.
 * An old movie palace at night. Its marquee spells the class's reward in big metal letters full of bulbs.
 * The letters hang dark from the start, so everyone can read what's coming. Each tap, a ripple of light runs around
 * the frame and the next letter flickers on. When the goal has more steps than letters, part of a letter lights.
 * A crowd of odd moviegoers waits below: a robot, an alien, a bunny, a dino, and friends, lit by the sign.
 * The one under the new letter hops. One step before the goal, the last letters sputter.
 * At the goal the last bulbs catch, the sign blinks and blazes back on, a fanfare plays, the top sign flips to
 * "Showtime!", searchlights sweep the sky, the lights chase, the crowd throws its arms up, and popcorn flies.
 * The bulbs are placed by reading the font, so any letter in any of the four languages lights up. Reduce motion lights each letter with
 * no flicker, and shows the goal with no motion.
 */
Carrots.mode({
  key: 'marquee',
  canvas: true,
  css: `
    /* ---- Marquee ---- */
    :root {
      --sky-1: #fbe7d6; --sky-2: #f4d3d6; --star: transparent; --wall: #f0dcc2; --wall-2: #e6c9a6; --door: #7b3a2a; --door-glass: #ffe2a0; --door-frame: #d9a640;
      --crowd: #553a5c; --rim: #ffb938; --rimK: .7; --beam: #ffb648; --beamO: .55;
      --frame: #bf2333; --frame-2: #861421; --frame-edge: #5e0c16; --trim: #ebb84c; --panel: #2d0b13; --panel-2: #1b050b;
      --face-off: #7a5340; --edge-off: #3c1f17; --bulb-off: #4b2a20; --bulb-hi: #93694f;
      --face-on: #ffc232; --face-on-2: #ffe48e; --edge-on: #c4610a; --bulb-on: #fff1b2; --bulb-core: #ffffff; --glow: #ffae2c;
      --bb: #e7a64a; --bb-on: #fffbe6;
      --board: #fffaf0; --board-line: #eadcc0; --board-text: #1c1714; --crown-text: #ffd968;
      --pop: #fff7de; --pop-2: #f1c65a;
      --hat: #e2453c; --hat-2: #ffd25a; --alien: #7dff8a; --robot: #ff5a5a; --bow: #ff7ab6; --bow-2: #ffd1e6;
    }
    :root[data-dark="1"] {
      --sky-1: #0d1330; --sky-2: #251339; --star: #fff6d8; --wall: #2c1b31; --wall-2: #24152a; --door: #3c1d1a; --door-glass: #ffc96e; --door-frame: #b98a34;
      --crowd: #0e0914; --rim: #ffcf5a; --rimK: 1; --beam: #fff1c4; --beamO: 1;
      --frame: #a01b2b; --frame-2: #6a0f1b; --frame-edge: #3e0710; --trim: #d9a640; --panel: #170609; --panel-2: #0c0305;
      --face-off: #5e3e31; --edge-off: #241009; --bulb-off: #36201a; --bulb-hi: #6f4f3e;
      --bb: #d18c34;
      --board: #f6efdc; --board-line: #ddcfae; --board-text: #17120f;
    }
    #win { background: var(--sky-2); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    .gl { font-family: var(--font); font-weight: 900; }
    .face-off { fill: var(--face-off); stroke: var(--edge-off); paint-order: stroke; stroke-linejoin: round; }
    .b-off { fill: var(--bulb-off); } .b-hi { fill: var(--bulb-hi); opacity: .55; }
    .glow { fill: var(--glow); opacity: .55; }
    .show .glow { opacity: .95; }
    .face-on { fill: url(#faceG); stroke: var(--edge-on); paint-order: stroke; stroke-linejoin: round; }
    .b-on { fill: var(--bulb-on); } .b-core { fill: var(--bulb-core); }
    .slot { fill: var(--face-off); opacity: .75; }
    .bb { fill: var(--bb); }
    .bf { fill: var(--bb-on); opacity: 0; }
    .show .bf { animation: chase .9s steps(1, end) infinite; }
    .show .bf.p1 { animation-delay: -.3s; } .show .bf.p2 { animation-delay: -.6s; }
    @keyframes chase { 0% { opacity: 1; } 33.33% { opacity: 0; } }
    body.rm .show .bf { animation: none; opacity: 0; }
    body.rm .show .bf.p0 { opacity: 1; }
    #beams { opacity: 0; transition: opacity .8s; }
    .show #beams { opacity: var(--beamO, 1); }
    .sweep { transform-box: fill-box; transform-origin: 50% 100%; }
    .s1 { transform: rotate(-24deg); } .s2 { transform: rotate(24deg); }
    .show .s1 { animation: sw1 4.6s ease-in-out infinite alternate; }
    .show .s2 { animation: sw2 4.6s ease-in-out infinite alternate; }
    @keyframes sw1 { from { transform: rotate(-40deg); } to { transform: rotate(10deg); } }
    @keyframes sw2 { from { transform: rotate(40deg); } to { transform: rotate(-10deg); } }
    body.rm .sweep { animation: none !important; }
    body.rm #beams { transition: none; }
    .rim { fill: var(--rim); stroke: var(--rim); stroke-linejoin: round; opacity: calc(var(--rimO, .2) * var(--rimK, 1)); }
    .sil { fill: var(--crowd); }
    .arm { display: none; }
    .show .arm { display: inline; }
    .hop { transform-box: fill-box; transform-origin: 50% 100%; }
    .show .hop { animation: bob 1.3s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
    .bucket { transform-box: fill-box; transform-origin: 50% 50%; transition: transform .45s cubic-bezier(.3, .7, .4, 1.3); }
    .show .bucket { transform: translate(6px, -44px) rotate(-16deg); }
    body.rm .hop { animation: none !important; }
    body.rm .bucket { transition: none; }
    #crown, #count {
      position: absolute; display: flex; align-items: center; justify-content: center; box-sizing: border-box;
      white-space: nowrap; overflow: hidden; pointer-events: none; line-height: 1;
    }
    #crown { color: var(--crown-text); font-weight: 850; letter-spacing: .01em; }
    #count { color: var(--board-text); font-weight: 900; letter-spacing: .04em; font-variant-numeric: tabular-nums; }
    #crown[hidden], #count[hidden] { display: none; }
    #crown span, #count span { display: inline-block; }
    .flip { animation: flip .38s cubic-bezier(.3, .7, .4, 1.2) both; }
    @keyframes flip { from { transform: perspective(200px) rotateX(85deg); opacity: .2; } to { transform: none; opacity: 1; } }
    .popIn { animation: popIn .55s cubic-bezier(.2, .9, .3, 1.35) both; }
    @keyframes popIn { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    body.rm .flip, body.rm .popIn { animation: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="crown" hidden></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const MAXLEN = 28, TRACK = .07, LGAP = .14;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), crownEl = $('crown'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const secret = C.opt('secret'), crowdOn = C.opt('crowd');
    let seed = 1;
    let G = {}, M = null, litC = 0, showtime = false, wipe = null, sputT = 0, sputT0 = 0, E = {}, crits = [], popRest = [];
    // fx goes up on every redraw, so a step or a show that is still playing stops and leaves the new drawing alone.
    let fx = 0;
    const live = (g, f) => g === C.gen() && f === fx;

    const display = () => Array.from(C.reward().normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleUpperCase(S.lang)).slice(0, MAXLEN).join('').trim();

    // ---- Shapes ----
    const circ = (x, y, r) => `M${n1(x - r)},${n1(y)}a${n1(r)},${n1(r)} 0 1,0 ${n1(2 * r)},0a${n1(r)},${n1(r)} 0 1,0 ${n1(-2 * r)},0Z`;
    const ell = (x, y, rx, ry, rot) => {
      const a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      let d = '';
      for (let i = 0; i < 20; i++) { const th = i / 20 * Math.PI * 2, px = Math.cos(th) * rx, py = Math.sin(th) * ry; d += (i ? 'L' : 'M') + n1(x + px * ca - py * sa) + ',' + n1(y + px * sa + py * ca); }
      return d + 'Z';
    };
    const bar = (x1, y1, x2, y2, wd) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l * wd / 2, ny = dx / l * wd / 2; return `M${n1(x1 + nx)},${n1(y1 + ny)}L${n1(x2 + nx)},${n1(y2 + ny)}L${n1(x2 - nx)},${n1(y2 - ny)}L${n1(x1 - nx)},${n1(y1 - ny)}Z`; };
    const rr = (x, y, w, hh, r) => `M${n1(x + r)},${n1(y)}h${n1(w - 2 * r)}a${n1(r)},${n1(r)} 0 0 1 ${n1(r)},${n1(r)}v${n1(hh - 2 * r)}a${n1(r)},${n1(r)} 0 0 1 ${n1(-r)},${n1(r)}h${n1(-(w - 2 * r))}a${n1(r)},${n1(r)} 0 0 1 ${n1(-r)},${n1(-r)}v${n1(-(hh - 2 * r))}a${n1(r)},${n1(r)} 0 0 1 ${n1(r)},${n1(-r)}Z`;

    // ---- The crowd: odd moviegoers seen from behind, drawn around (0, 0) at the bottom of the window ----
    const BODY = 'M-46,8 C-47,-30 -37,-52 0,-54 C37,-52 47,-30 46,8 Z';
    const KINDS = {
      beanie: () => ({ sil: [circ(0, -80, 27)], acc: '<path d="M-27,-84 C-27,-104 -14,-111 0,-111 C14,-111 27,-104 27,-84 Z" fill="var(--hat)"/><rect x="-28" y="-90" width="56" height="9" rx="4" fill="var(--hat-2)"/><circle cx="0" cy="-114" r="8" fill="var(--hat-2)"/>' }),
      cat: () => ({ sil: [circ(0, -80, 27), 'M-26,-90 L-24,-121 L-5,-104 Z', 'M26,-90 L24,-121 L5,-104 Z'] }),
      alien: () => ({ sil: [ell(0, -80, 31, 26, 0), bar(-11, -100, -19, -124, 4), bar(11, -100, 19, -124, 4)], acc: '<circle cx="-19" cy="-126" r="6" fill="var(--alien)"/><circle cx="19" cy="-126" r="6" fill="var(--alien)"/>' }),
      bunny: () => ({ sil: [circ(0, -80, 26), ell(-11, -116, 7.5, 22, -9), ell(11, -116, 7.5, 22, 9)] }),
      robot: () => ({ sil: [rr(-25, -106, 50, 50, 8), bar(0, -106, 0, -121, 4), rr(-31, -90, 7, 18, 3), rr(24, -90, 7, 18, 3)], acc: '<circle cx="0" cy="-123" r="5.5" fill="var(--robot)"/>' }),
      dino: () => ({ sil: [circ(0, -80, 27), 'M-8,-104 L0,-126 L8,-104 Z', 'M-22,-96 L-23,-116 L-9,-104 Z', 'M22,-96 L23,-116 L9,-104 Z'] }),
      bear: () => ({ sil: [circ(0, -80, 27), circ(-20, -101, 10), circ(20, -101, 10)] }),
      bow: () => ({ sil: [circ(0, -80, 27), circ(0, -108, 11)], acc: '<path d="M16,-102 L31,-113 L30,-91 Z M16,-102 L2,-113 L3,-91 Z" fill="var(--bow)"/><circle cx="16" cy="-102" r="5" fill="var(--bow-2)"/>' })
    };
    const ARMS = [bar(-34, -38, -58, -104, 15), circ(-58, -106, 9), bar(34, -38, 58, -104, 15), circ(58, -106, 9)];
    const BUCKET = '<g class="bucket"><path d="M30,-80 L58,-80 L54,-44 L34,-44 Z" fill="#fff"/><path d="M36.5,-80 L42.5,-80 L41.5,-44 L37.5,-44 Z M48,-80 L54,-80 L51.5,-44 L47.5,-44 Z" fill="#e23b3b"/>' +
      '<circle cx="35" cy="-83" r="6.5" fill="var(--pop)"/><circle cx="44" cy="-87" r="7.5" fill="var(--pop)"/><circle cx="53" cy="-83" r="6.5" fill="var(--pop)"/><circle cx="44" cy="-80" r="4" fill="var(--pop-2)"/></g>';
    const pcSvg = r => `<circle r="${n1(r)}" fill="var(--pop)"/><circle cx="${n1(r * .8)}" cy="${n1(-r * .35)}" r="${n1(r * .72)}" fill="var(--pop)"/><circle cx="${n1(-r * .65)}" cy="${n1(-r * .5)}" r="${n1(r * .66)}" fill="var(--pop)"/><circle cx="${n1(r * .1)}" cy="${n1(r * .35)}" r="${n1(r * .34)}" fill="var(--pop-2)"/>`;

    // ---- Reading the font: where each letter goes, and where its bulbs sit ----
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    const fam = () => getComputedStyle(document.body).fontFamily;
    const font = (px, wt = 900) => `${wt} ${px}px ${fam()}`;
    let advCache = {};
    function adv100(ch) { if (!(ch in advCache)) { cx.font = font(100); advCache[ch] = cx.measureText(ch).width; } return advCache[ch]; }
    const lineW100 = ln => { const cs = Array.from(ln); return cs.reduce((a, ch) => a + adv100(ch), 0) + TRACK * 100 * Math.max(0, cs.length - 1); };
    function splits(ws, n) {
      if (n === 1) return [[ws.join(' ')]];
      const out = [];
      const rec = (start, k, acc) => {
        if (k === 1) { out.push([...acc, ws.slice(start).join(' ')]); return; }
        for (let i = start + 1; i <= ws.length - k + 1; i++) rec(i, k - 1, [...acc, ws.slice(start, i).join(' ')]);
      };
      rec(0, n, []);
      return out;
    }
    // The biggest letters that fit the box, on one, two, or three lines.
    function fitText(str, bw, bh) {
      const ws = str.split(' ').filter(Boolean);
      cx.font = font(100);
      const mAll = cx.measureText(str), capH = cx.measureText('H').actualBoundingBoxAscent;
      const asc = Math.max(capH, mAll.actualBoundingBoxAscent), desc = Math.max(capH * .05, mAll.actualBoundingBoxDescent);
      let best = null;
      for (let n = 1; n <= Math.min(3, ws.length); n++) for (const lines of splits(ws, n)) {
        const wm = Math.max(...lines.map(lineW100)), hh = n * (asc + desc) + (n - 1) * LGAP * 100;
        const fs = Math.max(1, Math.min(bw / wm, bh / hh) * 100), score = fs * (1 - .08 * (n - 1));
        if (!best || score > best.score) best = { fs, score, lines };
      }
      return { ...best, asc: asc / 100, desc: desc / 100, capH: capH / 100 };
    }
    function sample(g, fs, pitch, bulbs) {
      const pad = Math.ceil(fs * .2), W = Math.max(4, Math.ceil(g.adv + pad * 2)), Hh = Math.ceil(fs * 1.7), baseY = Math.ceil(fs * 1.2);
      cv.width = W; cv.height = Hh;
      cx.font = font(fs); cx.textBaseline = 'alphabetic'; cx.fillStyle = '#000';
      cx.fillText(g.ch, pad, baseY);
      const m = cx.measureText(g.ch);
      const inkL = pad - m.actualBoundingBoxLeft, inkR = pad + m.actualBoundingBoxRight, inkW = Math.max(1, inkR - inkL);
      g.ink0 = g.x + (inkL - pad); g.ink1 = g.x + (inkR - pad); g.top = g.base - m.actualBoundingBoxAscent; g.bot = g.base + m.actualBoundingBoxDescent;
      g.dots = [];
      if (!bulbs) { g.cols = 12; g.pitch = inkW / 12; g.colX0 = g.ink0; return; }
      const cols = Math.max(1, Math.round(inkW / pitch)), colX0c = inkL + (inkW - cols * pitch) / 2;
      g.cols = cols; g.pitch = pitch; g.colX0 = g.x + (colX0c - pad);
      const data = cx.getImageData(0, 0, W, Hh).data;
      const a = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= Hh ? 0 : data[(y * W + x) * 4 + 3]; };
      const up = Math.ceil(m.actualBoundingBoxAscent / pitch) + 1, dn = Math.ceil(m.actualBoundingBoxDescent / pitch) + 1, q = pitch * .22;
      for (let i = 0; i < cols; i++) {
        const xc = colX0c + (i + .5) * pitch;
        for (let j = -dn; j < up; j++) {
          const yc = baseY - (j + .5) * pitch;
          const v = (a(xc, yc) * 2 + a(xc - q, yc) + a(xc + q, yc) + a(xc, yc - q) + a(xc, yc + q)) / (6 * 255);
          if (v > .55) g.dots.push([g.x + (xc - pad), g.base - (j + .5) * pitch]);
        }
      }
    }
    function buildModel(str, box) {
      const f = fitText(str, box.w, box.h);
      const fs = f.fs, asc = f.asc * fs, desc = f.desc * fs, capH = f.capH * fs, tr = TRACK * fs;
      const n = f.lines.length, blockH = n * (asc + desc) + (n - 1) * LGAP * fs;
      const R = clamp(Math.round(capH / 12), 6, 11), pitch = capH / R, bulbs = pitch >= 4.2;
      let y = box.y + (box.h - blockH) / 2;
      const glyphs = [], lines = [];
      f.lines.forEach((ln, li) => {
        const lw = lineW100(ln) * fs / 100;
        let x = box.x + (box.w - lw) / 2;
        const base = y + asc, L = { x0: x, x1: x + lw, top: y, base, bot: base + desc, g: [] };
        for (const ch of Array.from(ln)) {
          const adv = adv100(ch) * fs / 100;
          if (ch.trim()) { const g = { ch, x, adv, line: li, base }; sample(g, fs, pitch, bulbs); glyphs.push(g); L.g.push(g); }
          x += adv + tr;
        }
        lines.push(L);
        y += asc + desc + LGAP * fs;
      });
      let c = 0;
      glyphs.forEach(g => { g.c0 = c; c += g.cols; });
      return { str, fs, asc, desc, capH, pitch, bulbs, glyphs, lines, totalCols: c, n: glyphs.length, dots: glyphs.reduce((a, g) => a + g.dots.length, 0) };
    }

    // ---- Layout ----
    function layout(w, hh) { place(w, hh); drawStatic(); }
    function place(w, hh) {
      advCache = {};
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const g = G = { w, h: hh, btn, gap };
      g.crowd = crowdOn && hh >= 230 && w >= 240;
      g.crownOn = w >= 300 && hh >= 260;
      g.crowdH = g.crowd ? Math.round(Math.max(btn + gap * 2, Math.min(hh * .17, 170))) : 0;
      g.crownH = g.crownOn ? Math.round(clamp(Math.min(hh * .085, w * .075), 26, 64)) : 0;
      const m = Math.round(clamp(w * .028, 4, 40)), topM = Math.round(clamp(hh * .022, 4, 20));
      let sy = topM + (g.crownOn ? g.crownH * .8 : 0);
      let sb = g.crowd ? hh - g.crowdH : hh - Math.max(3, Math.round(gap * .6));
      const sw = w - m * 2;
      let sh = sb - sy;
      // In a tall window the sign keeps a sign's shape. The theater's doors fill the room below it.
      const maxH = Math.max(sw * .8, 120);
      g.room = 0;
      if (sh > maxH) { const extra = sh - maxH; sh = maxH; sy += extra * .2; sb = sy + sh; g.room = extra * .8; }
      const fr = Math.round(clamp(Math.min(sw, sh) * .055, 5, 30));
      Object.assign(g, { m, sx: m, sy, sw, sh, sb, fr });
      const ix0 = m + fr, ix1 = w - m - fr, iy0 = sy + fr, iy1 = sb - fr;
      const div = Math.max(2, Math.round(fr * .22));
      const padGuess = clamp(Math.min(ix1 - ix0, iy1 - iy0) * .05, 3, 30);
      let rbH = Math.round(clamp((iy1 - iy0) * .16, 18, 70));
      // With no crowd, the sign reaches the bottom and the window's buttons sit on its board. The letters stay above them.
      if (!g.crowd) rbH = Math.max(rbH, Math.ceil(iy1 - div - padGuess - (hh - gap - btn - 3)));
      g.board = { x: ix0, y: iy1 - rbH, w: ix1 - ix0, h: rbH };
      g.panel = { x: ix0, y: iy0, w: ix1 - ix0, h: iy1 - iy0 - rbH - div };
      g.div = div;
      const pad = Math.max(3, Math.min(padGuess, g.panel.h * .1));
      const box = { x: g.panel.x + pad, y: g.panel.y + pad, w: g.panel.w - pad * 2, h: g.panel.h - pad * 2 };
      g.box = box;
      M = buildModel(display(), box);
      g.pr = clamp(Math.min(w, hh) * .016, 3, 13);
      // The crowd.
      crits = [];
      if (g.crowd) {
        const r = C.rng(seed * 31 + 5), k = (g.crowdH - 3) / 128;
        const n = clamp(Math.floor(w / (96 * k)), 3, 14);
        const kinds = Object.keys(KINDS);
        for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
        for (let i = 0; i < n; i++) crits.push({ x: w * (i + .5) / n + (r() - .5) * (w / n) * .3, k: k * (.84 + .16 * r()), kind: kinds[i % kinds.length], bucket: r() < .3 });
        if (!crits.some(c => c.bucket)) crits[Math.floor(n / 2)].bucket = true;
      }
      popRest = [];
      if (g.crowd) {
        const r = C.rng(seed * 7 + 3), np = clamp(Math.round(w / 45), 8, 32);
        for (let i = 0; i < np; i++) popRest.push([w * (.03 + .94 * r()), hh - r() * g.crowdH * .22 - g.pr * .5, r() * 360]);
      }
      build();
    }

    // ---- Drawing ----
    function build() {
      const g = G, w = g.w, hh = g.h, fs = M.fs;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      let defs = `<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
        <linearGradient id="beamG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:var(--beam)" stop-opacity=".7"/><stop offset="1" style="stop-color:var(--beam)" stop-opacity="0"/></linearGradient>
        <linearGradient id="frameG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--frame)"/><stop offset="1" style="stop-color:var(--frame-2)"/></linearGradient>
        <linearGradient id="panelG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--panel)"/><stop offset="1" style="stop-color:var(--panel-2)"/></linearGradient>
        <linearGradient id="faceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--face-on-2)"/><stop offset="1" style="stop-color:var(--face-on)"/></linearGradient>
        <filter id="glowF" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="${n1(Math.max(1.2, fs * .05))}"/></filter>
        <clipPath id="clS"><rect id="clsR" x="0" y="0" width="0" height="0"/></clipPath>`;
      // Sky, stars, and the searchlights behind the sign.
      let sky = `<rect width="${w}" height="${hh}" fill="url(#skyG)"/>`;
      const rs = C.rng(seed * 3 + 1);
      let stars = '';
      for (let i = 0; i < Math.round(w * hh / 9000) + 8; i++) stars += circ(rs() * w, rs() * (g.sy + g.sh * .5), .5 + rs() * 1.2);
      sky += `<path d="${stars}" fill="var(--star)" opacity=".8"/>`;
      const L = Math.hypot(w, hh) * 1.15, b0 = Math.max(2, w * .005), b1 = L * .085;
      const beam = cls => `<g class="sweep ${cls}">${[[1, .2], [.6, .28], [.28, .5]].map(([k, o]) => `<path d="M${n1(-b0 * k)},0 L${n1(b0 * k)},0 L${n1(b1 * k)},${n1(-L)} L${n1(-b1 * k)},${n1(-L)} Z" fill="url(#beamG)" opacity="${o}"/>`).join('')}</g>`;
      sky += `<g id="beams"><g transform="translate(${n1(g.sx + g.sw * .17)} ${n1(g.sy + g.sh * .5)})">${beam('s1')}</g><g transform="translate(${n1(g.sx + g.sw * .83)} ${n1(g.sy + g.sh * .5)})">${beam('s2')}</g></g>`;
      // The theater's wall and doors.
      const wy = g.sy + g.sh * .45;
      let fac = `<rect x="0" y="${n1(wy)}" width="${w}" height="${n1(hh - wy)}" fill="var(--wall)"/>`;
      const np = Math.max(2, Math.round(w / 160));
      for (let i = 0; i <= np; i++) fac += `<rect x="${n1(w * i / np - w * .012)}" y="${n1(wy)}" width="${n1(w * .024)}" height="${n1(hh - wy)}" fill="var(--wall-2)"/>`;
      const dTop = g.sb + Math.max(6, g.fr * .6), dBot = hh - (g.crowd ? g.crowdH * .35 : 0);
      if (g.room > 40 && dBot - dTop > 46) {
        const dw = Math.min((dBot - dTop) * .5, (w - g.m * 2) / 5), dh = Math.min(dBot - dTop, dw * 2.2), nd = w > dw * 7 ? 4 : 2, dg = dw * .16, tot = nd * dw + (nd - 1) * dg;
        const dT = dBot - dh;
        fac += `<rect x="${n1(w / 2 - tot / 2 - dw * .2)}" y="${n1(dT - dw * .22)}" width="${n1(tot + dw * .4)}" height="${n1(dh + dw * .22)}" rx="${n1(dw * .1)}" fill="var(--wall-2)"/>`;
        for (let i = 0; i < nd; i++) {
          const x = w / 2 - tot / 2 + i * (dw + dg), fw = Math.max(2, dw * .07), dTop = dT;
          fac += `<rect x="${n1(x)}" y="${n1(dTop)}" width="${n1(dw)}" height="${n1(dh)}" rx="${n1(fw)}" fill="var(--door-frame)"/>` +
            `<rect x="${n1(x + fw)}" y="${n1(dTop + fw)}" width="${n1(dw - fw * 2)}" height="${n1(dh - fw)}" fill="var(--door)"/>` +
            `<rect x="${n1(x + dw * .2)}" y="${n1(dTop + dh * .12)}" width="${n1(dw * .6)}" height="${n1(dh * .5)}" rx="${n1(fw)}" fill="var(--door-glass)" opacity=".9"/>` +
            `<rect x="${n1(x + dw * .2)}" y="${n1(dTop + dh * .68)}" width="${n1(dw * .6)}" height="${n1(Math.max(2, dh * .04))}" rx="2" fill="var(--door-frame)"/>`;
        }
      }
      // The sign.
      const { sx, sy, sw, sh, fr } = g;
      let sign = `<rect x="${n1(sx + fr * .2)}" y="${n1(sy + fr * .45)}" width="${n1(sw)}" height="${n1(sh)}" rx="${n1(fr * .7)}" fill="#000" opacity=".22"/>` +
        `<rect x="${n1(sx)}" y="${n1(sy)}" width="${n1(sw)}" height="${n1(sh)}" rx="${n1(fr * .7)}" fill="url(#frameG)" stroke="var(--frame-edge)" stroke-width="1.5"/>` +
        `<rect x="${n1(g.panel.x)}" y="${n1(g.panel.y)}" width="${n1(g.panel.w)}" height="${n1(sh - fr * 2)}" rx="${n1(Math.max(2, fr * .25))}" fill="url(#panelG)" stroke="var(--trim)" stroke-width="${n1(Math.max(1.5, fr * .14))}"/>` +
        `<rect x="${n1(g.board.x)}" y="${n1(g.board.y - g.div)}" width="${n1(g.board.w)}" height="${n1(g.div)}" fill="var(--trim)"/>` +
        `<rect x="${n1(g.board.x)}" y="${n1(g.board.y)}" width="${n1(g.board.w)}" height="${n1(g.board.h)}" fill="var(--board)"/>` +
        `<path d="M${n1(g.board.x)},${n1(g.board.y + g.board.h * .14)}h${n1(g.board.w)}M${n1(g.board.x)},${n1(g.board.y + g.board.h * .86)}h${n1(g.board.w)}" stroke="var(--board-line)" stroke-width="${n1(Math.max(1, g.board.h * .05))}"/>`;
      // Bulbs around the frame.
      const bt = fr * .5, bx0 = sx + bt, by0 = sy + bt, bw = sw - fr, bh = sh - fr;
      const sp = clamp(fr * 1.35, 8, 46), nx = Math.max(2, Math.round(bw / sp)), ny = Math.max(1, Math.round(bh / sp));
      const pts = [];
      for (let i = 0; i < nx; i++) pts.push([bx0 + bw * i / nx, by0]);
      for (let i = 0; i < ny; i++) pts.push([bx0 + bw, by0 + bh * i / ny]);
      for (let i = 0; i < nx; i++) pts.push([bx0 + bw - bw * i / nx, by0 + bh]);
      for (let i = 0; i < ny; i++) pts.push([bx0, by0 + bh - bh * i / ny]);
      const br = Math.max(1.4, fr * .24);
      const bbs = pts.map((p, i) => `<circle class="bb" cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(br)}"/><circle class="bf p${i % 3}" cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(br * .96)}"/>`).join('');
      // The letters: dark ones underneath, lit ones on top, uncovered from the left.
      let off = '', on = '';
      const rOff = M.pitch * .3, rOn = M.pitch * .37, pad = fs * .2, fsA = `font-size="${n1(fs)}"`;
      M.lines.forEach((Ln, i) => {
        const texts = Ln.g.map(gl => `<text x="${n1(gl.x)}" y="${n1(gl.base)}">${esc(gl.ch)}</text>`).join('');
        const dots = Ln.g.flatMap(gl => gl.dots);
        defs += `<clipPath id="cl${i}"><rect id="clr${i}" x="${n1(Ln.x0 - pad)}" y="${n1(Ln.top - pad)}" width="0" height="${n1(Ln.bot - Ln.top + pad * 2)}"/></clipPath>`;
        if (secret) off += `<g class="slots">${Ln.g.map(gl => `<rect class="slot" x="${n1(gl.ink0)}" y="${n1(gl.base + Math.max(1, M.desc * .25))}" width="${n1(gl.ink1 - gl.ink0)}" height="${n1(Math.max(2, fs * .05))}" rx="${n1(Math.max(1, fs * .025))}"/>`).join('')}</g>`;
        else off += `<g class="off"><g class="gl face-off" ${fsA} stroke-width="${n1(fs * .02)}">${texts}</g>` +
          (dots.length ? `<path class="b-off" d="${dots.map(d => circ(d[0], d[1], rOff)).join('')}"/><path class="b-hi" d="${dots.map(d => circ(d[0] - rOff * .3, d[1] - rOff * .3, rOff * .32)).join('')}"/>` : '') + '</g>';
        Ln.onInner = `<g class="gl glow" ${fsA} filter="url(#glowF)">${texts}</g><g class="gl face-on" ${fsA} stroke-width="${n1(fs * .024)}">${texts}</g>` +
          (dots.length ? `<path class="b-on" d="${dots.map(d => circ(d[0], d[1], rOn)).join('')}"/><path class="b-core" d="${dots.map(d => circ(d[0], d[1], rOn * .46)).join('')}"/>` : '');
        on += `<g class="on" clip-path="url(#cl${i})">${Ln.onInner}</g>`;
      });
      // A box around the letters' ink, for tests: a text element's own box is taller than its letters.
      const gs = M.glyphs, ink = gs.length ? `<rect id="ink" x="${n1(Math.min(...gs.map(q => q.ink0)))}" y="${n1(Math.min(...gs.map(q => q.top)))}" width="${n1(Math.max(...gs.map(q => q.ink1)) - Math.min(...gs.map(q => q.ink0)))}" height="${n1(Math.max(...gs.map(q => q.bot)) - Math.min(...gs.map(q => q.top)))}" fill="none" pointer-events="none"/>` : '';
      // The crowd.
      const rimPx = clamp(hh * .0035, 1.6, 3.5);
      const crowd = crits.map((c, i) => {
        const k = KINDS[c.kind](), sil = [BODY, ...k.sil].map(d => `<path d="${d}"/>`).join(''), arms = ARMS.map(d => `<path class="arm" d="${d}"/>`).join('');
        return `<g transform="translate(${n1(c.x)} ${n1(hh + 3)}) scale(${c.k.toFixed(3)})"><g class="hop" data-i="${i}" style="animation-delay:${(-(i * .37) % 1.3).toFixed(2)}s">` +
          `<g class="rim" stroke-width="${n1(rimPx * 2 / c.k)}">${arms}${sil}</g><g class="sil">${arms}${sil}</g>${k.acc || ''}${c.bucket ? BUCKET : ''}</g></g>`;
      }).join('');
      svg.innerHTML = `<defs>${defs}</defs>${sky}<g id="facade">${fac}</g><g id="signG">${sign}<g id="bbs">${bbs}</g>` +
        `<g id="letters">${off}${on}<g id="sput" clip-path="url(#clS)" style="opacity:0"></g>${ink}</g></g><g id="crownG"></g><g id="crowd">${crowd}</g><g id="pops"></g>`;
      E.letters = svg.querySelector('#letters'); E.bbs = svg.querySelector('#bbs'); E.crownG = svg.querySelector('#crownG');
      E.crowd = svg.querySelector('#crowd'); E.pops = svg.querySelector('#pops'); E.sput = svg.querySelector('#sput'); E.clsR = svg.querySelector('#clsR');
      E.clr = M.lines.map((Ln, i) => svg.querySelector('#clr' + i));
      E.bf = [...svg.querySelectorAll('.bf')].map((el, i) => ({ el, x: pts[i][0], y: pts[i][1] }));
    }

    // How far the light reaches on one line, for a count of lit columns.
    function clipX(Ln, c) {
      const gs = Ln.g, pad = M.fs * .2;
      if (!gs.length) return Ln.x0 - pad;
      const f = gs[0], l = gs[gs.length - 1];
      if (c <= f.c0 + 1e-6) return Ln.x0 - pad;
      if (c >= l.c0 + l.cols - 1e-6) return Ln.x1 + pad;
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i];
        if (c < g.c0 + g.cols - 1e-6) {
          const r = c - g.c0;
          return r <= 1e-6 ? (gs[i - 1].ink1 + g.ink0) / 2 : g.colX0 + r * g.pitch;
        }
      }
      return Ln.x1 + pad;
    }
    function setLit(c) {
      litC = c;
      M.lines.forEach((Ln, i) => E.clr[i].setAttribute('width', n1(Math.max(0, clipX(Ln, c) - (Ln.x0 - M.fs * .2)))));
      E.crowd.style.setProperty('--rimO', (.12 + .88 * (M.totalCols ? c / M.totalCols : 0)).toFixed(3));
    }
    // Lit columns at a step. A goal with fewer steps than letters lights whole letters. A bigger goal lights columns of bulbs.
    function target(k) {
      if (!M.n) return 0;
      if (k >= S.goal) return M.totalCols;
      if (S.goal <= M.n) { const Lk = Math.round(k * M.n / S.goal); return Lk >= M.n ? M.totalCols : M.glyphs[Lk].c0; }
      return M.totalCols >= S.goal ? Math.round(k * M.totalCols / S.goal) : k * M.totalCols / S.goal;
    }
    const glyphAt = c => M.glyphs.find(g => c < g.c0 + g.cols - 1e-6) || M.glyphs[M.glyphs.length - 1];

    function drawCrown(txt, animate) {
      if (!G.crownOn) { crownEl.hidden = true; E.crownG.innerHTML = ''; return; }
      const ch = G.crownH, fsC = ch * .48;
      cx.font = font(fsC, 850);
      const cw = Math.round(clamp(cx.measureText(txt).width + ch * 1.5, ch * 3.2, G.sw * .8));
      const x = G.w / 2 - cw / 2, y = G.sy + G.fr * .8 - ch, r = ch * .3, br = Math.max(1.2, ch * .05), ins = ch * .085;
      let o = `<rect x="${n1(x)}" y="${n1(y)}" width="${cw}" height="${ch}" rx="${n1(r)}" fill="url(#frameG)" stroke="var(--trim)" stroke-width="${n1(Math.max(1.5, ch * .05))}"/>` +
        `<rect x="${n1(x + ch * .17)}" y="${n1(y + ch * .17)}" width="${n1(cw - ch * .34)}" height="${n1(ch * .66)}" rx="${n1(r * .55)}" fill="var(--panel)"/>`;
      const nb = Math.max(4, Math.round((cw - r * 1.4) / (ch * .3)));
      for (let i = 0; i <= nb; i++) for (const yy of [y + ins, y + ch - ins]) {
        const bx = x + r * .7 + (cw - r * 1.4) * i / nb;
        o += `<circle class="bb" cx="${n1(bx)}" cy="${n1(yy)}" r="${n1(br)}"/><circle class="bf p${i % 3}" cx="${n1(bx)}" cy="${n1(yy)}" r="${n1(br)}"/>`;
      }
      E.crownG.innerHTML = o;
      Object.assign(crownEl.style, { left: n1(x + ch * .3) + 'px', top: n1(y + ch * .17) + 'px', width: n1(cw - ch * .6) + 'px', height: n1(ch * .66) + 'px' });
      crownEl.innerHTML = '';
      const span = h('span', { text: txt });
      crownEl.appendChild(span);
      crownEl.hidden = false;
      C.fit(crownEl, fsC, 9);
      if (animate) span.classList.add('popIn');
    }
    // The board under the letters shows the count. At the goal, a small window with no top sign shows "Showtime!" there.
    function syncCount(flip) {
      const atGoal = S.count === S.goal, b = G.board;
      let x0 = b.x + 4, x1 = b.x + b.w - 4;
      if (!G.crowd) {
        const left = G.gap + G.btn + 6, right = G.gap + (atGoal ? Math.max(G.btn, C.againWidth()) : G.btn) + 6;
        x0 = Math.max(x0, left); x1 = Math.min(x1, G.w - right);
        if (!atGoal) { const mm = Math.max(x0 - b.x, b.x + b.w - x1); x0 = b.x + mm; x1 = b.x + b.w - mm; }
      }
      const of = t('of', { n: S.count, goal: S.goal });
      const tries = showtime && !G.crownOn ? [t('marquee.showtime'), of] : [of];
      Object.assign(countEl.style, { left: n1(x0) + 'px', top: n1(b.y + b.h * .14) + 'px', width: n1(Math.max(0, x1 - x0)) + 'px', height: n1(b.h * .72) + 'px' });
      countEl.hidden = x1 - x0 < 24;
      if (countEl.hidden) return;
      for (const txt of tries) {
        countEl.innerHTML = '';
        const span = h('span', { text: txt });
        countEl.appendChild(span);
        C.fit(countEl, Math.min(b.h * .62, 64), 9);
        if (countEl.scrollWidth <= countEl.clientWidth + 1) { if (flip) span.classList.add('flip'); return; }
      }
      countEl.hidden = true;
    }
    function drawPopsStatic() {
      E.pops.innerHTML = popRest.map(p => `<g class="pc" transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(p[2])})">${pcSvg(G.pr)}</g>`).join('');
    }
    function setShow(on) { showtime = on; svg.classList.toggle('show', on); }
    function cancelFx() {
      fx++;
      if (wipe) { wipe.cancel(); wipe = null; }
      clearInterval(sputT); clearTimeout(sputT0);
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      E.letters.style.opacity = ''; E.bbs.style.opacity = '';
    }
    function drawStatic() {
      cancelFx();
      setShow(S.count === S.goal);
      setLit(target(S.count));
      drawCrown(showtime ? t('marquee.showtime') : t('marquee.soon'), false);
      syncCount(false);
      if (showtime) drawPopsStatic(); else E.pops.innerHTML = '';
      sputter();
      // A redraw in the middle of the show stops it. The goal still gets its Again button.
      if (S.count === S.goal) C.showAgain(0);
    }
    // One step before the goal, the dark letters that are left sputter now and then, trying to come on.
    function sputter() {
      clearInterval(sputT); clearTimeout(sputT0);
      E.sput.innerHTML = ''; E.sput.style.opacity = '0';
      if (S.rm || S.count !== S.goal - 1 || S.count === 0 || !M.n) return;
      const gl = glyphAt(litC + 1e-3), Ln = M.lines[gl.line], x = clipX(Ln, litC), pad = M.fs * .2;
      E.sput.innerHTML = Ln.onInner;
      Object.entries({ x: n1(x), y: n1(Ln.top - pad), width: n1(Math.max(0, Ln.x1 + pad - x)), height: n1(Ln.bot - Ln.top + pad * 2) }).forEach(([k, v]) => E.clsR.setAttribute(k, v));
      const go = () => { if (S.rm || S.count !== S.goal - 1) return clearInterval(sputT); E.sput.animate([{ opacity: 0 }, { opacity: .55, offset: .12 }, { opacity: 0, offset: .26 }, { opacity: .35, offset: .45 }, { opacity: 0 }], { duration: 650 }); };
      sputT0 = setTimeout(() => { go(); sputT = setInterval(go, 3200); }, 1300);
    }

    // ---- Motion ----
    function lap(x, y) {
      if (S.rm || !E.bf.length) return;
      let i0 = 0, best = 1e9;
      E.bf.forEach((b, i) => { const d = Math.hypot(b.x - x, b.y - y); if (d < best) { best = d; i0 = i; } });
      const n = E.bf.length, per = 520 / (n / 2);
      E.bf.forEach((b, i) => { const d = Math.min((i - i0 + n) % n, (i0 - i + n) % n); b.el.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 320, delay: d * per, easing: 'ease-out' }); });
    }
    function hop(x) {
      if (S.rm || !crits.length) return;
      let bi = 0;
      crits.forEach((c, i) => { if (Math.abs(c.x - x) < Math.abs(crits[bi].x - x)) bi = i; });
      const el = E.crowd.querySelector(`.hop[data-i="${bi}"]`);
      if (el) el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)', offset: .4 }, { transform: 'translateY(0)' }], { duration: 400, easing: 'ease-out' });
    }
    function crowdJump() {
      if (S.rm) return;
      E.crowd.querySelectorAll('.hop').forEach((el, i) => el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-34px)', offset: .25 }, { transform: 'translateY(0)', offset: .5 }, { transform: 'translateY(-20px)', offset: .72 }, { transform: 'translateY(0)' }],
        { duration: 1000, delay: (i % 4) * 70, easing: 'ease-in-out' }));
    }
    function popcornBurst() {
      const pr = G.pr, r = Math.random;
      const src = crits.filter(c => c.bucket).map(c => [c.x + 50 * c.k, G.h - 120 * c.k]);
      if (!src.length) for (let i = 0; i < 4; i++) src.push([G.w * (.15 + .7 * i / 3), G.h + pr]);
      const list = popRest.length ? popRest : Array.from({ length: 16 }, () => [G.w * (.05 + .9 * r()), G.h + pr * 4, r() * 360]);
      E.pops.innerHTML = list.map(() => `<g class="pc">${pcSvg(pr)}</g>`).join('');
      [...E.pops.children].forEach((el, i) => {
        const [x0, y0] = src[i % src.length], [x1, y1, rot] = list[i];
        const apex = Math.max(pr * 2, Math.min(y0, y1) - G.h * (.3 + .4 * r())), A = (y0 + y1) / 2 - apex;
        const kf = [];
        for (let j = 0; j <= 12; j++) {
          const u = j / 12, x = x0 + (x1 - x0) * u, y = (1 - u) * y0 + u * y1 - 4 * A * u * (1 - u);
          kf.push({ transform: `translate(${n1(x)}px, ${n1(y)}px) rotate(${n1(rot * u)}deg) scale(${u < .12 ? (.4 + 5 * u).toFixed(2) : 1})` });
        }
        const an = el.animate(kf, { duration: 1300 + r() * 500, delay: i * 28, fill: 'both' });
        an.onfinish = () => { el.setAttribute('transform', `translate(${n1(x1)} ${n1(y1)}) rotate(${n1(rot)})`); an.cancel(); };
      });
    }
    async function flicker(a, b, g, f) {
      for (const [ms, v] of [[40, a], [50, b], [50, a], [80, b]]) { await sleep(ms); if (!live(g, f)) return false; setLit(v); }
      tink();
      return true;
    }
    function stepAnim(dir) {
      const g = C.gen(), f = ++fx, c1 = target(S.count), c0 = litC;
      if (wipe) { wipe.cancel(); wipe = null; }
      clearInterval(sputT); clearTimeout(sputT0); E.sput.style.opacity = '0';
      syncCount(true);
      if (S.rm) { setLit(c1); sputter(); if (dir > 0) clack(); else fizz(); return; }
      if (dir > 0) {
        C.busy(780);
        clack();
        const gl = glyphAt(Math.max(0, c1 - 1e-3));
        lap(gl.colX0 + gl.cols * gl.pitch / 2, gl.base - M.capH / 2);
        hop(gl.colX0 + gl.cols * gl.pitch / 2);
        wipe = C.tween(340, e => setLit(c0 + (c1 - c0) * e), C.ease.out);
        wipe.then(ok => { if (!ok || !live(g, f)) return; flicker(c0, c1, g, f).then(done => { if (done && live(g, f)) sputter(); }); });
      } else {
        C.busy(420);
        fizz();
        wipe = C.tween(260, e => setLit(c0 + (c1 - c0) * e), C.ease.out);
        wipe.then(ok => { if (ok && live(g, f)) sputter(); });
      }
    }
    async function finale() {
      const g = C.gen(), T = M.totalCols, c0 = litC;
      cancelFx();
      const f = fx;
      syncCount(false);
      if (S.rm) { setLit(T); setShow(true); drawCrown(t('marquee.showtime'), false); syncCount(false); drawPopsStatic(); chime(); C.showAgain(0); return; }
      C.busy(3900);
      clack();
      // The last letters take their time: they sputter, then catch.
      wipe = C.tween(420, e => setLit(c0 + (T - c0) * e), C.ease.out);
      if (!(await wipe) || !live(g, f)) return;
      for (const [ms, v] of [[80, c0], [70, T], [110, c0], [160, T]]) { await sleep(ms); if (!live(g, f)) return; setLit(v); if (v === T) tink(); }
      await sleep(320); if (!live(g, f)) return;
      // The whole sign goes dark for a breath, then blazes back on.
      E.letters.style.opacity = '.12'; E.bbs.style.opacity = '.25';
      await sleep(260); if (!live(g, f)) return;
      E.letters.style.opacity = ''; E.bbs.style.opacity = '';
      fanfare();
      E.letters.animate([{ opacity: 1 }, { opacity: .4, offset: .25 }, { opacity: 1, offset: .5 }, { opacity: .4, offset: .75 }, { opacity: 1 }], { duration: 760 });
      setShow(true);
      drawCrown(t('marquee.showtime'), true);
      syncCount(true);
      crowdJump();
      await sleep(160); if (!live(g, f)) return;
      popcornBurst();
      pops(14, .1);
      await sleep(1500); if (!live(g, f)) return;
      C.showAgain(200);
    }
    function againAnim() {
      // A new show, with a new crowd. The letters go dark, and the popcorn goes.
      const g = C.gen(), c0 = litC, floor = E.pops.innerHTML;
      place(G.w, G.h);
      cancelFx();
      const f = fx;
      setShow(false);
      setLit(c0); E.pops.innerHTML = floor;
      drawCrown(t('marquee.soon'), !S.rm);
      syncCount(true);
      if (S.rm) { E.pops.innerHTML = ''; setLit(0); return; }
      C.busy(800);
      powerDown();
      E.crowd.animate([{ transform: `translateY(${G.crowdH}px)` }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
      E.pops.querySelectorAll('.pc').forEach(p => p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }));
      wipe = C.tween(650, e => setLit(c0 * (1 - e)), C.ease.inOut);
      wipe.then(ok => { if (ok && live(g, f)) { E.pops.innerHTML = ''; setLit(0); } });
    }

    // ---- Sounds: a relay clack and a hum, a fizz, a fanfare, and popcorn ----
    function clack() {
      C.snd.noise({ type: 'lowpass', freq: 1400, dur: .045, vol: .09 });
      C.snd.tone({ f: 110, type: 'sawtooth', lp: 420, dur: .32, vol: .04, at: .02 });
    }
    const tink = () => C.snd.tone({ f: 2500 + Math.random() * 300, type: 'triangle', dur: .07, vol: .035 });
    function fizz() { C.snd.noise({ freq: 3200, freq2: 700, q: 1.4, dur: .22, vol: .045 }); C.snd.tone({ f: 520, f2: 170, type: 'triangle', dur: .22, vol: .035 }); }
    function powerDown() { C.snd.tone({ f: 220, f2: 70, type: 'sawtooth', lp: 500, dur: .6, vol: .05 }); }
    function fanfare() {
      const brass = (f, at, dur, vol = .042) => [-7, 7].forEach(dt => C.snd.tone({ f, type: 'sawtooth', lp: 2200, dur, vol, at, detune: dt, attack: .02 }));
      [[392, 0], [523.25, .13], [659.25, .26]].forEach(([f, at]) => brass(f, at, .17));
      [523.25, 659.25, 783.99, 1046.5].forEach(f => brass(f, .42, 1.4, .032));
      C.snd.noise({ type: 'highpass', freq: 5000, dur: 1, vol: .02, at: .42 });
    }
    function pops(n, at0 = 0) { for (let i = 0; i < n; i++) C.snd.noise({ freq: 1200 + Math.random() * 1800, q: 4, dur: .035, vol: .08, at: at0 + i * .08 + Math.random() * .05 }); }
    function chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .05, dur: 1.4 })); }

    return {
      round() { seed = C.seed(); },
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { cancelFx(); setShow(false); drawCrown(t('marquee.soon'), false); E.pops.innerHTML = ''; }
        stepAnim(o.dir);
      },
      bump(dir) {
        if (dir > 0 && showtime && !S.rm) { crowdJump(); lap(G.w / 2, G.sy); pops(5); }
      },
      motion() { drawStatic(); },
      state() {
        return { secret, crowd: crowdOn && !!crits.length, text: M ? M.str : '', letters: M ? M.n : 0, cols: M ? M.totalCols : 0,
          lit: Math.round(litC * 100) / 100, target: M ? target(S.count) : 0, showtime, fs: M ? Math.round(M.fs) : 0, bulbs: M ? M.bulbs : false,
          dots: M ? M.dots : 0, lines: M ? M.lines.length : 0, crown: !crownEl.hidden, crownText: crownEl.textContent, countText: countEl.hidden ? '' : countEl.textContent,
          pops: E.pops ? E.pops.children.length : 0, critters: crits.length };
      }
    };
  }
});
