/*
 * Domino run.
 * Each tap drops one big domino into the next empty spot on a winding path. When the path is full the row says Go!,
 * and the last tap rolls a ball into the first domino. The run topples, each domino a note higher, into a field of
 * white tiles. The field falls in a sweep and shows a hidden picture. The camera moves in until the picture fills
 * the window, and what the window's edge would cut fades away. Then the picture comes alive, and the row names it, then
 * says the reward. Back stands it all back up. Again sweeps the run away and hides a new picture.
 * Readable from the back: the path is laid out for each window, so the dominoes are as big as the window allows.
 * The picture is the payoff, and it is a few big blocks of color, so it reads from anywhere.
 */
Carrots.mode({
  key: 'domino-run',
  canvas: true,
  css: `
    /* ---- Domino run ---- */
    :root { --floor-1: #f7e9cf; --floor-2: #ead2a8; --plank: rgba(150, 100, 40, .09); --count: #74552c; --go: #15803d; }
    :root[data-dark="1"] { --floor-1: #2c313c; --floor-2: #1a1d24; --plank: rgba(255, 255, 255, .035); --count: #e4d2b2; --go: #4ade80; }
    #win {
      background:
        repeating-linear-gradient(180deg, transparent 0 var(--plank-h, 44px), var(--plank) var(--plank-h, 44px) calc(var(--plank-h, 44px) + 2px)),
        radial-gradient(120% 100% at 45% 38%, var(--floor-1), var(--floor-2));
    }
    #cv { position: absolute; left: 0; top: 0; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
    #row > div {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count, #label { color: var(--count); }
    #go { color: var(--go); }
    #row > div[hidden] { display: none; }
    #label { position: relative; }
    #label.wrap { white-space: normal; line-height: 1.02; text-align: center; text-wrap: balance; }
    #go.show { animation: goBob 1.5s ease-in-out infinite; }
    @keyframes goBob { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-6%) scale(1.06); } }
    #label.show { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    #ring { position: absolute; z-index: 4; border-radius: 50%; box-sizing: border-box; border: 3px solid var(--go); pointer-events: none; }
    #ring[hidden] { display: none; }
    #ring.show { animation: ring 1.5s ease-out infinite; }
    @keyframes ring { 0% { transform: scale(.75); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
    body.rm #go.show, body.rm #label.show, body.rm #ring.show { animation: none; }
  `,
  html: `
    <canvas id="cv" aria-hidden="true"></canvas>
    <div id="ring" hidden></div>
    <div id="row"><div id="count"></div><div id="go" hidden></div><div id="label" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp } = C;

    // ---- The hidden pictures: 9 × 7 big tiles, so they read from the back of the room. A letter is a color, a dot is
    //      the picture's background. alt is a second look the picture flips to for a moment: a wink, a blink, a flame. ----
    const INK = { R: '#e63946', P: '#ff8fab', Y: '#ffc533', O: '#ff8a1f', D: '#c2560a', G: '#2fb344', K: '#1d2136', W: '#ffffff', B: '#3a86ff' };
    const PICS = {
      heart: { bg: '#ffdbe5', every: 2600, hold: 520,
        rows: ['.RR...RR.', 'RPRR.RRRR', 'RPRRRRRRR', '.RRRRRRR.', '..RRRRR..', '...RRR...', '....R....'],
        alt: ['WRR...RRW', 'RRRR.RRRR', 'RRRRRRRRR', '.RRRRRRR.', '..RRRRR..', 'W..RRR..W', '....R....'] },
      star: { bg: '#24306b', every: 2800, hold: 380,
        rows: ['....Y....', '...YYY...', 'YYYYYYYYY', '.YYKYKYY.', '..YYYYY..', '.YYY.YYY.', 'YY.....YY'],
        alt: ['....Y....', '...YYY...', 'YYYYYYYYY', '.YYYYYYY.', '..YYYYY..', '.YYY.YYY.', 'YY.....YY'] },
      smile: { bg: '#3fa9f5', every: 3000, hold: 650,
        rows: ['..YYYYY..', '.YYYYYYY.', 'YYKYYYKYY', 'YYYYYYYYY', 'YKYYYYYKY', '.YKKKKKY.', '..YYYYY..'],
        alt: ['..YYYYY..', '.YYYYYYY.', 'YYKYYKKKY', 'YYYYYYYYY', 'YKYYYYYKY', '.YKKKKKY.', '..YYYYY..'] },
      carrot: { bg: '#fdf0d5', every: 1600, hold: 520,
        rows: ['......G.G', '.....GGG.', '....OOGG.', '...OOOO..', '..ODOO...', '.OOO.....', 'OO.......'],
        alt: ['.....G..G', '......GG.', '....OOGGG', '...OOOO..', '..ODOO...', '.OOO.....', 'OO.......'] },
      rocket: { bg: '#1b2550', every: 520, hold: 260,
        rows: ['....R...W', '...RRR...', 'W..WBW...', '...WWW.W.', '..RWWWR..', '.RRWWWRR.', '...OYO...'],
        alt: ['....R...W', '...RRR...', 'W..WBW...', '...WWW.W.', '..RWWWR..', '.RRWWWRR.', '...YOY...'] },
      cat: { bg: '#bde3ff', every: 3200, hold: 420,
        rows: ['O.......O', 'OO.....OO', 'OOOODOOOO', 'OOKOOOKOO', 'OOOOPOOOO', '.OOWWWOO.', '..OOOOO..'],
        alt: ['O.......O', 'OO.....OO', 'OOOODOOOO', 'OODOOODOO', 'OOOOPOOOO', '.OOWWWOO.', '..OOOOO..'] },
      crown: { bg: '#6a2c91', every: 2200, hold: 420,
        rows: ['.........', 'Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YRYYBYYRY', 'YYYYYYYYY', 'OOOOOOOOO'],
        alt: ['W...W...W', 'Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YWYYWYYWY', 'YYYYYYYYY', 'OOOOOOOOO'] }
    };
    // Standing, the field shows a big question mark on the tiles' fronts.
    const ASK = ['..XXXXX..', '.XX...XX.', '......XX.', '....XXX..', '...XX....', '.........', '...XX....'];
    const PIC_KEYS = Object.keys(PICS);
    const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    // Domino colors, in rainbow order, with the color of their dots.
    const DOMS = [['#ef476f', '#fff'], ['#ff9f1c', '#fff'], ['#ffd23f', '#6b4300'], ['#3fc66e', '#fff'], ['#2ec4b6', '#fff'], ['#3a86ff', '#fff'], ['#8b5cf6', '#fff'], ['#ff5d8f', '#fff']]
      .map(([a, b]) => [hex(a), b]);
    const IVORY = hex('#fffcf4'), RAMP = hex('#5aa0e8'), BALL = '#ef3b36';

    const $ = id => document.getElementById(id);
    const win = $('win'), cv = $('cv'), ctx = cv.getContext('2d'), row = $('row'), countEl = $('count'), goEl = $('go'), labelEl = $('label'), ring = $('ring');

    // ---- The camera looks down at the floor from the front, 55° up. It is orthographic, so the floor's rows stay level. ----
    const A = 55 * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A);
    const LIGHT = (() => { const v = [-.3, -.62, .74], l = Math.hypot(...v); return v.map(x => x / l); })();
    const SHX = .16, SHY = .3;            // a shadow's reach, back and right, for each unit of height
    let U = 40, OX = 0, OY = 0, dpr = 1;
    const PX = X => OX + X * U, PY = (Y, Z) => OY - (Y * SA + Z * CA) * U;

    // Sizes, in domino heights. A domino tips onto the next one and rests at REST.
    const DW = .44, DT = .17, DH = 1, SP = 1, CP = 1.5, RT = CP / 2, RQ = 1.05, S0 = .4, SEND = .02, LSMIN = .8;
    const REST = Math.acos(DT / SP);
    // The field: tiles face the class and fall flat toward it. Height, width, thickness, the step across a row, and the
    // row pitch, all times the field's scale. A fallen tile is as tall on screen as it is wide, so the picture is square.
    const FC = 9, FR = 7, FH = .8, FWD = +(FH * SA).toFixed(3), FT = .12, FS = FWD + .05, FP = FH + .07;
    const FREST = Math.PI / 2;
    const BR = .26, RL = 1.1, RH = .5, RW = .64, RGAP = .25;   // ball radius, ramp length, height, width, gap to the path

    let geo = { w: 0, h: 0, rowH: 30, btn: 40, gap: 8 }, W = null;   // W: the world for this window and goal
    let run = [], field = [], n = 1, ballS = 0, ballA = 1, pic = 'heart';
    let zoom = 0, camE = 0, camB = null, camP = null;   // the camera: 0 shows the whole run, 1 fills the window with the picture
    let done = false, naming = false, resetting = false, aliveT = 0, aliveHold = 0, timers = [], pal = {};

    // ---- A path on the floor: straight runs and arcs ----
    function makePath(segs) { let L = 0; segs.forEach(g => { g.s0 = L; L += g.len; }); return { segs, len: L }; }
    function at(path, s) {
      if (s < 0) { const p = at(path, 0); return { x: p.x + Math.cos(p.h) * s, y: p.y + Math.sin(p.h) * s, h: p.h }; }
      if (s > path.len) { const p = at(path, path.len); const d = s - path.len; return { x: p.x + Math.cos(p.h) * d, y: p.y + Math.sin(p.h) * d, h: p.h }; }
      let g = path.segs[path.segs.length - 1];
      for (const q of path.segs) if (s <= q.s0 + q.len + 1e-9) { g = q; break; }
      const d = s - g.s0;
      if (g.t === 'L') return { x: g.x + g.dx * d, y: g.y + g.dy * d, h: Math.atan2(g.dy, g.dx) };
      const a = g.a0 + g.dir * d / g.r;
      return { x: g.cx + g.r * Math.cos(a), y: g.cy + g.r * Math.sin(a), h: a + g.dir * Math.PI / 2 };
    }
    // Columns that go up and down the floor, joined by U-turns, then a turn toward the field.
    function serpentine(cols, Ls, endTurn) {
      const segs = [];
      for (let j = 0; j < cols; j++) {
        const x = j * CP, up = j % 2 === 0;
        segs.push({ t: 'L', x, y: up ? 0 : Ls, dx: 0, dy: up ? 1 : -1, len: Ls });
        if (j < cols - 1) segs.push(up ? { t: 'A', cx: x + RT, cy: Ls, r: RT, a0: Math.PI, dir: -1, len: Math.PI * RT }
          : { t: 'A', cx: x + RT, cy: 0, r: RT, a0: Math.PI, dir: 1, len: Math.PI * RT });
      }
      const x = (cols - 1) * CP, up = (cols - 1) % 2 === 0;
      if (endTurn === 'right') segs.push(up ? { t: 'A', cx: x + RQ, cy: Ls, r: RQ, a0: Math.PI, dir: -1, len: Math.PI / 2 * RQ }
        : { t: 'A', cx: x + RQ, cy: 0, r: RQ, a0: Math.PI, dir: 1, len: Math.PI / 2 * RQ });
      else segs.push({ t: 'A', cx: x - RQ, cy: Ls, r: RQ, a0: 0, dir: 1, len: Math.PI / 2 * RQ });
      return makePath(segs);
    }
    // A domino's dots add up to its step number: step 7 is 4 and 3.
    function dotsFor(k) { const m = ((k - 1) % 12) + 1, a = Math.ceil(m / 2); return [Math.min(6, a), Math.min(6, m - a)]; }

    // ---- A box: x, y on the floor, phi its heading, t w h its size, th how far it has tipped forward, z0 a lift. ----
    const B3 = new Float64Array(24), BP = new Float64Array(16);
    function corners(b, th, out) {
      const cf = Math.cos(b.phi), sf = Math.sin(b.phi), ct = Math.cos(th), st = Math.sin(th), t2 = b.t / 2, w2 = b.w / 2;
      for (let i = 0; i < 8; i++) {
        const du = (i & 1) ? 0 : -b.t, v = (i & 2) ? w2 : -w2, z = (i & 4) ? b.h : 0;
        const u2 = t2 + du * ct + z * st, z2 = -du * st + z * ct + (b.z0 || 0);
        out[i * 3] = b.x + u2 * cf - v * sf; out[i * 3 + 1] = b.y + u2 * sf + v * cf; out[i * 3 + 2] = z2;
      }
      return out;
    }
    const FACES = [
      { id: 'front', idx: [5, 7, 3, 1], n: [1, 0, 0], broad: true },
      { id: 'back', idx: [4, 6, 2, 0], n: [-1, 0, 0], broad: true },
      { id: 'left', idx: [0, 1, 5, 4], n: [0, -1, 0] },
      { id: 'right', idx: [2, 6, 7, 3], n: [0, 1, 0] },
      { id: 'top', idx: [4, 5, 7, 6], n: [0, 0, 1] }
    ];
    function normal(b, f) {
      const ct = Math.cos(b.th), st = Math.sin(b.th), cf = Math.cos(b.phi), sf = Math.sin(b.phi);
      const nu = f.n[0] * ct + f.n[2] * st, nz = -f.n[0] * st + f.n[2] * ct, nv = f.n[1];
      return [nu * cf - nv * sf, nu * sf + nv * cf, nz];
    }
    const facing = n => -n[1] * CA + n[2] * SA;
    const lightOf = n => .68 + .32 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const rgb = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

    // ---- The world for a layout: the ramp and ball, the path of empty spots, and the field ----
    function buildWorld(arr, cols, fsc, nn) {
      const need = S0 + (nn - 1) * SP + SEND, turns = (cols - 1) * Math.PI * RT + Math.PI / 2 * RQ;
      const raw = (need - turns) / cols, Ls = Math.max(LSMIN, raw);
      const path = serpentine(cols, Ls, arr === 'top' ? 'left' : 'right');
      const rn = [];
      for (let k = 0; k < nn; k++) {
        const s = path.len - SEND - (nn - 1 - k) * SP, p = at(path, s), c = DOMS[k % DOMS.length];
        rn.push({ kind: 'dom', k, s, x: p.x, y: p.y, phi: p.h, t: DT, w: DW, h: DH, rest: k === nn - 1 ? Math.PI / 2 * .97 : REST,
          th: 0, z0: 0, alpha: 1, placed: false, col: c[0], dot: c[1], dots: dotsFor(k + 1) });
      }
      // The field. Beside the run, its corner meets the run's end. Behind the run, it is centered over the run.
      const end = at(path, path.len), ft = FT * fsc, fs = FS * fsc, fh = FH * fsc, fw = FWD * fsc, fp = FP * fsc;
      const lastUp = cols % 2 === 1;
      let fx0, fy0, er, ec;   // the center of picture column 0, the base of the front row, and the tile the run hits
      if (arr === 'side') {
        fx0 = end.x + DT / 2 + DH * .99 + .1 + fw / 2;   // the last domino lands just short of the field
        fy0 = lastUp ? end.y + fh / 2 - (FR - 1) * fp : end.y + fh / 2;
        er = lastUp ? 0 : FR - 1; ec = 0;
      } else {
        fx0 = (cols - 1) * CP / 2 - (FC - 1) * fs / 2;
        fy0 = end.y + DW / 2 + fh + .12;
        er = FR - 1; ec = clamp(Math.round((end.x - DT / 2 - DH - fx0) / fs), 0, FC - 1);
      }
      const fd = [];
      for (let pr = 0; pr < FR; pr++) for (let pc = 0; pc < FC; pc++) {
        fd.push({ kind: 'tile', prow: pr, pcol: pc, c: pc, x: fx0 + pc * fs, y: fy0 + (FR - 1 - pr) * fp, phi: -Math.PI / 2,
          t: ft, w: fw, h: fh, rest: FREST, th: 0, z0: 0, alpha: 1, order: Math.abs(pr - er) + Math.abs(pc - ec), mix: 0, glow: 0,
          ask: ASK[pr][pc] === 'X' });
      }
      const sLow = -RGAP, sHigh = sLow - RL;
      const W = { arr, cols, fsc, Ls, exact: raw >= LSMIN, path, run: rn, field: fd, sLow, sHigh,
        ballRest: sHigh + .36, ballHit: rn[0].s - DT / 2 - BR - .01, lw: 1 };
      // Its outline on screen at one pixel a unit, standing and fallen.
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      const add = (X, Y, Z) => { const a = X, b = -(Y * SA + Z * CA); if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; };
      const addBox = b => [0, b.rest].forEach(th => { corners(b, th, B3); for (let i = 0; i < 8; i++) add(B3[i * 3], B3[i * 3 + 1], B3[i * 3 + 2]); });
      rn.forEach(addBox); fd.forEach(addBox);
      add(-RW / 2, sHigh, 0); add(RW / 2, sHigh, RH + BR * 2.6); add(-BR * 1.6, sHigh + .36, RH + BR * 2.6); add(BR * 1.6, sHigh, 0);
      W.b = [x0, y0, x1, y1];
      W.maxO = Math.max(...fd.map(f => f.order));
      return W;
    }
    // Try the layouts and keep the one with the biggest dominoes. The picture counts too, up to as wide as a domino.
    function plan(sw, sh, nn) {
      let best = null;
      for (const arr of ['side', 'top']) for (let cols = 1; cols <= 10; cols++) {
        if (arr === 'top' && cols % 2 === 0) continue;
        for (const fsc of [.4, .5, .6, .72, .86, 1, 1.2]) {
          const w = buildWorld(arr, cols, fsc, nn);
          if (cols > 1 && !w.exact) continue;
          const bw = w.b[2] - w.b[0], bh = w.b[3] - w.b[1], u = Math.min(sw / bw, sh / bh);
          const dom = u * DW, px = u * FWD * fsc;
          const score = Math.log(dom) + .45 * Math.log(Math.min(px, dom)) - (w.Ls < 1.4 ? .03 : 0);
          if (!best || score > best.score) { best = w; w.u = u; w.score = score; }
        }
      }
      return best;
    }

    // ---- Colors ----
    function palette() {
      const dk = C.dark();
      pal = {
        dk, dim: dk ? .9 : 1, edge: dk ? .5 : .58,
        shadow: dk ? 'rgba(0,0,0,.38)' : 'rgba(90,55,10,.15)',
        track: dk ? 'rgba(255,255,255,.07)' : 'rgba(120,80,25,.09)',
        pad: dk ? 'rgba(255,255,255,.1)' : 'rgba(120,80,25,.12)', padLine: dk ? 'rgba(255,255,255,.34)' : 'rgba(120,80,25,.4)',
        next: dk ? '#4ade80' : '#16a34a', nextFill: dk ? 'rgba(74,222,128,.28)' : 'rgba(22,163,74,.22)',
        ask: hex(dk ? '#5a86f0' : '#3568e0')
      };
    }
    function applyPic() {
      const P = PICS[pic], bg = hex(P.bg);
      if (W) W.shows = pic;
      field.forEach(f => {
        const a = P.rows[f.prow][f.pcol], b = P.alt[f.prow][f.pcol];
        f.cA = a === '.' ? bg : hex(INK[a]); f.cB = b === '.' ? bg : hex(INK[b]); f.alt = a !== b; f.mix = 0; f.glow = 0;
      });
    }

    // ---- Drawing ----
    function hull(pts) {
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [], up = [];
      for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    }
    function shadow(b) {
      corners(b, b.th, B3);
      const pts = [];
      for (let i = 0; i < 8; i++) { const Z = B3[i * 3 + 2]; pts.push([PX(B3[i * 3] + Z * SHX), PY(B3[i * 3 + 1] + Z * SHY, 0)]); }
      const hp = hull(pts);
      hp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.closePath();
    }
    function project(b) {
      corners(b, b.th, B3);
      for (let i = 0; i < 8; i++) { BP[i * 2] = PX(B3[i * 3]); BP[i * 2 + 1] = PY(B3[i * 3 + 1], B3[i * 3 + 2]); }
    }
    function poly(idx) {
      ctx.beginPath();
      idx.forEach((c, j) => j ? ctx.lineTo(BP[c * 2], BP[c * 2 + 1]) : ctx.moveTo(BP[c * 2], BP[c * 2 + 1]));
      ctx.closePath();
    }
    const DOT = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.27, .27], [.5, .5], [.73, .73]], 4: [[.27, .27], [.73, .27], [.27, .73], [.73, .73]],
      5: [[.27, .27], [.73, .27], [.5, .5], [.27, .73], [.73, .73]], 6: [[.27, .24], [.73, .24], [.27, .5], [.73, .5], [.27, .76], [.73, .76]] };
    // Dots on a broad face: the face is a parallelogram on screen, so one transform maps the unit square onto it.
    function dots(b, f, k) {
      const q0 = f.idx[0], q1 = f.idx[1], q3 = f.idx[3];
      const ax = BP[q1 * 2] - BP[q0 * 2], ay = BP[q1 * 2 + 1] - BP[q0 * 2 + 1], bx = BP[q3 * 2] - BP[q0 * 2], by = BP[q3 * 2 + 1] - BP[q0 * 2 + 1];
      if (Math.abs(ax * by - ay * bx) < 140) return;
      ctx.save();
      ctx.transform(ax, ay, bx, by, BP[q0 * 2], BP[q0 * 2 + 1]);
      ctx.fillStyle = rgb(b.col, pal.edge * k);
      ctx.fillRect(.1, .5 - .014 / b.h, .8, .028 / b.h);
      ctx.fillStyle = b.dot;
      const rx = .058 / b.w, ry = .058 / b.h;
      b.dots.forEach((m, half) => (DOT[m] || []).forEach(([p, q]) => {
        ctx.beginPath(); ctx.ellipse(.1 + p * .8, half * .5 + .04 + q * .42, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      }));
      ctx.restore();
    }
    // An empty spot is a pad on the floor. The next one is green.
    function drawPad(b, next) {
      const cf = Math.cos(b.phi), sf = Math.sin(b.phi), hu = (DT + .2) / 2, hv = (DW + .12) / 2;
      const pts = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => [PX(b.x + u * cf - v * sf), PY(b.y + u * sf + v * cf, 0)]);
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
      ctx.fillStyle = next ? pal.nextFill : pal.pad; ctx.fill();
      ctx.lineWidth = next ? W.lw * 2 : W.lw; ctx.strokeStyle = next ? pal.next : pal.padLine; ctx.stroke();
    }
    // The route on the floor, from the ramp to the field.
    function drawTrack() {
      const L = W.path.len, a = W.sLow, steps = Math.max(24, Math.round((L - a) * 6));
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) { const p = at(W.path, a + (L - a) * i / steps); i ? ctx.lineTo(PX(p.x), PY(p.y, 0)) : ctx.moveTo(PX(p.x), PY(p.y, 0)); }
      ctx.globalAlpha = 1 - camE;
      ctx.lineWidth = Math.max(4, (DW + .2) * U * SA); ctx.lineCap = 'round'; ctx.strokeStyle = pal.track; ctx.stroke(); ctx.lineCap = 'butt';
      ctx.globalAlpha = 1;
    }
    // As the camera moves in, what the window's edge would cut fades away, so the picture ends clean.
    const domA = b => b.alpha * (b.cut ? 1 - camE : 1);
    const rampA = () => W.rampCut ? 1 - camE : 1;
    function drawBox(b, kind) {
      project(b);
      ctx.globalAlpha = kind === 'dom' ? domA(b) : b.alpha;
      if (!ctx.globalAlpha) return;
      const lw = kind === 'tile' ? W.lw * Math.min(1, W.fsc) * .8 : W.lw;
      for (const f of FACES) {
        const nn = normal(b, f);
        if (facing(nn) <= 1e-3) continue;
        poly(f.idx);
        let base = b.col;
        if (kind === 'tile') base = f.id === 'back' ? (b.mix ? mix(b.cA, b.cB, b.mix) : b.cA) : f.id === 'front' && b.ask ? pal.ask : IVORY;
        if (kind === 'tile' && b.glow && f.id === 'back') base = mix(base, [255, 255, 255], b.glow * .7);
        const l = lightOf(nn) * pal.dim;
        ctx.fillStyle = rgb(base, l); ctx.fill();
        ctx.lineWidth = lw; ctx.strokeStyle = rgb(base, pal.edge); ctx.stroke();
        if (kind === 'dom' && f.broad) dots(b, f, l);
      }
      ctx.globalAlpha = 1;
    }
    function rampPts() {
      // The ramp sits in front of the first column, its high end toward the class.
      const y0 = W.sHigh, y1 = W.sLow, w2 = RW / 2;
      return { fl: [-w2, y0, 0], fr: [w2, y0, 0], tl: [-w2, y0, RH], tr: [w2, y0, RH], bl: [-w2, y1, 0], br: [w2, y1, 0] };
    }
    function drawRamp() {
      ctx.globalAlpha = rampA();
      if (!ctx.globalAlpha) return;
      const p = rampPts(), pr = q => [PX(q[0]), PY(q[1], q[2])];
      const face = (list, col, k) => {
        ctx.beginPath(); list.map(pr).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
        ctx.fillStyle = rgb(col, k * pal.dim); ctx.fill(); ctx.lineWidth = W.lw; ctx.strokeStyle = rgb(col, pal.edge); ctx.stroke();
      };
      face([p.fl, p.fr, p.tr, p.tl], RAMP, lightOf([0, -1, 0]));
      const sl = Math.hypot(RH, RL);
      face([p.tl, p.tr, p.br, p.bl], RAMP, lightOf([0, RH / sl, RL / sl]));
      // Two stripes on the slope.
      [.33, .66].forEach(k => {
        const y = W.sHigh + RL * k, z = RH * (1 - k);
        ctx.beginPath(); ctx.moveTo(PX(-RW / 2), PY(y, z)); ctx.lineTo(PX(RW / 2), PY(y, z));
        ctx.lineWidth = W.lw * 1.4; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    function ballPos() {
      const p = at(W.path, ballS);
      let z = BR;
      if (ballS <= W.sLow) z += RH * clamp((W.sLow - ballS) / RL, 0, 1);
      return { x: p.x, y: p.y, z };
    }
    function drawBall() {
      const b = ballPos(), cx = PX(b.x), cy = PY(b.y, b.z), r = BR * U;
      ctx.globalAlpha = ballA * rampA();
      const g = ctx.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r);
      g.addColorStop(0, '#ffb3a8'); g.addColorStop(.35, BALL); g.addColorStop(1, '#a3161a');
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = W.lw; ctx.strokeStyle = 'rgba(90,10,10,.6)'; ctx.stroke();
      ctx.globalAlpha = 1;
      return { cx, cy, r };
    }
    function depthOf(b) {
      corners(b, b.th, B3);
      let Y = 0, Z = 0;
      for (let i = 0; i < 8; i++) { Y += B3[i * 3 + 1]; Z += B3[i * 3 + 2]; }
      return (Y / 8) * CA - (Z / 8) * SA;
    }
    function draw() {
      if (!W) return;
      const w = geo.w, h = geo.h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineJoin = 'round';
      drawTrack();
      const nextK = run.findIndex(b => !b.placed);
      run.forEach((b, k) => { if (!b.placed || b.alpha < 1) drawPad(b, k === nextK && S.count < S.goal); });
      // Shadows next, as one shape, so they never stack up darker. What is fading out casts its own, fading too.
      const fading = camE > 0, rampShadow = () => {
        const p = rampPts(), pts = [p.fl, p.fr, p.tl, p.tr, p.bl, p.br].map(q => [PX(q[0] + q[2] * SHX), PY(q[1] + q[2] * SHY, 0)]), hp = hull(pts);
        hp.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
      };
      ctx.beginPath();
      run.forEach(b => { if (b.placed && b.alpha > .5 && !(fading && b.cut)) shadow(b); });
      field.forEach(shadow);
      if (!(fading && W.rampCut)) rampShadow();
      ctx.fillStyle = pal.shadow; ctx.fill();
      if (fading && camE < 1) {
        ctx.globalAlpha = 1 - camE; ctx.beginPath();
        run.forEach(b => { if (b.placed && b.alpha > .5 && b.cut) shadow(b); });
        if (W.rampCut) rampShadow();
        ctx.fill(); ctx.globalAlpha = 1;
      }
      {
        const b = ballPos();
        ctx.beginPath(); ctx.ellipse(PX(b.x + b.z * SHX), PY(b.y + b.z * SHY, 0), BR * U, BR * U * SA, 0, 0, Math.PI * 2);
        ctx.globalAlpha = ballA * rampA(); ctx.fillStyle = pal.shadow; ctx.fill(); ctx.globalAlpha = 1;
      }
      // What lies flat is drawn first, so a domino resting on the next one lies on top of it. Then the rest, back to front.
      const items = [];
      field.forEach(f => {
        if (f.th >= f.rest - 1e-3) items.push({ L: 0, o: -f.y * 1000 - f.c, f: () => drawBox(f, 'tile') });
        else items.push({ L: 2, o: depthOf(f), f: () => drawBox(f, 'tile') });
      });
      run.forEach((b, k) => {
        if (!b.placed) return;
        if (b.th >= b.rest - 1e-3) items.push({ L: 1, o: -k, f: () => drawBox(b, 'dom') });
        else items.push({ L: 2, o: depthOf(b), f: () => drawBox(b, 'dom') });
      });
      const bp = ballPos(), bd = bp.y * CA - bp.z * SA;
      items.push({ L: 2, o: bd - 1e-3, f: () => { geo.ball = drawBall(); } });
      items.push({ L: 2, o: Math.max((W.sHigh + RL / 3) * CA - RH / 3 * SA, bd + 1e-3), f: drawRamp });
      items.sort((a, b) => a.L - b.L || (a.L === 2 ? b.o - a.o : a.o - b.o));
      items.forEach(it => it.f());
      // Nothing shows under the words. The camera can carry fallen dominoes down there at the goal.
      const top = h - geo.rowH, fe = Math.max(6, geo.rowH * .22), gr = ctx.createLinearGradient(0, top, 0, top + fe);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = gr; ctx.fillRect(0, top, w, h - top);
      ctx.globalCompositeOperation = 'source-over';
      placeRing();
    }

    // ---- Moving: a small set of tweens that share one frame loop ----
    const anims = new Set();
    let raf = 0;
    function anim(o) { o.t0 = performance.now() + (o.delay || 0); anims.add(o); if (!raf) raf = requestAnimationFrame(frame); return o; }
    function frame(now) {
      raf = 0;
      for (const a of [...anims]) {
        if (now < a.t0) continue;
        const k = a.dur <= 0 ? 1 : Math.min(1, (now - a.t0) / a.dur);
        a.step(a.ease ? a.ease(k) : k);
        if (k >= 1) { anims.delete(a); if (a.done) a.done(); }
      }
      draw();
      if (anims.size && !raf) raf = requestAnimationFrame(frame);   // (a move that ended may have asked already)
    }
    // A new move for one domino replaces the one still running, so a quick tap, Back, and tap leaves it standing.
    const cancel = b => { for (const a of anims) if (a.of === b) anims.delete(a); };
    const later = (ms, fn) => { const g = C.gen(); timers.push(setTimeout(() => { if (g === C.gen()) fn(); }, ms)); };
    // The run's notes are set up ahead of time. Back, Again, or a jump hushes the ones still to come.
    let voices = [];
    const keep = v => { if (v) voices.push(v); };
    function hush() {
      const c = C.snd.ctx, now = c ? c.currentTime : 0;
      if (c) voices.forEach(v => {
        try {
          const g = v.g.gain;
          if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else g.cancelScheduledValues(now);
          g.setTargetAtTime(0.0001, now, .012);
          (v.osc || v.src).stop(now + .08);
        } catch (e) { /* already done */ }
      });
      voices = [];
    }
    function stopAll() { anims.clear(); timers.forEach(clearTimeout); timers = []; stopAlive(); hush(); }
    const easeIn = k => k * k;

    // ---- The words under the picture ----
    function syncRow() {
      const atGoal = S.count === S.goal, full = !atGoal && S.count >= n;
      const side = atGoal ? Math.max(geo.btn, C.againWidth()) + geo.gap * 2 : geo.btn + geo.gap * 2;
      const room = Math.max(40, geo.w - side * 2);
      countEl.hidden = atGoal || full;
      goEl.hidden = !full;
      labelEl.hidden = !(atGoal && done);
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      goEl.textContent = t('dominoRun.go');
      [countEl, goEl].forEach(el => {
        if (el.hidden) return;
        el.style.width = room + 'px';
        C.fit(el, Math.min(geo.rowH * .7, 64), 9);
      });
      C.banner(false);
      if (!labelEl.hidden) {
        // The picture's name first, and then the reward. Too long for the row: the name stays, and the shell's banner has the reward.
        labelEl.textContent = naming ? t('dominoRun.say.' + pic) : C.reward();
        if (fitLabel(room) < 11 && !naming) { labelEl.textContent = t('dominoRun.say.' + pic); fitLabel(room); C.banner(true); }
      }
      goEl.classList.toggle('show', full);
      ring.hidden = !full;
      ring.classList.toggle('show', full);
      placeRing();
    }
    // The words sit centered. When that is tight, it takes all the room between Back and Again, on two lines
    // if that makes it bigger.
    function fitLabel(room) {
      const el = labelEl, max = Math.min(geo.rowH * .7, 64);
      el.classList.remove('wrap'); el.style.left = '0px'; el.style.width = room + 'px';
      let fs = C.fit(el, max, 9);
      if (fs >= max - .5) return fs;
      const L = geo.btn + geo.gap * 2, R = geo.w - C.againWidth() - geo.gap * 2;
      if (R - L <= room) return fs;
      el.style.width = (R - L) + 'px'; el.style.left = ((L + R - geo.w) / 2) + 'px';
      fs = C.fit(el, max, 9);
      if (fs >= max - .5) return fs;
      el.classList.add('wrap');
      const two = C.fit(el, max, 9);
      if (two > fs) return two;
      el.classList.remove('wrap');
      return C.fit(el, max, 9);
    }
    function placeRing() {
      if (ring.hidden || !geo.ball) return;
      const d = Math.max(22, geo.ball.r * 3.2);
      Object.assign(ring.style, { width: d + 'px', height: d + 'px', left: (geo.ball.cx - d / 2) + 'px', top: (geo.ball.cy - d / 2) + 'px', borderWidth: Math.max(2, d * .07) + 'px' });
    }

    // ---- Still pictures of a count ----
    function setStatic() {
      stopAll();
      if (resetting) { resetting = false; applyPic(); }   // a tap during Again's sweep finishes it at once
      const atGoal = S.count === S.goal, placed = Math.min(S.count, n);
      run.forEach((b, k) => { b.placed = k < placed; b.th = atGoal ? b.rest : 0; b.z0 = 0; b.alpha = 1; });
      field.forEach(f => { f.th = atGoal ? f.rest : 0; f.mix = 0; f.glow = 0; });
      ballS = atGoal ? W.ballHit : W.ballRest; ballA = 1;
      done = atGoal; naming = false;
      setCam(atGoal ? 1 : 0);
      draw();
      syncRow();
      if (atGoal) { startAlive(); C.showAgain(0); }   // (a redraw can cut the ending short)
    }
    function rebuild() {
      n = Math.max(1, S.goal - 1);
      const sc = geo.scene;
      W = plan(sc[2] - sc[0], sc[3] - sc[1], n);
      const sw = sc[2] - sc[0], sh = sc[3] - sc[1];
      camB = { U: W.u, OX: sc[0] + (sw - (W.b[2] - W.b[0]) * W.u) / 2 - W.b[0] * W.u, OY: sc[1] + (sh - (W.b[3] - W.b[1]) * W.u) / 2 - W.b[1] * W.u };
      // At the goal the camera moves in until the fallen picture fills the window.
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      W.field.forEach(f => { corners(f, f.rest, B3); for (let i = 0; i < 8; i++) { const a = B3[i * 3], b = -(B3[i * 3 + 1] * SA + B3[i * 3 + 2] * CA); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } });
      const up = Math.max(W.u, Math.min(sw * .94 / (x1 - x0), sh * .94 / (y1 - y0)));
      camP = { U: up, OX: sc[0] + (sw - (x1 - x0) * up) / 2 - x0 * up, OY: sc[1] + (sh - (y1 - y0) * up) / 2 - y0 * up };
      W.pb = [x0, y0, x1, y1];
      // Mark what the window's edge or the words would cut once the camera is in.
      const rowTop = geo.h - geo.rowH;
      const cut = pts => pts.some(([X, Y, Z]) => { const a = camP.OX + X * up, b = camP.OY - (Y * SA + Z * CA) * up; return a < -.5 || a > geo.w + .5 || b < -.5 || b > rowTop + .5; });
      const boxPts = () => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [B3[i * 3], B3[i * 3 + 1], B3[i * 3 + 2]]);
      W.run.forEach(b => { corners(b, b.rest, B3); b.cut = cut(boxPts()); });
      const rp = rampPts(), bh = at(W.path, W.ballHit);
      W.rampCut = cut([rp.fl, rp.fr, rp.tl, rp.tr, rp.bl, rp.br, [bh.x - BR, bh.y, BR * 2], [bh.x + BR, bh.y, 0]]);
      run = W.run; field = W.field; resetting = false;
      applyPic();
      setStatic();
    }
    function setCam(z) {
      zoom = z;
      const e = camE = C.ease.inOut(z);
      U = camB.U + (camP.U - camB.U) * e; OX = camB.OX + (camP.OX - camB.OX) * e; OY = camB.OY + (camP.OY - camB.OY) * e;
      W.lw = clamp(U * .014, .7, 2.6);
      win.style.setProperty('--plank-h', Math.max(14, Math.round(U * .62)) + 'px');
    }
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      dpr = Math.min(2.5, C.dpr() || 1);
      cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
      cv.style.width = w + 'px'; cv.style.height = hh + 'px';
      const cs = getComputedStyle(win);
      geo.btn = parseFloat(cs.getPropertyValue('--btn')) || 40;
      geo.gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      geo.rowH = Math.round(Math.max(geo.btn + geo.gap, clamp(hh * .12, 18, 84)));
      const pad = Math.round(clamp(Math.min(w, hh) * .035, 4, 30));
      geo.scene = [pad, pad, w - pad, hh - geo.rowH - Math.round(pad * .3)];
      row.style.top = (hh - geo.rowH) + 'px'; row.style.height = geo.rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(0, (geo.rowH - geo.btn) / 2) + 'px');
      rebuild();
    }

    // ---- Sounds: clacks, a rising run of notes, a shimmer, a chime ----
    const PENT = [0, 2, 4, 7, 9];
    const note = d => 523.25 * Math.pow(2, (PENT[d % 5] + 12 * Math.floor(d / 5)) / 12);
    const clack = (k = 0) => { C.snd.noise({ freq: 2400, q: 1.2, dur: .05, vol: .08 }); C.snd.tone({ f: 640 + k * 14, type: 'triangle', dur: .07, vol: .06 }); };
    const whoosh = () => C.snd.tone({ f: 520, f2: 900, type: 'sine', dur: .14, vol: .045 });
    const chime = (at = 0) => [784, 987.8, 1174.7, 1568].forEach((f, i) => C.snd.bell(f, { at: at + i * .11, vol: .055, dur: 1.5 }));

    // ---- Steps ----
    function drop(k) {
      const b = run[k];
      if (!b) return;
      if (resetting) { setStatic(); clack(k); return; }
      cancel(b);
      b.placed = true; b.th = 0; b.alpha = 1;
      syncRow();
      if (S.rm) { b.z0 = 0; draw(); clack(k); return; }
      C.busy(620);
      b.z0 = 2.6; b.alpha = 0;
      anim({ of: b, dur: 300, ease: easeIn, step: e => { b.z0 = 2.6 * (1 - e); b.alpha = Math.min(1, e * 3); }, done: () => {
        clack(k);
        anim({ of: b, dur: 300, step: e => { b.th = -Math.sin(e * Math.PI * 2) * .1 * (1 - e); }, done: () => { b.th = 0; } });
      } });
    }
    function lift(k) {
      const b = run[k];
      if (!b) return;
      if (resetting) { setStatic(); whoosh(); return; }
      cancel(b);
      syncRow();
      whoosh();
      if (S.rm) { b.placed = false; b.z0 = 0; b.alpha = 1; draw(); return; }
      C.busy(320);
      const z = b.z0, a0 = b.alpha;
      anim({ of: b, dur: 280, ease: easeIn, step: e => { b.z0 = z + 2.4 * e; b.alpha = a0 * (1 - e); }, done: () => { b.placed = false; b.z0 = 0; b.alpha = 1; } });
    }

    // ---- The run ----
    function payoff() {
      stopAll();
      done = false;
      run.forEach(b => { b.placed = true; b.z0 = 0; b.alpha = 1; });
      syncRow();
      if (S.rm) { setStatic(); chime(); C.showAgain(0); return; }
      const dt = clamp(2400 / n, 55, 140), DF = dt / .62, tBall = 650;
      const maxO = W.maxO, dtF = 80, DFF = 240;
      const tField = tBall + (n - 1) * dt + DF * .62, tEnd = tField + maxO * dtF + DFF;
      C.busy(tEnd + 3000);
      const s0 = ballS;
      anim({ dur: tBall, ease: easeIn, step: e => { ballS = s0 + (W.ballHit - s0) * e; } });
      keep(C.snd.noise({ type: 'lowpass', freq: 380, dur: tBall / 1000, vol: .05, attack: .3 }));
      run.forEach((b, k) => {
        anim({ delay: tBall + k * dt, dur: DF, ease: easeIn, step: e => { b.th = b.rest * e; } });
        const at = (tBall + k * dt + DF * .62) / 1000, d = Math.round(k * 10 / Math.max(1, n - 1));
        keep(C.snd.tone({ f: note(d), type: 'triangle', dur: .14, vol: .07, at }));
        keep(C.snd.noise({ freq: 3200, q: 1.5, dur: .03, vol: .045, at }));
      });
      field.forEach(f => anim({ delay: tField + f.order * dtF, dur: DFF, ease: easeIn, step: e => { f.th = f.rest * e; } }));
      keep(C.snd.noise({ type: 'bandpass', freq: 2500, freq2: 6500, q: .7, dur: (tEnd - tField) / 1000 + .2, vol: .05, attack: .4, at: tField / 1000 }));
      later(tEnd + 60, () => {
        chime();
        anim({ delay: 120, dur: 900, step: e => setCam(e) });
        sparkle(700);
      });
      later(tEnd + 1000, () => {
        done = true; naming = true;
        syncRow(); popLabel();
        startAlive();
      });
      later(tEnd + 2500, () => {
        naming = false;
        syncRow(); popLabel();
        C.showAgain(250);
      });
    }
    function popLabel() { labelEl.classList.remove('show'); void labelEl.offsetWidth; labelEl.classList.add('show'); }
    // Back from the goal plays it backward, like a rewind.
    function rewind() {
      stopAll();
      done = false;
      syncRow();
      if (S.rm) { setStatic(); return; }
      const maxO = W.maxO, z = zoom, tz = z ? 420 : 0;
      if (z) anim({ dur: tz, step: e => setCam(z * (1 - e)) });
      field.forEach(f => { const a = f.th; anim({ delay: tz * .6 + (maxO - f.order) * 16, dur: 240, ease: C.ease.out, step: e => { f.th = a * (1 - e); } }); });
      const t1 = tz * .6 + maxO * 16 + 160;
      run.forEach((b, k) => { const a = b.th; anim({ delay: t1 + (n - 1 - k) * 34, dur: 220, ease: C.ease.out, step: e => { b.th = a * (1 - e); } }); });
      const t2 = t1 + n * 34 + 220, s0 = ballS;
      anim({ delay: t2 - 160, dur: 460, ease: C.ease.out, step: e => { ballS = s0 + (W.ballRest - s0) * e; } });
      for (let i = 0; i < 8; i++) keep(C.snd.tone({ f: 1500 - i * 120, type: 'square', dur: .05, vol: .025, at: i * .06, lp: 2400 }));
      C.busy(t2 + 360);
    }
    // Again sweeps the run away and stands the field back up over a new picture.
    function reset() {
      stopAll();
      done = false;
      syncRow();
      if (S.rm) { applyPic(); setStatic(); return; }
      const maxO = W.maxO, zz = zoom;
      if (zz) anim({ dur: 500, step: e => setCam(zz * (1 - e)) });
      run.forEach((b, k) => {
        if (!b.placed) return;
        const z = b.z0;
        anim({ delay: k * 22, dur: 380, ease: easeIn, step: e => { b.z0 = z + 2.4 * e; b.alpha = 1 - e; }, done: () => { b.placed = false; b.z0 = 0; b.alpha = 1; b.th = 0; } });
      });
      field.forEach(f => { const a = f.th; anim({ delay: 160 + f.order * 26, dur: 280, ease: C.ease.out, step: e => { f.th = a * (1 - e); } }); });
      ballA = 0; ballS = W.ballRest;
      const tEnd = 160 + maxO * 26 + 280;
      anim({ delay: tEnd - 200, dur: 300, step: e => { ballA = e; } });
      resetting = true;
      later(tEnd + 30, () => { resetting = false; applyPic(); draw(); });
      keep(C.snd.noise({ type: 'bandpass', freq: 5000, freq2: 1500, q: .8, dur: .7, vol: .04 }));
      C.busy(tEnd + 120);
    }
    // A shine runs across the picture.
    function sparkle(delay) {
      field.forEach(f => anim({ delay: delay + f.order * 22, dur: 420, step: e => { f.glow = Math.sin(e * Math.PI); } }));
    }
    // The picture flips to its second look now and then.
    function startAlive() {
      stopAlive();
      const P = PICS[pic];
      if (S.rm || !P || !field.some(f => f.alt)) return;
      aliveT = setInterval(() => {
        if (S.rm || S.count !== S.goal || !done) return stopAlive();
        const list = field.filter(f => f.alt);
        anim({ dur: 110, step: e => list.forEach(f => { f.mix = e; }) });
        clearTimeout(aliveHold);
        aliveHold = setTimeout(() => anim({ dur: 160, step: e => list.forEach(f => { f.mix = 1 - e; }) }), P.hold);
      }, P.every);
    }
    function stopAlive() { clearInterval(aliveT); clearTimeout(aliveHold); aliveT = 0; }

    palette();
    return {
      round() { pic = C.pick('pic', PIC_KEYS); },
      layout,
      render(o) {
        if (o.reason === 'again') { reset(); return; }
        if (o.instant || o.dir === 0) { setStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { payoff(); return; }
        if (o.dir < 0 && o.from === S.goal) { rewind(); return; }
        if (o.dir > 0) drop(o.to - 1); else lift(o.from - 1);
      },
      bump(dir) {
        if (dir <= 0 || S.count !== S.goal || !done) return;
        if (S.rm) { chime(); return; }
        sparkle(0); chime();
        C.busy(700);
      },
      theme() { palette(); draw(); },
      motion() { setStatic(); },
      sound(on) { if (!on) hush(); },
      state() {
        const fell = run.filter(b => b.placed && b.th >= b.rest - 1e-3).length, down = field.filter(f => f.th >= f.rest - 1e-3).length;
        const r = cv.getBoundingClientRect(), wr = win.getBoundingClientRect();
        return { n, placed: run.filter(b => b.placed).length, fell, down, tiles: field.length, pic, done, alive: !!aliveT, tilesPic: W && W.shows,
          domPx: +(camB.U * DW).toFixed(1), picPx: +(camB.U * FWD * W.fsc).toFixed(1), picNow: +(U * FWD * W.fsc).toFixed(1), zoom,
          picBox: [OX + W.pb[0] * U, OY + W.pb[1] * U, OX + W.pb[2] * U, OY + W.pb[3] * U].map(Math.round), arr: W && W.arr, cols: W && W.cols, fsc: W && W.fsc,
          scene: (() => { const x0 = camB.OX + W.b[0] * camB.U, y0 = camB.OY + W.b[1] * camB.U; return [x0, y0, x0 + (W.b[2] - W.b[0]) * camB.U, y0 + (W.b[3] - W.b[1]) * camB.U].map(v => Math.round(v + r.left - wr.left)); })(),
          ball: geo.ball ? [Math.round(geo.ball.cx), Math.round(geo.ball.cy), Math.round(geo.ball.r)] : null, rowH: geo.rowH,
          cut: run.filter(b => b.cut).length, rampCut: !!W.rampCut, voices: voices.length };
      }
    };
  }
});
