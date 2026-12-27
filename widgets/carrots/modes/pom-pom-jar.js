/*
 * Pom-pom jar.
 * Each tap drops one fuzzy pom-pom into a glass jar. They land in rows of ten, one color per ten, so the class
 * counts by tens: each full ten lights up its mark on the jar. Wide windows use rows of ten, tall ones ten frames.
 * One step before the goal, googly eyes peek out of the jar. At the goal, each ten squeezes into one big pom-pom,
 * the big pom-poms and the ones hop out, a head pops up, and they make a googly-eyed caterpillar: tens and ones.
 */
Carrots.mode({
  key: 'pom-pom-jar',
  css: `
    /* ---- Pom-pom jar ---- */
    :root {
      --wall-1: #fff8ef; --wall-2: #f3e5d1; --dot: rgba(196, 150, 96, .16);
      --mat: #28754f; --mat-line: rgba(255, 255, 255, .15); --mat-edge: #1c583b; --count: #fffdf6; --shadow: rgba(60, 35, 10, .16);
      --glass: rgba(206, 234, 248, .34); --glass-edge: #86aec3; --glass-hi: rgba(255, 255, 255, .8);
      --slot: rgba(120, 92, 62, .3); --slot-fill: rgba(120, 92, 62, .06); --mark: #5b4a3a; --gold: #c06e00; --twine: #b8925f;
    }
    :root[data-dark="1"] {
      --wall-1: #262440; --wall-2: #14131f; --dot: rgba(255, 255, 255, .045);
      --mat: #1d5a40; --mat-line: rgba(255, 255, 255, .11); --mat-edge: #123a29; --count: #f0fff7; --shadow: rgba(0, 0, 0, .4);
      --glass: rgba(150, 196, 228, .12); --glass-edge: #7fa3ba; --glass-hi: rgba(255, 255, 255, .38);
      --slot: rgba(255, 255, 255, .22); --slot-fill: rgba(255, 255, 255, .04); --mark: #d9d3ea; --gold: #fbbf24; --twine: #8f816f;
    }
    #win {
      background: radial-gradient(circle at 50% 50%, var(--dot) 0 2.4px, transparent 2.9px) 0 0 / 26px 26px,
        radial-gradient(120% 100% at 50% 28%, var(--wall-1), var(--wall-2));
    }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; color: var(--count); font-weight: 800; font-variant-numeric: tabular-nums; pointer-events: none;
      text-shadow: 0 1px 0 rgba(0, 0, 0, .22);
    }
    #count.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    .mk { fill: var(--mark); opacity: .4; font-weight: 800; }
    .mk.done { opacity: 1; }
    .mk.goal { fill: var(--gold); opacity: 1; font-weight: 900; }
    .bob { animation: bob 1.5s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translateY(0); } to { transform: translateY(var(--bob, -4px)); } }
    .pupil { animation: googly 3.4s ease-in-out infinite; }
    @keyframes googly { 0%, 100% { transform: rotate(0deg); } 14% { transform: rotate(40deg); } 21% { transform: rotate(-24deg); } 27% { transform: rotate(12deg); } 33%, 62% { transform: rotate(0deg); } 70% { transform: rotate(-36deg); } 77% { transform: rotate(18deg); } 84% { transform: rotate(-6deg); } }
    .ant { animation: sway 2.3s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
    body.rm .bob, body.rm .pupil, body.rm .ant, body.rm #count.pop { animation: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    // One color for each ten. The caterpillar's head is green.
    const COLORS = ['#ef4444', '#fb923c', '#facc15', '#3b82f6', '#a855f7', '#f472b6', '#14b8a6', '#f4f1ea', '#38bdf8', '#b7791f'];
    const HEAD = '#78c043', ANT = '#f06aa8', TIP = 2;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const hexRgb = x => { const v = parseInt(x.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
    const mix = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const lum = x => { const [r, g, b] = hexRgb(x); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
    const arrange = C.opt('arrange');
    let G = null, epoch = 0, E = {}, poms = [], parts = [], catOn = false, peekOn = false;

    // ---- A pom-pom: a fuzzy ball of yarn tufts, drawn once per color and reused ----
    function pomSym(id, base, seed) {
      const lt = mix(base, '#ffffff', .5), dk = mix(base, '#000000', .36), md = mix(base, '#000000', .16), r = C.rng(seed);
      const P = (x, y) => n1(x) + ',' + n1(y);
      const ring = (n, r0, r1, j, off) => { let o = ''; for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2 + (r() - .5) * .1, e = r1 + r() * j; o += `M${P(Math.cos(a) * r0, Math.sin(a) * r0)}L${P(Math.cos(a) * e, Math.sin(a) * e)}`; } return o; };
      // Short tufts on the face, light ones toward the top left and dark ones toward the bottom right.
      const tufts = (n, cx, cy, spread) => { let o = ''; for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * spread, x = clamp(cx + Math.cos(a) * rr, -32, 32), y = clamp(cy + Math.sin(a) * rr, -32, 32), b = r() * Math.PI * 2, l = 2.5 + r() * 2.5; o += `M${P(x - Math.cos(b) * l, y - Math.sin(b) * l)}L${P(x + Math.cos(b) * l, y + Math.sin(b) * l)}`; } return o; };
      return `<radialGradient id="${id}g" cx="38%" cy="34%" r="72%"><stop offset="0" stop-color="${lt}"/><stop offset=".5" stop-color="${base}"/><stop offset="1" stop-color="${md}"/></radialGradient>
        <symbol id="${id}" viewBox="-50 -50 100 100" overflow="visible">
          <path d="${ring(64, 30, 41.5, 5, 0)}" stroke="${dk}" stroke-width="5.4" stroke-linecap="round"/>
          <circle r="40" fill="url(#${id}g)"/>
          <path d="${ring(64, 28, 38.5, 5, .5)}" stroke="${md}" stroke-width="5.2" stroke-linecap="round"/>
          <path d="${ring(56, 26, 36, 4.5, .25)}" stroke="${base}" stroke-width="5" stroke-linecap="round"/>
          <path d="${ring(30, 30, 37, 4, .7)}" stroke="${lt}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
          <path d="${tufts(38, -10, -10, 24)}" stroke="${lt}" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
          <path d="${tufts(30, 6, 6, 28)}" stroke="${md}" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>
          <path d="${tufts(10, 12, 12, 18)}" stroke="${dk}" stroke-width="2.2" stroke-linecap="round" opacity=".22"/>
        </symbol>`;
    }
    const DEFS = `<defs>${COLORS.map((c, i) => pomSym('pp' + i, c, 101 + i * 37)).join('')}${pomSym('ppH', HEAD, 999)}</defs>`;
    // Turns are kept to quarter turns and a little more, so each pom-pom's box stays the size it looks.
    const pomUse = (sym, r, rot = 0) => `<use href="#${sym}" x="${n1(-r)}" y="${n1(-r)}" width="${n1(r * 2)}" height="${n1(r * 2)}"${rot ? ` transform="rotate(${Math.round(rot)})"` : ''}/>`;
    // Googly eyes: the pupil hangs low and swings.
    const googly = (x, y, r) => `<g transform="translate(${n1(x)} ${n1(y)})"><circle r="${n1(r)}" fill="#fff" stroke="#1d1d1f" stroke-width="${n1(Math.max(.8, r * .13))}"/>
        <g class="pupil"><circle cx="${n1(-r * .16)}" cy="${n1(r * .34)}" r="${n1(r * .5)}" fill="#141414"/></g>
        <ellipse cx="${n1(-r * .32)}" cy="${n1(-r * .42)}" rx="${n1(r * .32)}" ry="${n1(r * .17)}" fill="#fff" opacity=".85" transform="rotate(-20 ${n1(-r * .32)} ${n1(-r * .42)})"/></g>`;

    // ---- Fitting the jar to the window ----
    function fitJar(arr, aw, ah, small) {
      const goal = S.goal, tens = Math.ceil(goal / 10), full = Math.floor(goal / 10), rem = goal % 10;
      const cols = arr === 'ten' ? 10 : 5, rows = arr === 'ten' ? tens : full * 2 + Math.ceil(rem / 5);
      const RH = .9, TG = arr === 'frame' ? .24 : 0, contentU = (rows - 1) * RH + 1 + (tens - 1) * TG, hU = contentU + 1.6;
      const k = small ? .97 : .88;
      const at = lm => Math.min(aw * k / (cols + .5 + 2 * lm), ah / hU);
      let labels = true, d = at(1.1);
      if (d * .4 < 11) { labels = false; d = at(.06); }
      return { arr, cols, rows, tens, full, rem, RH, TG, contentU, d, labels };
    }
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const rowH = Math.round(Math.max(btn + 8, clamp(hh * .12, 24, 96)));
      win.style.setProperty('--btn-bottom', n1((rowH - btn) / 2) + 'px');
      const top = Math.round(clamp(hh * .05, 6, 40)), bottom = hh - rowH, side = Math.round(clamp(w * .03, 4, 40));
      G = { W: w, H: hh, btn, gap, rowH, top, bottom, side, availW: w - side * 2, availH: bottom - top };
      const small = w < 520;
      const A = fitJar('ten', G.availW, G.availH, small), B = fitJar('frame', G.availW, G.availH, small);
      Object.assign(G, arrange === 'ten' ? A : arrange === 'frame' ? B : (A.d >= B.d * .8 ? A : B));
      const d = G.d, wt = Math.max(1.5, d * .09), iw = G.cols * d + d * .3, BW = iw + wt * 2, ow = Math.max(1.5, d * .07);
      const J = { wt, ow, cx: w / 2 };
      J.L = J.cx - BW / 2; J.R = J.cx + BW / 2; J.B = bottom - ow / 2 - 1;
      J.iL = J.L + wt; J.iR = J.R - wt; J.iB = J.B - d * .2;
      J.bodyTop = J.iB - G.contentU * d - d * .4;
      const inset = Math.min(d * .75, BW * .1);
      J.neckL = J.L + inset; J.neckR = J.R - inset; J.neckBot = J.bodyTop - d * .42; J.yTop = J.neckBot - d * .48;
      J.rb = Math.min(d * .7, BW * .2);
      G.J = J;
      // Where each pom-pom sits: rows of ten, or ten frames of two rows of five. A little wobble makes them look real.
      const pad = (iw - G.cols * d) / 2;
      G.slots = [];
      for (let i = 0; i < S.goal; i++) {
        const ten = Math.floor(i / 10), k = i % 10, r = C.rng(977 + i * 7919);
        const row = G.arr === 'ten' ? ten : ten * 2 + Math.floor(k / 5), col = G.arr === 'ten' ? k : k % 5;
        const cy = J.iB - d * .5 - row * G.RH * d - ten * G.TG * d;
        G.slots.push({ ten, k, row, cx: J.iL + pad + (col + .5) * d, cy, x: J.iL + pad + (col + .5) * d + (r() - .5) * d * .1, y: cy + (r() - .5) * d * .08, s: .96 + r() * .1, rot: Math.floor(r() * 4) * 90 + (r() - .5) * 24 });
      }
      G.cat = catGeom();
      build();
      drawStatic();
    }
    // The caterpillar: a head, one big pom-pom for each ten, then the ones as a tail.
    function catGeom() {
      const n = Math.floor(S.goal / 10), m = S.goal % 10, oneU = n ? .46 : .62;
      const list = [{ kind: 'head', u: 1.12 }];
      for (let j = 0; j < n; j++) list.push({ kind: 'seg', u: 1, j });
      for (let k = 0; k < m; k++) list.push({ kind: 'one', u: oneU, k });
      let x = 0;
      list.forEach((p, i) => { if (i) { const q = list[i - 1], f = p.kind === 'one' ? (q.kind === 'one' ? .92 : .86) : .8; x += (q.u / 2 + p.u / 2) * f; } p.xu = x; });
      const last = list[list.length - 1], Lu = last.xu + last.u / 2 + .58, hU = 2.12;
      const D = Math.max(8, Math.min(G.availW * .94 / Lu, G.availH * .74 / hU, G.d * 2.2));
      const x0 = G.W / 2 - Lu * D / 2 + .58 * D, base = G.bottom - 3;
      list.forEach((p, i) => {
        p.D = p.u * D; p.x = x0 + p.xu * D;
        // A gentle wave along the body. It only lifts, so every foot stays on the mat.
        const lift = (.5 + .5 * Math.sin(i * 1.15 + .4)) * .07 * D;
        p.y = p.kind === 'head' ? base - .86 * D : p.kind === 'seg' ? base - .66 * D - lift : base - p.D * .53 - .02 * D - lift * .4;
      });
      return { n, m, D, list, Lu };
    }

    // ---- Drawing ----
    function jarPath(J, close) {
      const sh = J.bodyTop - J.neckBot, r = J.rb;
      return `M${n1(J.neckL)},${n1(J.yTop)} L${n1(J.neckL)},${n1(J.neckBot)} C${n1(J.neckL)},${n1(J.neckBot + sh * .6)} ${n1(J.L)},${n1(J.bodyTop - sh * .3)} ${n1(J.L)},${n1(J.bodyTop + sh * .25)} L${n1(J.L)},${n1(J.B - r)} Q${n1(J.L)},${n1(J.B)} ${n1(J.L + r)},${n1(J.B)} L${n1(J.R - r)},${n1(J.B)} Q${n1(J.R)},${n1(J.B)} ${n1(J.R)},${n1(J.B - r)} L${n1(J.R)},${n1(J.bodyTop + sh * .25)} C${n1(J.R)},${n1(J.bodyTop - sh * .3)} ${n1(J.neckR)},${n1(J.neckBot + sh * .6)} ${n1(J.neckR)},${n1(J.neckBot)} L${n1(J.neckR)},${n1(J.yTop)}${close ? 'Z' : ''}`;
    }
    function matSvg() {
      const { W, H, bottom, rowH } = G, J = G.J, step = clamp(rowH * .5, 14, 48);
      let o = `<g id="mat"><rect x="0" y="${n1(bottom)}" width="${W}" height="${n1(H - bottom + 2)}" fill="var(--mat)"/><g stroke="var(--mat-line)" stroke-width="1">`;
      for (let x = step / 2; x < W; x += step) o += `<line x1="${n1(x)}" y1="${n1(bottom)}" x2="${n1(x)}" y2="${H}"/>`;
      for (let y = bottom + step * .75; y < H; y += step) o += `<line x1="0" y1="${n1(y)}" x2="${W}" y2="${n1(y)}"/>`;
      o += `</g><rect x="0" y="${n1(bottom)}" width="${W}" height="${n1(Math.max(2, rowH * .06))}" fill="var(--mat-edge)"/>`;
      o += `<ellipse cx="${n1(J.cx)}" cy="${n1(bottom + 1)}" rx="${n1((J.R - J.L) * .52)}" ry="${n1(Math.max(2.5, G.d * .14))}" fill="var(--shadow)"/>`;
      o += '<g id="catShadow" style="display:none">' + G.cat.list.map(p => `<ellipse cx="${n1(p.x)}" cy="${n1(bottom + 1)}" rx="${n1(p.D * .42)}" ry="${n1(Math.max(2, p.D * .07))}" fill="var(--shadow)"/>`).join('') + '</g>';
      return o + '</g>';
    }
    // A pom-pom garland on the wall, when there is room above the jar.
    function garlandSvg() {
      const J = G.J, free = J.yTop - G.top, W = G.W;
      if (free < Math.max(60, G.d * 1.3)) return '';
      const R = clamp(Math.min(G.d * .3, free * .12), 7, 24), y0 = Math.max(3, G.top * .3) + R * .3, sag = Math.min(free * .22, R * 3, 64);
      const n = Math.max(3, Math.floor(W / (R * 4.4))), yAt = x => y0 + sag * 4 * (x / W) * (1 - x / W);
      let o = `<g id="garland"><path d="M-4,${n1(y0)} Q${n1(W / 2)},${n1(y0 + sag * 2)} ${W + 4},${n1(y0)}" fill="none" stroke="var(--twine)" stroke-width="${n1(Math.max(1.2, R * .14))}" stroke-linecap="round"/>`;
      for (let i = 0; i < n; i++) { const x = (i + .5) * W / n; o += `<g transform="translate(${n1(x)} ${n1(yAt(x) + R * .55)})">${pomUse('pp' + (i % 10), R, (i % 4) * 90)}</g>`; }
      return o + '</g>';
    }
    function jarSvg() {
      const d = G.d, J = G.J, ow = J.ow, sh = J.bodyTop - J.neckBot;
      let slots = '', pm = '', marks = '';
      G.slots.forEach((p, i) => {
        slots += `<circle cx="${n1(p.cx)}" cy="${n1(p.cy)}" r="${n1(d * .4)}" fill="var(--slot-fill)" stroke="var(--slot)" stroke-width="${n1(Math.max(1, d * .035))}" stroke-dasharray="${n1(Math.max(1.5, d * .07))} ${n1(Math.max(1.5, d * .08))}"/>`;
        pm += `<g class="pom" data-i="${i}" transform="translate(${n1(p.x)} ${n1(p.y)})" style="display:none"><g class="pin">${pomUse('pp' + (p.ten % 10), d * .54 * p.s, p.rot)}</g></g>`;
      });
      // Marks on the glass: one at each ten, and the goal line.
      const fs = n1(d * .4), topOf = i => G.slots[i].cy - d * .5;
      for (let j = 0; j < G.full; j++) {
        const y = topOf(j * 10 + 9), last = (j + 1) * 10 === S.goal;
        marks += `<line x1="${n1(J.iR - d * .28)}" y1="${n1(y)}" x2="${n1(J.iR)}" y2="${n1(y)}" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(1.2, d * .05))}" stroke-linecap="round"/>`;
        if (G.labels && !last) marks += `<text class="mk" data-j="${j}" x="${n1(J.R + d * .16)}" y="${n1(y)}" dominant-baseline="central" font-size="${fs}" style="font-family:var(--font)">${(j + 1) * 10}</text>`;
      }
      const gy = topOf(S.goal - 1), dash = `${n1(Math.max(3, d * .2))} ${n1(Math.max(2, d * .12))}`;
      marks += `<line x1="${n1(J.iL + d * .08)}" y1="${n1(gy)}" x2="${n1(J.iR - d * .08)}" y2="${n1(gy)}" stroke="var(--gold)" stroke-width="${n1(Math.max(2, d * .07))}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
      if (G.labels) {
        marks += `<text class="mk goal" data-j="${S.goal % 10 ? -1 : G.full - 1}" x="${n1(J.R + d * .16)}" y="${n1(gy)}" dominant-baseline="central" font-size="${fs}" style="font-family:var(--font)">${S.goal}</text>`;
        const sx = J.L - d * .55, r = d * .3;
        let st = '';
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; st += (i ? 'L' : 'M') + n1(sx + Math.cos(a) * rr) + ',' + n1(gy + Math.sin(a) * rr); }
        marks += `<path d="${st}Z" fill="var(--gold)"/>`;
      }
      const hi = Math.max(1.5, d * .13);
      const front = `<path d="${jarPath(J, false)}" fill="none" stroke="var(--glass-edge)" stroke-width="${n1(ow)}" stroke-linejoin="round"/>
        <rect x="${n1(J.neckL - d * .1)}" y="${n1(J.yTop - d * .04)}" width="${n1(J.neckR - J.neckL + d * .2)}" height="${n1(d * .16)}" rx="${n1(d * .08)}" fill="var(--glass)" stroke="var(--glass-edge)" stroke-width="${n1(ow)}"/>
        <path d="M${n1(J.neckL)},${n1(J.yTop + d * .22)} Q${n1(J.cx)},${n1(J.yTop + d * .34)} ${n1(J.neckR)},${n1(J.yTop + d * .26)} M${n1(J.neckL)},${n1(J.yTop + d * .38)} Q${n1(J.cx)},${n1(J.yTop + d * .5)} ${n1(J.neckR)},${n1(J.yTop + d * .42)}" fill="none" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(1, d * .05))}" opacity=".6"/>
        <line x1="${n1(J.L + J.rb * .6)}" y1="${n1(J.iB)}" x2="${n1(J.R - J.rb * .6)}" y2="${n1(J.iB)}" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(1, d * .04))}" opacity=".45"/>
        <g stroke="var(--glass-hi)" stroke-linecap="round" fill="none">
          <path d="M${n1(J.L + d * .3)},${n1(J.bodyTop + sh * .5)} L${n1(J.L + d * .3)},${n1(J.B - J.rb * .8)}" stroke-width="${n1(hi)}"/>
          <path d="M${n1(J.L + d * .56)},${n1(J.bodyTop + sh * .7)} L${n1(J.L + d * .56)},${n1(J.bodyTop + (J.iB - J.bodyTop) * .4)}" stroke-width="${n1(hi * .4)}"/>
          <path d="M${n1(J.R - d * .28)},${n1(J.B - J.rb)} L${n1(J.R - d * .28)},${n1(Math.max(J.bodyTop + sh, J.B - J.rb - (J.iB - J.bodyTop) * .3))}" stroke-width="${n1(hi * .7)}"/>
        </g>`;
      const pr = d * .2;
      return `<g id="jarG"><path d="${jarPath(J, true)}" fill="var(--glass)"/><g id="slots">${slots}</g><g id="poms">${pm}</g>
        <g id="peek" style="display:none"><g class="pk">${googly(-pr * 1.05, -d * .03, pr)}${googly(pr * 1.05, -d * .06, pr * .92)}</g></g>
        <g id="front">${front}</g><g id="marks">${marks}</g></g>`;
    }
    function partSvg(p, i) {
      const D = p.D, base = p.kind === 'head' ? HEAD : COLORS[p.kind === 'seg' ? p.j % 10 : G.cat.n % 10];
      const dk = mix(base, '#000000', .45);
      let art = '';
      if (p.kind === 'seg') art += `<path d="M${n1(-D * .2)},${n1(D * .34)} l${n1(-D * .07)},${n1(D * .26)} M${n1(D * .2)},${n1(D * .34)} l${n1(D * .07)},${n1(D * .26)}" stroke="${dk}" stroke-width="${n1(Math.max(1.5, D * .075))}" stroke-linecap="round" fill="none"/>`;
      if (p.kind === 'head') {
        const ant = (bx, by, tx, ty, qx, qy, dl) => `<g transform="translate(${n1(bx * D)} ${n1(by * D)})"><g class="ant" style="animation-delay:${dl}s">
            <path d="M0,0 Q${n1(qx * D)},${n1(qy * D)} ${n1(tx * D)},${n1(ty * D)}" stroke="${mix(ANT, '#000000', .2)}" stroke-width="${n1(Math.max(1.5, D * .08))}" fill="none" stroke-linecap="round"/>
            <path d="M0,0 Q${n1(qx * D)},${n1(qy * D)} ${n1(tx * D)},${n1(ty * D)}" stroke="${mix(ANT, '#ffffff', .35)}" stroke-width="${n1(Math.max(1, D * .05))}" stroke-dasharray="${n1(Math.max(1, D * .02))} ${n1(Math.max(1.5, D * .035))}" fill="none" stroke-linecap="round"/>
            <g transform="translate(${n1(tx * D)} ${n1(ty * D)})">${pomUse('pp' + TIP, D * .11)}</g></g></g>`;
        art += ant(-.24, -.4, -.3, -.56, -.02, -.34, 0) + ant(.12, -.46, .1, -.6, .26, -.3, -.6);
      }
      art += pomUse(p.kind === 'head' ? 'ppH' : 'pp' + (p.kind === 'seg' ? p.j % 10 : G.cat.n % 10), D * .52, ((i * 3) % 4) * 90);
      if (p.kind === 'seg' && D * .38 >= 10) {
        const light = lum(base) > .62;
        art += `<text x="0" y="${n1(D * .02)}" dominant-baseline="central" text-anchor="middle" font-size="${n1(D * .38)}" font-weight="850" fill="${light ? '#2b2118' : '#ffffff'}" stroke="${light ? 'rgba(255,255,255,.7)' : 'rgba(0,0,0,.42)'}" stroke-width="${n1(D * .06)}" paint-order="stroke" stroke-linejoin="round" style="font-family:var(--font)">${(p.j + 1) * 10}</text>`;
      }
      if (p.kind === 'head') {
        art += `<ellipse cx="${n1(D * .04)}" cy="${n1(D * .2)}" rx="${n1(D * .1)}" ry="${n1(D * .06)}" fill="#ff8fa3" opacity=".7"/>
          <path d="M${n1(-D * .44)},${n1(D * .13)} Q${n1(-D * .32)},${n1(D * .32)} ${n1(-D * .14)},${n1(D * .2)}" stroke="#3b1d0f" stroke-width="${n1(Math.max(1.2, D * .045))}" fill="none" stroke-linecap="round"/>
          <g class="eyes">${googly(-D * .24, -D * .07, D * .19)}${googly(D * .1, -D * .13, D * .17)}</g>`;
      }
      const bob = n1(-Math.max(1.5, D * .06));
      return `<g class="part" data-i="${i}" data-kind="${p.kind}" transform="translate(${n1(p.x)} ${n1(p.y)})"><g class="bob" style="--bob:${bob}px;animation-delay:${(-i * .16).toFixed(2)}s"><g class="hop">${art}</g></g></g>`;
    }
    function build() {
      epoch++;
      svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`);
      const list = G.cat.list;
      // The tail is drawn first, so each pom-pom sits in front of the one behind it.
      const catParts = list.map((p, i) => [p, i]).reverse().map(([p, i]) => partSvg(p, i)).join('');
      svg.innerHTML = DEFS + matSvg() + garlandSvg() + jarSvg() + `<g id="catG" style="display:none">${catParts}</g><g id="fx"></g>`;
      E = {}; ['jarG', 'slots', 'poms', 'peek', 'marks', 'catG', 'catShadow', 'fx'].forEach(id => E[id] = svg.querySelector('#' + id));
      poms = [...E.poms.querySelectorAll('.pom')].map((el, i) => ({ el, pin: el.firstElementChild, ...G.slots[i] }));
      poms.forEach(p => { p.el.style.transformBox = 'view-box'; p.el.style.transformOrigin = '0 0'; p.pin.style.transformBox = 'fill-box'; p.pin.style.transformOrigin = '50% 100%'; });
      parts = list.map((p, i) => ({ ...p, el: E.catG.querySelector(`.part[data-i="${i}"]`) }));
      parts.forEach(p => { p.el.style.transformBox = 'view-box'; p.el.style.transformOrigin = '0 0'; p.hop = p.el.querySelector('.hop'); p.hop.style.transformBox = 'fill-box'; p.hop.style.transformOrigin = '50% 100%'; });
      const pk = E.peek.firstElementChild; pk.style.transformBox = 'fill-box'; pk.style.transformOrigin = 'center';
    }
    function cancelAll() {
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      if (E.fx) E.fx.innerHTML = '';
    }
    function marks() {
      E.marks.querySelectorAll('.mk[data-j]').forEach(el => { const j = +el.dataset.j; if (j >= 0) el.classList.toggle('done', S.count >= (j + 1) * 10); });
    }
    function setPeek(on, delay = 0) {
      peekOn = !!on && G.d * .2 >= 3;
      const el = E.peek, pk = el.firstElementChild;
      pk.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
      if (!peekOn) { el.style.display = 'none'; return; }
      const p = poms[S.count - 1];
      el.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})`);
      el.style.display = '';
      if (delay && !S.rm) pk.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .7 }, { transform: 'scale(1)' }], { duration: 320, delay, fill: 'backwards', easing: 'ease-out' });
    }
    function setCat(on) {
      catOn = on;
      E.catG.style.display = on ? '' : 'none';
      E.catShadow.style.display = on ? '' : 'none';
      E.slots.style.display = on ? 'none' : '';
      // The caterpillar carries the numbers at the goal, so the marks on the glass step aside.
      E.marks.style.display = on ? 'none' : '';
      parts.forEach(p => { p.el.style.display = ''; });
    }
    // The count, or the reward once the caterpillar is out. `step` shows "30 of 30" while it forms.
    function drawCount(pop, step) {
      C.banner(false);
      const atGoal = S.count === S.goal && S.goal > 0 && !step;
      const right = Math.max(G.btn, atGoal ? C.againWidth() : 0) + G.gap * 2, left = G.btn + G.gap * 2;
      Object.assign(countEl.style, { left: left + 'px', right: right + 'px', top: G.bottom + 'px', height: G.rowH + 'px' });
      const max = Math.min(G.rowH * .6, 64);
      const tries = atGoal ? [C.reward(), t('pomPomJar.num', { n: S.goal })] : [t('of', { n: S.count, goal: S.goal })];
      for (let i = 0; i < tries.length; i++) {
        countEl.textContent = tries[i];
        if (C.fit(countEl, max, 9) >= 12) break;
        C.banner(atGoal);   // (too long for its place: the shell's banner has it, and the number shows here)
      }
      countEl.classList.remove('pop');
      if (pop && !S.rm) { void countEl.offsetWidth; countEl.classList.add('pop'); }
    }
    function drawStatic() {
      epoch++;
      cancelAll();
      const atGoal = S.count === S.goal;
      poms.forEach((p, i) => { p.el.style.display = !atGoal && i < S.count ? '' : 'none'; });
      setCat(atGoal);
      setPeek(S.count === S.goal - 1 && S.count > 0);
      marks();
      drawCount(false);
      if (atGoal) C.showAgain(0);   // (a resize or Reduce motion can cut the caterpillar short)
    }

    // ---- Sounds: a soft pomf, a note for each place in the row, a bell for each ten ----
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
    const pomf = (at = 0, v = 1) => { C.snd.noise({ type: 'lowpass', freq: 420, q: .7, dur: .1, vol: .08 * v, at }); C.snd.tone({ f: 160, f2: 90, dur: .1, vol: .05 * v, at }); };
    const sndDrop = (k, at) => { pomf(at); C.snd.tone({ f: NOTES[k % 10], type: 'triangle', dur: .32, vol: .05, at: at + .01 }); };
    const sndTen = at => [1, 1.25, 1.5, 2].forEach((m, i) => C.snd.bell(523.25 * m, { at: at + i * .07, vol: .045, dur: 1.1 }));
    const sndBack = () => C.snd.tone({ f: 540, f2: 330, type: 'triangle', dur: .14, vol: .05 });
    const sndMerge = j => { C.snd.tone({ f: 240 + j * 30, f2: 600 + j * 60, dur: .2, vol: .06 }); pomf(.22, .8); };
    const boing = (at = 0) => { C.snd.tone({ f: 170, f2: 560, type: 'triangle', dur: .2, vol: .07, at }); C.snd.tone({ f: 560, f2: 280, dur: .26, vol: .05, at: at + .17 }); };
    const fanfare = (at = 0) => [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => C.snd.bell(f, { at: at + i * .1, vol: .05, dur: 1.4 }));

    // ---- Moving ----
    function fluff(x, y, delay, color) {
      const d = G.d;
      for (let i = 0; i < 4; i++) {
        const c = C.s('circle', { cx: n1(x), cy: n1(y), r: n1(Math.max(1.2, d * (.05 + i * .012))), fill: color, opacity: '0' });
        E.fx.appendChild(c);
        const dx = (i % 2 ? 1 : -1) * d * (.35 + i * .1), dy = -d * (.12 + (i % 3) * .1);
        c.animate([{ transform: 'translate(0px, 0px)', opacity: .9 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px)`, opacity: 0 }], { duration: 420, delay, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    }
    function dropIn(i, quiet) {
      const p = poms[i]; if (!p) return 0;
      p.el.getAnimations().forEach(a => a.cancel()); p.pin.getAnimations().forEach(a => a.cancel());
      p.el.style.display = '';
      if (S.rm) { sndDrop(p.k, 0); if (p.k === 9 && !quiet) sndTen(.05); return 0; }
      const sx = clamp(p.x, G.J.neckL + G.d * .6, G.J.neckR - G.d * .6), sy = -G.d;
      const dur = Math.round(300 + 220 * Math.sqrt((p.y - sy) / G.H));
      p.el.animate([{ transform: `translate(${n1(sx)}px, ${n1(sy)}px) rotate(-40deg)` }, { transform: `translate(${n1(p.x)}px, ${n1(p.y)}px) rotate(0deg)` }], { duration: dur, easing: 'cubic-bezier(.5,0,.9,.55)' });
      p.pin.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.26, .72)', offset: .28 }, { transform: 'scale(.92, 1.08)', offset: .62 }, { transform: 'scale(1)' }], { duration: 340, delay: dur - 10, easing: 'ease-out' });
      fluff(p.x, p.y + G.d * .42, dur, COLORS[p.ten % 10]);
      sndDrop(p.k, dur / 1000);
      let busy = dur + 360;
      if (p.k === 9 && !quiet) {
        // A full ten: the row does a little wave, and its mark on the jar lights up.
        const ten = poms.slice(i - 9, i + 1);
        ten.forEach((q, k) => q.pin.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${n1(-G.d * .26)}px)`, offset: .45 }, { transform: 'translateY(0px)' }], { duration: 360, delay: dur + 330 + k * 40, easing: 'ease-in-out' }));
        const mk = E.marks.querySelector(`.mk[data-j="${p.ten}"]`);
        if (mk) { mk.style.transformBox = 'fill-box'; mk.style.transformOrigin = 'left center'; mk.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.7)', offset: .4 }, { transform: 'scale(1)' }], { duration: 600, delay: dur + 300, easing: 'ease-out' }); }
        sndTen(dur / 1000 + .3);
        busy = dur + 330 + 9 * 40 + 380;
      }
      return busy;
    }
    function liftOut(i) {
      const p = poms[i]; if (!p) return;
      p.el.getAnimations().forEach(a => a.cancel()); p.pin.getAnimations().forEach(a => a.cancel());
      sndBack();
      if (S.rm) { p.el.style.display = 'none'; return; }
      const a = p.el.animate([{ transform: `translate(${n1(p.x)}px, ${n1(p.y)}px) scale(1)`, opacity: 1 }, { transform: `translate(${n1(p.x)}px, ${n1(G.J.yTop - G.d * .5)}px) scale(.5)`, opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      a.onfinish = () => { if (S.count <= i) p.el.style.display = 'none'; a.cancel(); };
      C.busy(420);
    }
    // A path for a hop: up and over, then down, as a list of keyframes.
    function arc(x0, y0, x1, y1, peakY, s0, s1, n = 12) {
      const qx = (x0 + x1) / 2, qy = 2 * peakY - (y0 + y1) / 2, f = [];
      for (let i = 0; i <= n; i++) {
        const k = i / n, a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
        f.push({ transform: `translate(${n1(a * x0 + b * qx + c * x1)}px, ${n1(a * y0 + b * qy + c * y1)}px) scale(${(s0 + (s1 - s0) * k).toFixed(3)})` });
      }
      return f;
    }
    const squash = (p, delay, k = 1) => p.hop.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + .22 * k}, ${1 - .26 * k})`, offset: .3 }, { transform: `scale(${1 - .06 * k}, ${1 + .08 * k})`, offset: .65 }, { transform: 'scale(1)' }], { duration: 360, delay, easing: 'ease-out' });
    function hopTo(p, x0, y0, s0, dur, delay = 0) {
      // The top of the hop stays inside the window, antennae and all. The pom-pom is about halfway grown there.
      const reach = (p.kind === 'head' ? 1.26 : .62) * p.D * (s0 + 1) / 2 + 4;
      const peak = Math.max(reach, Math.min(y0, p.y, G.J.yTop) - Math.max(G.d * .8, p.D * .5));
      p.el.animate(arc(x0, y0, p.x, p.y, peak, s0, 1), { duration: dur, delay, easing: 'cubic-bezier(.35,0,.6,1)', fill: 'backwards' });
      squash(p, delay + dur - 20, .8);
    }
    async function mergeTen(j, alive) {
      const part = parts[1 + j], list = poms.slice(j * 10, j * 10 + 10);
      // The big pom-pom forms where its ten was, high enough that its feet stay inside the jar.
      const cx = list.reduce((a, p) => a + p.cx, 0) / 10, cy = Math.min(list.reduce((a, p) => a + p.cy, 0) / 10, G.J.B - G.d * 1.42);
      list.forEach((p, k) => p.el.animate([{ transform: `translate(${n1(p.x)}px, ${n1(p.y)}px) scale(1)` }, { transform: `translate(${n1(cx)}px, ${n1(cy)}px) scale(.4)` }], { duration: 260, delay: k * 6, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }));
      sndMerge(j);
      await sleep(300); if (!alive()) return;
      list.forEach(p => { p.el.style.display = 'none'; p.el.getAnimations().forEach(a => a.cancel()); });
      // Ten pom-poms make one big one, about twice as wide.
      const s0 = G.d * 2.15 / part.D;
      part.el.style.display = '';
      part.el.animate([{ transform: `translate(${n1(cx)}px, ${n1(cy)}px) scale(${(s0 * .3).toFixed(3)})` }, { transform: `translate(${n1(cx)}px, ${n1(cy)}px) scale(${(s0 * 1.15).toFixed(3)})`, offset: .6 }, { transform: `translate(${n1(cx)}px, ${n1(cy)}px) scale(${s0.toFixed(3)})` }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
      await sleep(240); if (!alive()) return;
      part.el.getAnimations().forEach(a => a.cancel());
      hopTo(part, cx, cy, s0, 540);
      pomf(.52);
    }
    async function finale() {
      const g = C.gen();
      setPeek(false);
      if (S.rm) { drawStatic(); C.busy(100); fanfare(); return; }
      const n = G.cat.n, m = G.cat.m, per = clamp(1400 / Math.max(1, n), 170, 380);
      C.busy(620 + n * per + 800 + (m ? 560 + m * 45 : 0) + 700 + 1500);
      dropIn(S.goal - 1, true);
      drawCount(false, true);
      const ep = ++epoch, alive = () => g === C.gen() && ep === epoch;
      await sleep(600); if (!alive()) return;
      E.catG.style.display = '';
      parts.forEach(p => { p.el.style.display = 'none'; });
      E.slots.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      E.marks.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      // Each ten squeezes into one big pom-pom and hops out of the jar.
      for (let j = 0; j < n; j++) { mergeTen(j, alive); await sleep(per); if (!alive()) return; }
      await sleep(n ? 800 - per : 0); if (!alive()) return;
      // The ones hop out after them, for the tail.
      for (let k = 0; k < m; k++) {
        const p = poms[n * 10 + k], part = parts[1 + n + k];
        p.el.style.display = 'none';
        part.el.style.display = '';
        hopTo(part, p.x, p.y, G.d * 1.08 / part.D, 520, k * 45);
      }
      if (m) { pomf(.5); await sleep(560 + m * 45); if (!alive()) return; }
      // A head pops up and opens its googly eyes.
      const head = parts[0], eyes = head.el.querySelector('.eyes');
      head.el.style.display = '';
      hopTo(head, G.J.cx, G.J.neckBot, .25, 560);
      eyes.style.transformBox = 'fill-box'; eyes.style.transformOrigin = 'center';
      eyes.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .6 }, { transform: 'scale(1)' }], { duration: 380, delay: 640, easing: 'ease-out', fill: 'backwards' });
      boing(.62);
      await sleep(700); if (!alive()) return;
      setCat(true);
      E.slots.getAnimations().forEach(a => a.cancel());
      E.marks.getAnimations().forEach(a => a.cancel());
      E.slots.style.display = 'none';
      // The caterpillar wiggles from head to tail, and fluff flies.
      parts.forEach((p, i) => p.hop.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${n1(-p.D * .3)}px) scale(.94, 1.08)`, offset: .45 }, { transform: 'translateY(0px)' }], { duration: 460, delay: i * 70, easing: 'ease-in-out' }));
      confetti();
      fanfare(.05);
      drawCount(true);
      C.showAgain(500);
    }
    function confetti() {
      const D = G.cat.D, cx = G.W / 2, cy = G.cat.list[0].y - D * .6, r = C.rng(31);
      for (let i = 0; i < 22; i++) {
        const c = C.s('circle', { cx: n1(cx + (r() - .5) * D), cy: n1(cy), r: n1(Math.max(2, D * (.04 + r() * .05))), fill: COLORS[i % 10] });
        E.fx.appendChild(c);
        const dx = (r() - .5) * Math.min(G.W * .9, D * 6), up = -D * (.5 + r() * .9), down = G.bottom - cy - 4;
        c.animate([{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(up)}px)`, opacity: 1, offset: .35 }, { transform: `translate(${n1(dx)}px, ${n1(down)}px)`, opacity: 0 }], { duration: 1200 + r() * 400, delay: i * 18, easing: 'cubic-bezier(.2,.6,.6,1)', fill: 'both' }).onfinish = () => c.remove();
      }
    }
    function wiggle(k = 1) {
      if (S.rm) return;
      parts.forEach((p, i) => p.hop.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${n1(-p.D * .22 * k)}px)`, offset: .45 }, { transform: 'translateY(0px)' }], { duration: 420, delay: i * 60, easing: 'ease-in-out' }));
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') {
          const leaving = catOn && !S.rm;
          drawStatic();
          if (leaving) {
            // The caterpillar crawls away, and the jar is ready again.
            C.busy(1000);
            E.catG.style.display = '';
            wiggle(.8);
            const a = E.catG.animate([{ transform: 'translateX(0px)' }, { transform: `translateX(${n1(-G.W * 1.1)}px)` }], { duration: 950, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
            a.onfinish = () => { if (S.count !== S.goal) E.catG.style.display = 'none'; a.cancel(); };
            [E.slots, E.marks].forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 450, fill: 'backwards' }));
            C.snd.tone({ f: 660, f2: 990, type: 'triangle', dur: .16, vol: .05 }); C.snd.tone({ f: 990, f2: 1320, type: 'triangle', dur: .16, vol: .04, at: .14 });
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); sndBack(); C.busy(150); return; }
        let busy = 60;
        if (o.dir > 0) busy = dropIn(o.to - 1); else liftOut(o.from - 1);
        setPeek(S.count === S.goal - 1 && S.count > 0, o.dir > 0 ? busy * .6 : 0);
        marks();
        drawCount(false);
        C.busy(Math.max(busy, 80));
      },
      bump(dir) { if (dir > 0 && catOn && !S.rm) { wiggle(1); boing(); } },
      motion() { drawStatic(); },
      state() {
        const J = G.J;
        return { arrange: G.arr, d: Math.round(G.d * 10) / 10, labels: G.labels, poms: poms.filter(p => p.el.style.display !== 'none').length, peek: peekOn, cat: catOn,
          segs: G.cat.n, ones: G.cat.m, D: Math.round(G.cat.D), jar: [J.L, J.yTop, J.R, J.B].map(Math.round), text: countEl.textContent };
      }
    };
  }
});
