/*
 * Sunrise.
 * Dawn over a valley. A sea of fog fills it, and the fog is a flock of sleepy fog puffs, one puff for each step.
 * The sun peeks over the far hills, still asleep. Each tap, the sun climbs one notch and the sky warms. A sunbeam
 * reaches down and tickles one puff: it opens its eyes, smiles, and floats up and away. What it hid shows below,
 * a windmill, a barn, sheep, a river, and little houses. The top of the fog goes first, so the fog sinks into the valley.
 * The judges worried that small steps of fog are hard to see from the back. So the fog comes in big puffs, and every
 * step is one whole puff waking up and leaving. The class can count the puffs that are left from anywhere in the room.
 * One step before the goal, only the biggest puff is left. It snores, and the tops of two hot air balloons peek out.
 * At the goal the sun clears the hills and smiles, its rays turn, the big puff yawns and drifts off, and the two balloons
 * rise from the village carrying a banner with the goal's words. A bunny and a little puff ride in the baskets. Birds fly
 * by and the sheep hop. It stays gentle: no pops, only a warm chord and birdsong.
 * New day sinks the sun, and the puffs drift back in to sleep.
 */
Carrots.mode({
  key: 'sunrise',
  again: 'sunrise.newDay',
  css: `
    /* ---- Sunrise ---- */
    :root {
      --count-c: #fffbea; --far-b: #9db3cf; --far-f: #8aa5c2; --hill-2: #74b45e; --hill-3: #86c46c; --hill-edge: rgba(255, 255, 255, .18);
      --river: #8fd2f2; --river-hi: #d9f3ff; --wall: #fff4e2; --wall-sh: #efdcc0; --roof-1: #e2674f; --roof-2: #4f7cc8; --roof-3: #f0a93b;
      --door: #8a5a36; --glass: #ffe28a; --mill: #f5ecdc; --mill-sh: #dccdb3; --blade: #8a6a4a; --barn: #c8463a; --barn-roof: #7c2d26;
      --trunk: #7a5233; --tree-1: #3f8a45; --tree-2: #57a85a; --sheep: #ffffff; --sheep-face: #3b3b46; --bridge: #a8733f;
      --fg: #3d7a33; --fg-2: #33692b; --flower: #ffe36e; --flower-2: #ffb3c7; --shade-c: #262a63;
      --fog-eye: #5a6078; --cheek: #f59ab0; --sun-ink: #8a3b12; --star: #fff7d6; --moon: #fff4c9;
      --ban: #fff8e6; --ban-edge: #e0564a; --ban-tail: #d8473b; --ban-text: #3a2618; --rope: #7a5a3a;
      --basket: #b07a43; --basket-2: #8a5a2e; --bird: #3a3f5a; --bunny: #ffffff; --bunny-ear: #ffb3c7;
    }
    :root[data-dark="1"] {
      --count-c: #eef2e0; --far-b: #33465f; --far-f: #2b3d54; --hill-2: #2f5a33; --hill-3: #376a3b; --hill-edge: rgba(255, 255, 255, .07);
      --river: #3d6f8f; --river-hi: #6b9cbb; --wall: #d9cdb8; --wall-sh: #b9ab93; --roof-1: #a84a3a; --roof-2: #3b5f9a; --roof-3: #b67d2c;
      --door: #5c3c24; --glass: #e8c25a; --mill: #cfc4b0; --mill-sh: #ab9f8a; --blade: #6b5038; --barn: #8f3229; --barn-roof: #5a201b;
      --trunk: #573a24; --tree-1: #1f4a26; --tree-2: #2c6233; --sheep: #d9dde3; --sheep-face: #23232b; --bridge: #7d5530;
      --fg: #1f3d1d; --fg-2: #183317; --flower: #d9bf4a; --flower-2: #c98a9c; --shade-c: #05081a;
      --fog-eye: #2a3040; --cheek: #d77a92; --sun-ink: #6e2c0b; --star: #fff3c4; --moon: #f3e6b4;
      --ban: #efe3c8; --ban-edge: #c24a3f; --ban-tail: #a83a30; --ban-text: #2a1b10; --rope: #a88a68;
      --basket: #94643a; --basket-2: #6e4724; --bird: #d3dbea; --bunny: #e9ecf1; --bunny-ear: #d98ea2;
    }
    #win { background: #4a5596; }
    :root[data-dark="1"] #win { background: #0a0f26; }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #count {
      position: absolute; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count-c); font-variant-numeric: tabular-nums; letter-spacing: -.01em; pointer-events: none;
      text-shadow: 0 1px 3px rgba(0, 0, 0, .35);
    }
    #count[hidden] { display: none; }
    #scene text { font-family: var(--font); }
    .lift { transform-box: view-box; transform-origin: 0 0; }
    #raysW { transform-box: fill-box; transform-origin: center; }
    .pf, .pw, .sheepG, .hop { transform-box: fill-box; transform-origin: 50% 100%; }
    .spin { transform-box: fill-box; transform-origin: center; animation: spin 48s linear infinite; }
    .blades { transform-box: fill-box; transform-origin: center; animation: spin 10s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .bob { animation: bob 3.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(var(--bob, -6px)); } }
    .zz text { animation: zfloat 3s ease-out infinite; opacity: 0; }
    @keyframes zfloat { 0% { transform: translate(0, 0) scale(.7); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(var(--zx), var(--zy)) scale(1.1); opacity: 0; } }
    .tw { animation: tw 3s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
    body.rm .spin, body.rm .blades, body.rm .bob, body.rm .zz text, body.rm .tw { animation: none; }
    body.rm .zz text { opacity: .85; }
    body.rm .zz text + text + text { opacity: 0; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    // The sky, the sun, and the fog, from first light (0) through sunrise (.5) to morning (1).
    const PAL = {
      light: {
        top: ['#48549a', '#86a8dc', '#5fb7ee'], mid: ['#9a7fb6', '#f2b48f', '#a4daf6'], hor: ['#f2a8a2', '#ffd79a', '#fff1c8'],
        sun: ['#ff8f57', '#ffbc48', '#ffd84a'], glow: ['#ffb08a', '#ffd88a', '#fff0a8'],
        rim: ['#f4c2cc', '#ffe2b6', '#ffffff'], fog: ['#c2c7e0', '#e7e9f2', '#f6f8fc'], fogSh: ['#9aa0c2', '#c4c8da', '#d6dbe7'],
        shade: [.52, 0], haze: [.5, .04], fgShade: [.38, 0]
      },
      dark: {
        top: ['#0a0f26', '#1a2a52', '#1d3c6a'], mid: ['#211b44', '#563a52', '#2c5a88'], hor: ['#3d2a4a', '#93593f', '#c4955a'],
        sun: ['#d9693a', '#eaa040', '#f2c443'], glow: ['#a8503a', '#c98a40', '#e0b452'],
        rim: ['#7f6584', '#b49a86', '#d4d9e4'], fog: ['#565d7c', '#7d859f', '#a3abbf'], fogSh: ['#3c425c', '#565e78', '#717a92'],
        shade: [.62, .2], haze: [.3, .03], fgShade: [.45, .12]
      }
    };
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const VALLEY = 7;      // The same valley every day: this number places its stars, its fog, and its grass.
    let G = {}, E = {}, puffs = [], order = [], sunK = 0, sunTw = null, liftAt = 'rest', sunMode = '', winkT = 0;
    // A redraw ends whatever was playing: the shell counts the steps, and turn counts the redraws.
    let turn = 0;
    const now = () => C.gen() + '.' + turn;

    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const tri = (arr, k) => k <= .5 ? mix(arr[0], arr[1], k * 2) : mix(arr[1], arr[2], (k - .5) * 2);
    const lerp = (a, b, k) => a + (b - a) * k;

    // A smooth line through points (Catmull-Rom as cubic curves).
    function smooth(P) {
      let d = `M${n1(P[0][0])},${n1(P[0][1])}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
        d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)},${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)},${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])},${n1(p2[1])}`;
      }
      return d;
    }
    const yOn = (P, x) => { for (let i = 0; i < P.length - 1; i++) if (x >= P[i][0] && x <= P[i + 1][0]) return lerp(P[i][1], P[i + 1][1], (x - P[i][0]) / (P[i + 1][0] - P[i][0])); return P[P.length - 1][1]; };

    // ---- Where everything goes ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const bandH = Math.round(clamp(hh * .13, btn + 4, 96)), fgTop = hh - bandH;
      const g = { w, h: hh, btn, gap, bandH, fgTop, tall: hh > w * 1.2 };
      g.hz = fgTop * (g.tall ? .55 : .5); g.D = fgTop - g.hz; g.fh = g.D * .3;
      g.R = clamp(Math.min(w, fgTop) * .095, 11, 92);
      g.s = clamp(Math.min(w / 17, g.D / 7), 4.5, 80);
      g.saddle = g.hz - g.fh * .25;
      g.fogTop = g.hz - g.fh * .04; g.fogBot = fgTop + bandH * .3;
      g.sunX = w / 2; g.sunY0 = g.saddle - g.R * .1;
      g.farB = [[-5, g.hz - .7 * g.fh], [.12 * w, g.hz - 1.2 * g.fh], [.3 * w, g.hz - .78 * g.fh], [.5 * w, g.hz - .12 * g.fh], [.69 * w, g.hz - .9 * g.fh], [.9 * w, g.hz - 1.25 * g.fh], [w + 5, g.hz - .8 * g.fh]];
      g.farF = [[-5, g.hz - .42 * g.fh], [.18 * w, g.hz - .92 * g.fh], [.36 * w, g.hz - .52 * g.fh], [.5 * w, g.hz - .25 * g.fh], [.65 * w, g.hz - .6 * g.fh], [.84 * w, g.hz - .98 * g.fh], [w + 5, g.hz - .5 * g.fh]];
      g.L2 = [[-5, g.hz + .14 * g.D], [.18 * w, g.hz + .08 * g.D], [.38 * w, g.hz + .22 * g.D], [.5 * w, g.hz + .3 * g.D], [.62 * w, g.hz + .22 * g.D], [.84 * w, g.hz + .1 * g.D], [w + 5, g.hz + .16 * g.D]];
      g.L3 = [[-5, g.hz + .52 * g.D], [.22 * w, g.hz + .44 * g.D], [.42 * w, g.hz + .6 * g.D], [.5 * w, g.hz + .64 * g.D], [.58 * w, g.hz + .6 * g.D], [.8 * w, g.hz + .46 * g.D], [w + 5, g.hz + .54 * g.D]];
      composition(g);
      return g;
    }
    // The goal picture: the sun up high between two balloons, a banner hanging from their baskets.
    function composition(g) {
      const w = g.w, pad = clamp(Math.min(w, g.fgTop) * .03, 3, 22);
      let bw = clamp(Math.min(w * .15, g.fgTop * .25), 18, 200);
      bw = Math.max(14, Math.min(bw, w / 2 - pad - g.R * 1.5));
      let bh = clamp(Math.min(w * .09, g.fgTop * .16), 16, 116);
      for (let i = 0; i < 6; i++) {
        const envH = bw * 1.2, rope = bw * .16, bkH = bw * .22;
        const envCy = -envH * .04, top = Math.min(envCy - envH / 2, -g.R * 2);
        const bkTop = envCy + envH / 2 + rope, bkBot = bkTop + bkH, banTop = bkBot + bh * .45, banBot = banTop + bh;
        const ideal = g.hz * .46 - (top + banBot) / 2;
        const y = Math.max(pad - top, ideal);
        if (y + banBot > g.fgTop - pad && i < 5) { bw *= .86; bh *= .9; continue; }
        Object.assign(g, { pad, bw, bh, envH, rope, bkH, bkW: bw * .32, sunY1: y, envCy: y + envCy, envTop: y + envCy - envH / 2, bkTop: y + bkTop, bkBot: y + bkBot, banTop: y + banTop, banBot: y + banBot });
        break;
      }
      g.sunY1 = Math.min(g.sunY1, g.sunY0 - g.R * .5);
      g.gx = Math.max(g.R * 1.55 + g.bw / 2, Math.min(w * .25, w / 2 - pad - g.bw / 2));
      g.gx = Math.min(g.gx, w / 2 - Math.min(pad, pad * .5 + 30) - g.bw / 2);
    }

    // ---- The fog: one puff for each step. Rows from the top; the bottom row has the big puff in the middle. ----
    function layoutFog() {
      const g = G, N = S.goal, m = N - 1, w = g.w, r = C.rng(VALLEY * 31 + N);
      const x0 = -w * .05, Wf = w * 1.1, y0 = g.fogTop, Hf = g.fogBot - g.fogTop;
      const c = Math.max(2, Math.round(Math.sqrt((m + 2) * Wf / (Hf * 1.9))));
      let bsm = clamp(2 * Math.round((c - 2) / 2), 2, m);
      if (bsm % 2) bsm--;
      const rest = m - bsm, R2 = rest > 0 ? Math.max(1, Math.round(rest / c)) : 0;
      const rows = [];
      for (let i = 0; i < R2; i++) rows.push(Math.floor(rest / R2) + (i < rest % R2 ? 1 : 0));
      const sh = Hf / (R2 + 1);
      const list = [];
      const add = (row, x, y, pw, ph, big) => list.push({ row, x, y, w: pw, h: ph, big });
      rows.forEach((cnt, i) => {
        const sw = Wf / cnt, top = y0 + i * sh, off = (i % 2 ? .12 : -.12) * sw * (cnt > 2 ? 1 : 0);
        for (let j = 0; j < cnt; j++) add(i, x0 + sw * (j + .5) + off + (r() - .5) * sw * .08, top + sh * .5 + (r() - .5) * sh * .1, sw * (1.42 + r() * .08), sh * (1.5 + r() * .08), false);
      });
      const ub = bsm + 2, swb = Wf / ub, topb = y0 + R2 * sh;
      for (let j = 0; j < ub; j++) {
        // With only one puff on each side, a slimmer big puff leaves each side puff's face in view.
        if (j === bsm / 2) { add(R2, w / 2, topb + sh * .46, swb * 2 * (ub <= 4 ? 1.1 : 1.3), sh * 1.78, true); j++; continue; }
        add(R2, x0 + swb * (j + .5) + (r() - .5) * swb * .06, topb + sh * .5 + (r() - .5) * sh * .08, swb * 1.42, sh * 1.5, false);
      }
      // No puff reaches far above the fog, so the sun's face shows even when there are only a few big puffs.
      const lid = y0 - .25 * Math.min(sh, Hf / 2);
      list.forEach(p => { p.h = Math.min(p.h, 2 * (p.y - lid)); });
      list.forEach((p, i) => { p.id = i; p.r0 = Math.min(p.w, p.h) * .3; p.seed = Math.floor(r() * 1e6); p.side = p.x < w / 2 - 1 ? -1 : p.x > w / 2 + 1 ? 1 : (r() < .5 ? -1 : 1); });
      const big = list.find(p => p.big), small = list.filter(p => !p.big);
      order = small.slice().sort((a, b) => a.row - b.row || Math.abs(a.x - w / 2) - Math.abs(b.x - w / 2) || a.x - b.x).concat(big);
      order.forEach((p, i) => p.o = i);
      puffs = small.slice().sort((a, b) => a.row - b.row || Math.abs(b.x - w / 2) - Math.abs(a.x - w / 2) || b.x - a.x).concat(big);
      g.sh = sh; g.big = big;
      // The sleepy sun peeks over the fog, so the class sees its face from the first step.
      const fogTopMid = Math.min(...list.filter(p => Math.abs(p.x - w / 2) < p.w / 2 + g.R * .5).map(p => p.y - p.h / 2));
      g.sunY0 = Math.min(g.saddle - g.R * .1, fogTopMid - g.R * .22);
      g.sunY0 = Math.max(g.sunY0, g.sunY1 + g.R * 1.2);
    }
    // A cloud: a flat-bottomed body with round bumps on top and sides, as one path so it shades as one.
    function cloudD(w, hh, rs) {
      const r = C.rng(rs), r0 = Math.min(w, hh) * .3;
      let d = '';
      const circ = (cx, cy, rr) => { d += `M${n1(cx - rr)},${n1(cy)}a${n1(rr)},${n1(rr)} 0 1,0 ${n1(rr * 2)},0a${n1(rr)},${n1(rr)} 0 1,0 ${n1(-rr * 2)},0`; };
      const x0 = -w / 2 + r0 * .45, x1 = w / 2 - r0 * .45, y0 = -hh / 2 + r0 * .95, y1 = hh / 2, rx = Math.max(1, Math.min(r0 * .8, (x1 - x0) / 2, (y1 - y0) / 2));
      d += `M${n1(x0)},${n1(y0 + rx)}V${n1(y1 - rx)}A${n1(rx)},${n1(rx)} 0 0,0 ${n1(x0 + rx)},${n1(y1)}H${n1(x1 - rx)}A${n1(rx)},${n1(rx)} 0 0,0 ${n1(x1)},${n1(y1 - rx)}V${n1(y0 + rx)}A${n1(rx)},${n1(rx)} 0 0,0 ${n1(x1 - rx)},${n1(y0)}H${n1(x0 + rx)}A${n1(rx)},${n1(rx)} 0 0,0 ${n1(x0)},${n1(y0 + rx)}Z`;
      const k = Math.max(2, Math.round((w - 2 * r0) / (r0 * 1.25)) + 1);
      for (let j = 0; j < k; j++) {
        const f = k === 1 ? .5 : j / (k - 1), mid = 1 - Math.abs(f - .5) * 2;
        const rr = r0 * (.82 + mid * .5 + (r() - .5) * .16);
        const cx = lerp(-w / 2 + r0 * .95, w / 2 - r0 * .95, f) + (r() - .5) * r0 * .2;
        circ(cx, -hh / 2 + rr + (1 - mid) * r0 * .35, rr);
      }
      // Round sides, so a puff never has a flat wall.
      const ks = Math.max(1, Math.round((hh - 2.4 * r0) / (r0 * 1.3)));
      for (let j = 0; j < ks; j++) {
        const yy = lerp(-hh / 2 + 1.9 * r0, hh / 2 - r0 * 1.05, ks === 1 ? .5 : j / (ks - 1)), rr = r0 * (.82 + r() * .16);
        circ(-w / 2 + rr, yy, rr); circ(w / 2 - rr, yy, rr);
      }
      return d;
    }
    function puffFace(p, mode) {
      const r0 = p.r0;
      if (r0 < 8) return '';
      const big = p.big, e = Math.max(1.4, r0 * (big ? .15 : .16)), ex = Math.min(p.w * .15, r0 * (big ? .62 : .7)), fy = -p.h / 2 + Math.max(r0 * 1.75, p.h * .44);
      const sw = n1(Math.max(1.2, e * .55)), col = 'var(--fog-eye)';
      const cheeks = [-1, 1].map(sd => `<ellipse cx="${n1(sd * (ex + e * 1.7))}" cy="${n1(fy + e * 1.5)}" rx="${n1(e * 1.4)}" ry="${n1(e * .85)}" fill="var(--cheek)" opacity=".5"/>`).join('');
      const closed = x => `<path d="M${n1(x - e * 1.15)},${n1(fy)} q${n1(e * 1.15)},${n1(e * 1.25)} ${n1(e * 2.3)},0" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
      const open = x => `<ellipse cx="${n1(x)}" cy="${n1(fy)}" rx="${n1(e * .8)}" ry="${n1(e * 1.05)}" fill="${col}"/><circle cx="${n1(x + e * .28)}" cy="${n1(fy - e * .38)}" r="${n1(e * .3)}" fill="#fff"/>`;
      let eyes = '', mouth = '';
      if (mode === 'sleep') { eyes = closed(-ex) + closed(ex); if (big) mouth = `<ellipse cx="0" cy="${n1(fy + e * 2)}" rx="${n1(e * .55)}" ry="${n1(e * .7)}" fill="${col}" opacity=".8"/>`; }
      else if (mode === 'yawn') { eyes = closed(-ex) + closed(ex); mouth = `<ellipse cx="0" cy="${n1(fy + e * 2.4)}" rx="${n1(e * 1.1)}" ry="${n1(e * 1.6)}" fill="${col}"/>`; }
      else { eyes = open(-ex) + open(ex); mouth = `<path d="M${n1(-e * 1.3)},${n1(fy + e * 1.6)} q${n1(e * 1.3)},${n1(e * 1.4)} ${n1(e * 2.6)},0" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`; }
      return cheeks + eyes + mouth;
    }
    function zzz(x, y, size, dx, dy, dark) {
      const fill = dark ? 'var(--fog-eye)' : '#fff', edge = dark ? 'rgba(255,255,255,.75)' : 'rgba(40,44,90,.5)';
      return `<g class="zz">` + [0, 1, 2].map(i => `<text x="${n1(x + i * size * .35)}" y="${n1(y - i * size * .3)}" font-size="${n1(size * (1 - i * .12))}" font-weight="800" fill="${fill}" stroke="${edge}" stroke-width="${n1(Math.max(1, size * .1))}" paint-order="stroke" style="--zx:${n1(dx)}px;--zy:${n1(dy)}px;animation-delay:${i}s">z</text>`).join('') + `</g>`;
    }
    function sunFace(R, mode) {
      const ex = R * .36, ey = -R * .1, e = R * .11, col = 'var(--sun-ink)', sw = n1(Math.max(1.2, R * .075));
      const line = (d) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"/>`;
      const closed = x => line(`M${n1(x - e * 1.3)},${n1(ey)} q${n1(e * 1.3)},${n1(e * 1.25)} ${n1(e * 2.6)},0`);
      const open = x => `<ellipse cx="${n1(x)}" cy="${n1(ey)}" rx="${n1(e * .85)}" ry="${n1(e * 1.15)}" fill="${col}"/><circle cx="${n1(x + e * .3)}" cy="${n1(ey - e * .42)}" r="${n1(e * .33)}" fill="#fff"/>`;
      const happy = x => line(`M${n1(x - e * 1.3)},${n1(ey + e * .5)} q${n1(e * 1.3)},${n1(-e * 1.7)} ${n1(e * 2.6)},0`);
      const cheeks = [-1, 1].map(sd => `<ellipse cx="${n1(sd * R * .6)}" cy="${n1(R * .16)}" rx="${n1(R * .15)}" ry="${n1(R * .09)}" fill="var(--cheek)" opacity=".6"/>`).join('');
      let f = cheeks;
      if (mode === 'sleep') f += closed(-ex) + closed(ex) + `<ellipse cx="0" cy="${n1(R * .3)}" rx="${n1(e * .55)}" ry="${n1(e * .65)}" fill="${col}"/>`;
      else if (mode === 'drowsy') f += closed(-ex) + open(ex) + line(`M${n1(-e * 1)},${n1(R * .3)} h${n1(e * 2)}`);
      else if (mode === 'awake') f += open(-ex) + open(ex) + line(`M${n1(-R * .2)},${n1(R * .24)} q${n1(R * .2)},${n1(R * .16)} ${n1(R * .4)},0`);
      else {
        f += (mode === 'wink' ? happy(-ex) + line(`M${n1(ex - e * 1.3)},${n1(ey)} h${n1(e * 2.6)}`) : happy(-ex) + happy(ex));
        f += `<path d="M${n1(-R * .3)},${n1(R * .18)} Q0,${n1(R * .66)} ${n1(R * .3)},${n1(R * .18)} Z" fill="${col}"/><path d="M${n1(-R * .14)},${n1(R * .38)} Q0,${n1(R * .3)} ${n1(R * .14)},${n1(R * .38)} Q0,${n1(R * .52)} ${n1(-R * .14)},${n1(R * .38)}Z" fill="#ff8a8a"/>`;
      }
      return f;
    }

    // ---- The valley ----
    function house(x, y, s, roof) {
      const w = s * 1.1, hh = s * .8;
      return `<g><rect x="${n1(x + w * .18)}" y="${n1(y - hh - s * .55)}" width="${n1(s * .16)}" height="${n1(s * .34)}" fill="var(--wall-sh)"/>
        <rect x="${n1(x - w / 2)}" y="${n1(y - hh)}" width="${n1(w)}" height="${n1(hh)}" fill="var(--wall)"/><rect x="${n1(x + w * .2)}" y="${n1(y - hh)}" width="${n1(w * .3)}" height="${n1(hh)}" fill="var(--wall-sh)" opacity=".6"/>
        <path d="M${n1(x - w * .64)},${n1(y - hh + 1)} L${n1(x)},${n1(y - hh - s * .62)} L${n1(x + w * .64)},${n1(y - hh + 1)}Z" fill="${roof}"/>
        <rect x="${n1(x - w * .12)}" y="${n1(y - hh * .5)}" width="${n1(w * .24)}" height="${n1(hh * .5)}" rx="${n1(s * .05)}" fill="var(--door)"/>
        <rect x="${n1(x - w * .4)}" y="${n1(y - hh * .78)}" width="${n1(w * .2)}" height="${n1(w * .2)}" fill="var(--glass)"/><rect x="${n1(x + w * .2)}" y="${n1(y - hh * .78)}" width="${n1(w * .2)}" height="${n1(w * .2)}" fill="var(--glass)"/></g>`;
    }
    function tree(x, y, s, k = 1) {
      const r = s * .5 * k;
      return `<g><rect x="${n1(x - s * .07)}" y="${n1(y - r * 1.2)}" width="${n1(s * .14)}" height="${n1(r * 1.2)}" fill="var(--trunk)"/>
        <circle cx="${n1(x)}" cy="${n1(y - r * 1.75)}" r="${n1(r)}" fill="var(--tree-1)"/><circle cx="${n1(x - r * .3)}" cy="${n1(y - r * 2)}" r="${n1(r * .5)}" fill="var(--tree-2)" opacity=".7"/></g>`;
    }
    function windmill(x, y, s) {
      const th = s * 1.35, hub = [x, y - th - s * .12], bl = s * .95, bw2 = s * .2;
      let blades = '';
      for (let i = 0; i < 4; i++) blades += `<g transform="rotate(${i * 90 + 20} ${n1(hub[0])} ${n1(hub[1])})"><rect x="${n1(hub[0] - s * .025)}" y="${n1(hub[1] - bl)}" width="${n1(s * .05)}" height="${n1(bl)}" fill="var(--blade)"/><rect x="${n1(hub[0] + s * .03)}" y="${n1(hub[1] - bl)}" width="${n1(bw2)}" height="${n1(bl * .78)}" fill="var(--mill)" stroke="var(--blade)" stroke-width="${n1(Math.max(.8, s * .025))}"/></g>`;
      return `<g><path d="M${n1(x - s * .38)},${n1(y)} L${n1(x - s * .22)},${n1(y - th)} L${n1(x + s * .22)},${n1(y - th)} L${n1(x + s * .38)},${n1(y)}Z" fill="var(--mill)"/>
        <path d="M${n1(x + s * .06)},${n1(y)} L${n1(x + s * .06)},${n1(y - th)} L${n1(x + s * .22)},${n1(y - th)} L${n1(x + s * .38)},${n1(y)}Z" fill="var(--mill-sh)"/>
        <path d="M${n1(x - s * .28)},${n1(y - th + 1)} Q${n1(x)},${n1(y - th - s * .5)} ${n1(x + s * .28)},${n1(y - th + 1)}Z" fill="var(--roof-1)"/>
        <rect x="${n1(x - s * .09)}" y="${n1(y - s * .36)}" width="${n1(s * .18)}" height="${n1(s * .36)}" rx="${n1(s * .08)}" fill="var(--door)"/>
        <g class="blades">${blades}<circle cx="${n1(hub[0])}" cy="${n1(hub[1])}" r="${n1(s * .09)}" fill="var(--blade)"/></g></g>`;
    }
    function barn(x, y, s) {
      const w = s * 1.5, hh = s * .85, rt = y - hh;
      return `<g><path d="M${n1(x - w / 2)},${n1(y)} V${n1(rt)} L${n1(x - w * .3)},${n1(rt - s * .38)} L${n1(x)},${n1(rt - s * .58)} L${n1(x + w * .3)},${n1(rt - s * .38)} L${n1(x + w / 2)},${n1(rt)} V${n1(y)}Z" fill="var(--barn)"/>
        <path d="M${n1(x - w * .56)},${n1(rt + 1)} L${n1(x - w * .3)},${n1(rt - s * .4)} L${n1(x)},${n1(rt - s * .6)} L${n1(x + w * .3)},${n1(rt - s * .4)} L${n1(x + w * .56)},${n1(rt + 1)}" fill="none" stroke="var(--barn-roof)" stroke-width="${n1(s * .1)}" stroke-linejoin="round"/>
        <rect x="${n1(x - s * .25)}" y="${n1(y - s * .55)}" width="${n1(s * .5)}" height="${n1(s * .55)}" fill="var(--wall)"/>
        <path d="M${n1(x - s * .25)},${n1(y - s * .55)} L${n1(x + s * .25)},${n1(y)} M${n1(x + s * .25)},${n1(y - s * .55)} L${n1(x - s * .25)},${n1(y)}" stroke="var(--barn)" stroke-width="${n1(s * .06)}"/>
        ${rooster(x, rt - s * .58, s * .42)}</g>`;
    }
    function rooster(x, y, s) {
      return `<g><path d="M${n1(x - s * .5)},${n1(y - s * .55)} q${n1(-s * .5)},${n1(-s * .5)} ${n1(-s * .2)},${n1(-s * .9)} q${n1(s * .2)},${n1(s * .5)} ${n1(s * .45)},${n1(s * .55)}Z" fill="#2f6f5e"/>
        <ellipse cx="${n1(x)}" cy="${n1(y - s * .45)}" rx="${n1(s * .5)}" ry="${n1(s * .38)}" fill="#f4efe4"/>
        <circle cx="${n1(x + s * .38)}" cy="${n1(y - s * .85)}" r="${n1(s * .22)}" fill="#f4efe4"/>
        <path d="M${n1(x + s * .26)},${n1(y - s * 1.04)} q${n1(s * .1)},${n1(-s * .22)} ${n1(s * .2)},0 q${n1(s * .1)},${n1(-s * .2)} ${n1(s * .18)},${n1(s * .06)}Z" fill="#e2453a"/>
        <path d="M${n1(x + s * .58)},${n1(y - s * .86)} l${n1(s * .18)},${n1(s * .06)} l${n1(-s * .18)},${n1(s * .06)}Z" fill="#f2a93b"/>
        <circle cx="${n1(x + s * .44)}" cy="${n1(y - s * .9)}" r="${n1(Math.max(.6, s * .045))}" fill="#222"/>
        <path d="M${n1(x - s * .1)},${n1(y - s * .1)} v${n1(s * .14)} M${n1(x + s * .12)},${n1(y - s * .1)} v${n1(s * .14)}" stroke="#f2a93b" stroke-width="${n1(Math.max(.8, s * .07))}"/></g>`;
    }
    function sheep(x, y, s, flip) {
      const k = s * .5, f = flip ? -1 : 1;
      return `<g class="sheepG"><g transform="translate(${n1(x)} ${n1(y)}) scale(${f} 1)">
        <path d="M${n1(-k * .5)},${n1(-k * .3)} v${n1(k * .4)} M${n1(k * .45)},${n1(-k * .3)} v${n1(k * .4)}" stroke="var(--sheep-face)" stroke-width="${n1(Math.max(.8, k * .14))}" stroke-linecap="round"/>
        <circle cx="${n1(-k * .45)}" cy="${n1(-k * .6)}" r="${n1(k * .42)}" fill="var(--sheep)"/><circle cx="${n1(0)}" cy="${n1(-k * .78)}" r="${n1(k * .5)}" fill="var(--sheep)"/><circle cx="${n1(k * .45)}" cy="${n1(-k * .6)}" r="${n1(k * .42)}" fill="var(--sheep)"/><rect x="${n1(-k * .7)}" y="${n1(-k * .7)}" width="${n1(k * 1.4)}" height="${n1(k * .45)}" rx="${n1(k * .22)}" fill="var(--sheep)"/>
        <ellipse cx="${n1(k * .95)}" cy="${n1(-k * .72)}" rx="${n1(k * .26)}" ry="${n1(k * .32)}" fill="var(--sheep-face)"/></g></g>`;
    }
    function riverD(g) {
      const w = g.w, top = yOn(g.L2, w / 2) - g.D * .01, bot = g.fgTop + g.bandH * .5, pts = 22, L = [], Rt = [];
      for (let i = 0; i <= pts; i++) {
        const k = i / pts, y = lerp(top, bot, Math.pow(k, 1.15)), x = w / 2 + Math.sin(k * 5.2 + .4) * w * .055 * k, half = .6 + k * Math.max(2, g.s * .7);
        L.push([x - half, y]); Rt.push([x + half, y]);
      }
      g.riverAt = y => { const k = Math.pow(clamp((y - top) / (bot - top), 0, 1), 1 / 1.15); return w / 2 + Math.sin(k * 5.2 + .4) * w * .055 * k; };
      return 'M' + L.map(p => p.map(n1).join(',')).join(' L') + ' L' + Rt.reverse().map(p => p.map(n1).join(',')).join(' L') + 'Z';
    }
    function valley(g) {
      const w = g.w, s = g.s, D = g.D, hz = g.hz;
      let o = `<path d="${smooth(g.L2)} L${w + 5},${n1(g.h + 5)} L-5,${n1(g.h + 5)}Z" fill="var(--hill-2)"/>`;
      o += `<path d="${smooth(g.L2)}" fill="none" stroke="var(--hill-edge)" stroke-width="${n1(Math.max(1, s * .08))}"/>`;
      // On the far slope: a windmill, trees, and a barn with a rooster.
      o += tree(.05 * w, yOn(g.L2, .05 * w) + s * .5, s, .9) + tree(.3 * w, yOn(g.L2, .3 * w) + s * .45, s) + tree(.7 * w, yOn(g.L2, .7 * w) + s * .5, s, .95) + tree(.95 * w, yOn(g.L2, .95 * w) + s * .5, s, .9);
      o += windmill(.17 * w, yOn(g.L2, .17 * w) + s * .55, s);
      o += barn(.82 * w, yOn(g.L2, .82 * w) + s * .65, s);
      o += `<path d="${smooth(g.L3)} L${w + 5},${n1(g.h + 5)} L-5,${n1(g.h + 5)}Z" fill="var(--hill-3)"/>`;
      o += `<path d="${smooth(g.L3)}" fill="none" stroke="var(--hill-edge)" stroke-width="${n1(Math.max(1, s * .08))}"/>`;
      o += `<path d="${riverD(g)}" fill="var(--river)"/>`;
      // The bridge.
      const by = hz + D * .74, bx = g.riverAt(by), bl = s * 1.3;
      o += `<path d="M${n1(bx - bl)},${n1(by)} Q${n1(bx)},${n1(by - s * .7)} ${n1(bx + bl)},${n1(by)}" fill="none" stroke="var(--bridge)" stroke-width="${n1(Math.max(1.5, s * .22))}" stroke-linecap="round"/>`;
      o += `<path d="M${n1(bx - bl * .8)},${n1(by - s * .25)} Q${n1(bx)},${n1(by - s * .9)} ${n1(bx + bl * .8)},${n1(by - s * .25)}" fill="none" stroke="var(--bridge)" stroke-width="${n1(Math.max(.8, s * .08))}"/>`;
      // The near slope: houses on the left, sheep on the right, and a few more trees.
      o += tree(.1 * w, yOn(g.L3, .1 * w) + s * .7, s, 1.1) + tree(.9 * w, yOn(g.L3, .9 * w) + s * .75, s, 1.05);
      o += house(.22 * w, yOn(g.L3, .22 * w) + s * .55, s, 'var(--roof-1)') + house(.33 * w, yOn(g.L3, .33 * w) + s * 1.1, s * .95, 'var(--roof-2)');
      o += house(.4 * w, hz + D * .9, s * 1.05, 'var(--roof-3)') + house(.63 * w, hz + D * .92, s, 'var(--roof-1)') + house(.73 * w, yOn(g.L3, .73 * w) + s * 1.3, s * .95, 'var(--roof-2)');
      o += `<g id="sheep">` + sheep(.79 * w, yOn(g.L3, .79 * w) + s * .55, s) + sheep(.86 * w, yOn(g.L3, .86 * w) + s * .8, s, true) + sheep(.67 * w, yOn(g.L3, .67 * w) + s * .6, s * .9) + `</g>`;
      return o;
    }
    function stars(g) {
      const r = C.rng(VALLEY * 7 + 3);
      let o = '';
      for (let i = 0; i < 16; i++) {
        const k = g.R * (.06 + r() * .08), x = k * 3 + r() * (g.w - k * 6), y = k * 3 + r() * (g.hz * .62 - k * 3);
        if (Math.abs(x - g.w / 2) < g.R * 2 && y > g.sunY1 - g.R * 2) continue;
        o += `<path class="tw" style="animation-delay:${(r() * 3).toFixed(2)}s" d="M${n1(x)},${n1(y - k * 2)} Q${n1(x + k * .3)},${n1(y - k * .3)} ${n1(x + k * 2)},${n1(y)} Q${n1(x + k * .3)},${n1(y + k * .3)} ${n1(x)},${n1(y + k * 2)} Q${n1(x - k * .3)},${n1(y + k * .3)} ${n1(x - k * 2)},${n1(y)} Q${n1(x - k * .3)},${n1(y - k * .3)} ${n1(x)},${n1(y - k * 2)}Z" fill="var(--star)"/>`;
      }
      return o;
    }

    // ---- The balloons and the banner ----
    function balloon(cx, g, a, b, who) {
      const bw = g.bw, eh = g.envH, cy = g.envCy, top = cy - eh / 2, bot = cy + eh / 2, bkW = g.bkW, bkH = g.bkH, bkTop = g.bkTop;
      const env = k => { const hw = bw * .5 * k, mw = bw * .13 * Math.max(k, .4); return `M${n1(cx)},${n1(top)} C${n1(cx + hw * 1.36)},${n1(top)} ${n1(cx + hw * 1.3)},${n1(cy + eh * .16)} ${n1(cx + mw)},${n1(bot)} L${n1(cx - mw)},${n1(bot)} C${n1(cx - hw * 1.3)},${n1(cy + eh * .16)} ${n1(cx - hw * 1.36)},${n1(top)} ${n1(cx)},${n1(top)}Z`; };
      const mw = bw * .13, sw = n1(Math.max(.8, bw * .018));
      let o = `<path d="M${n1(cx - mw)},${n1(bot)} L${n1(cx - bkW * .42)},${n1(bkTop)} M${n1(cx + mw)},${n1(bot)} L${n1(cx + bkW * .42)},${n1(bkTop)}" stroke="var(--rope)" stroke-width="${sw}"/>`;
      o += `<path d="${env(1)}" fill="${a}"/><path d="${env(.6)}" fill="${b}"/><path d="${env(.22)}" fill="${a}"/>`;
      o += `<ellipse cx="${n1(cx - bw * .22)}" cy="${n1(top + eh * .3)}" rx="${n1(bw * .08)}" ry="${n1(eh * .15)}" fill="#fff" opacity=".3"/>`;
      o += `<rect x="${n1(cx - mw)}" y="${n1(bot - eh * .03)}" width="${n1(mw * 2)}" height="${n1(eh * .06)}" rx="${n1(eh * .02)}" fill="#000" opacity=".22"/>`;
      // Who rides along.
      const pr = bkW * .3, py = bkTop - pr * .25;
      if (who === 'bunny') o += `<ellipse cx="${n1(cx - pr * .42)}" cy="${n1(py - pr * 1.25)}" rx="${n1(pr * .26)}" ry="${n1(pr * .8)}" fill="var(--bunny)" transform="rotate(-12 ${n1(cx - pr * .42)} ${n1(py - pr * 1.25)})"/><ellipse cx="${n1(cx + pr * .42)}" cy="${n1(py - pr * 1.25)}" rx="${n1(pr * .26)}" ry="${n1(pr * .8)}" fill="var(--bunny)" transform="rotate(12 ${n1(cx + pr * .42)} ${n1(py - pr * 1.25)})"/><ellipse cx="${n1(cx - pr * .42)}" cy="${n1(py - pr * 1.2)}" rx="${n1(pr * .11)}" ry="${n1(pr * .55)}" fill="var(--bunny-ear)" transform="rotate(-12 ${n1(cx - pr * .42)} ${n1(py - pr * 1.25)})"/><ellipse cx="${n1(cx + pr * .42)}" cy="${n1(py - pr * 1.2)}" rx="${n1(pr * .11)}" ry="${n1(pr * .55)}" fill="var(--bunny-ear)" transform="rotate(12 ${n1(cx + pr * .42)} ${n1(py - pr * 1.25)})"/><circle cx="${n1(cx)}" cy="${n1(py)}" r="${n1(pr)}" fill="var(--bunny)"/>`;
      else { const pc = `<circle cx="${n1(cx - pr * .55)}" cy="${n1(py + pr * .1)}" r="${n1(pr * .62)}"/><circle cx="${n1(cx + pr * .55)}" cy="${n1(py + pr * .1)}" r="${n1(pr * .62)}"/><circle cx="${n1(cx)}" cy="${n1(py - pr * .15)}" r="${n1(pr * .85)}"/>`; o += `<g fill="#9aa3bf" stroke="#9aa3bf" stroke-width="${n1(Math.max(1, pr * .16))}">${pc}</g><g fill="#f6f8fc">${pc}</g>`; }
      if (pr > 4) o += `<circle cx="${n1(cx - pr * .35)}" cy="${n1(py - pr * .1)}" r="${n1(pr * .13)}" fill="#2a2a36"/><circle cx="${n1(cx + pr * .35)}" cy="${n1(py - pr * .1)}" r="${n1(pr * .13)}" fill="#2a2a36"/><path d="M${n1(cx - pr * .25)},${n1(py + pr * .25)} q${n1(pr * .25)},${n1(pr * .25)} ${n1(pr * .5)},0" fill="none" stroke="#2a2a36" stroke-width="${n1(Math.max(.7, pr * .1))}" stroke-linecap="round"/>`;
      o += `<rect x="${n1(cx - bkW / 2)}" y="${n1(bkTop)}" width="${n1(bkW)}" height="${n1(bkH)}" rx="${n1(bkH * .18)}" fill="var(--basket)"/>`;
      o += `<rect x="${n1(cx - bkW * .55)}" y="${n1(bkTop - bkH * .06)}" width="${n1(bkW * 1.1)}" height="${n1(bkH * .22)}" rx="${n1(bkH * .1)}" fill="var(--basket-2)"/>`;
      o += `<path d="M${n1(cx - bkW * .25)},${n1(bkTop + bkH * .2)} v${n1(bkH * .75)} M${n1(cx)},${n1(bkTop + bkH * .2)} v${n1(bkH * .75)} M${n1(cx + bkW * .25)},${n1(bkTop + bkH * .2)} v${n1(bkH * .75)}" stroke="var(--basket-2)" stroke-width="${sw}" opacity=".7"/>`;
      return o;
    }
    // The banner's words: one line, or two on a taller banner when one line would be too small. Sizes the banner to fit.
    const mctx = document.createElement('canvas').getContext('2d');
    function measure(str, fs) { mctx.font = `850 ${fs}px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width; }
    function bannerFit(g) {
      const str = C.reward(), bh = g.bh, tl = bh * .5;
      const maxBan = g.w - 2 * g.pad - 2 * tl, room = maxBan - bh * .8;
      let fs = bh * .58, L = measure(str, fs), lines = [str], fbh = bh;
      if (L > room) { fs *= room / L; L = room; }
      if (fs < bh * .5 && str.trim().includes(' ')) {
        const words = str.split(/\s+/);
        let best = null;
        for (let i = 1; i < words.length; i++) {
          const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), m = Math.max(measure(a, 100), measure(b, 100));
          if (!best || m < best.m) best = { a, b, m };
        }
        const bh2 = Math.max(bh, Math.min(bh * 1.75, g.fgTop - g.pad - g.banTop));
        const fs2 = Math.min(bh2 * .4, 100 * room / best.m);
        if (fs2 > fs * 1.12) { fs = fs2; lines = [best.a, best.b]; L = best.m * fs / 100; fbh = bh2; }
      }
      const span = 2 * g.gx - g.bkW * .6;
      const banW = clamp(Math.max(L + bh * .8, span), Math.min(maxBan, bh * 3), maxBan);
      return { lines, fs, banW, x0: g.w / 2 - banW / 2, x1: g.w / 2 + banW / 2, y0: g.banTop, y1: g.banTop + fbh };
    }
    function bannerSvg(g, f) {
      const x0 = f.x0, x1 = f.x1, y0 = f.y0, y1 = f.y1, bh = g.bh, H = y1 - y0, tl = bh * .5, sw = n1(Math.max(1, bh * .06));
      const xL = g.w / 2 - g.gx, xR = g.w / 2 + g.gx;
      let o = `<path d="M${n1(xL)},${n1(g.bkBot - 1)} L${n1(x0 + bh * .3)},${n1(y0 + 1)} M${n1(xR)},${n1(g.bkBot - 1)} L${n1(x1 - bh * .3)},${n1(y0 + 1)}" stroke="var(--rope)" stroke-width="${n1(Math.max(.8, bh * .04))}"/>`;
      o += `<path d="M${n1(x0 + bh * .3)},${n1(y0 + bh * .2)} L${n1(x0 - tl)},${n1(y0 + bh * .2)} L${n1(x0 - tl * .55)},${n1(y0 + bh * .2 + (H - bh * .2) * .5)} L${n1(x0 - tl)},${n1(y1)} L${n1(x0 + bh * .3)},${n1(y1)}Z" fill="var(--ban-tail)"/>`;
      o += `<path d="M${n1(x1 - bh * .3)},${n1(y0 + bh * .2)} L${n1(x1 + tl)},${n1(y0 + bh * .2)} L${n1(x1 + tl * .55)},${n1(y0 + bh * .2 + (H - bh * .2) * .5)} L${n1(x1 + tl)},${n1(y1)} L${n1(x1 - bh * .3)},${n1(y1)}Z" fill="var(--ban-tail)"/>`;
      o += `<rect id="banRect" x="${n1(x0)}" y="${n1(y0)}" width="${n1(x1 - x0)}" height="${n1(H)}" rx="${n1(bh * .1)}" fill="var(--ban)" stroke="var(--ban-edge)" stroke-width="${sw}"/>`;
      const cy = (y0 + y1) / 2, lh = f.fs * 1.08;
      o += `<text id="banText" x="${n1(g.w / 2)}" text-anchor="middle" font-size="${n1(f.fs)}" font-weight="850" fill="var(--ban-text)">` +
        f.lines.map((ln, i) => `<tspan x="${n1(g.w / 2)}" y="${n1(cy + (i - (f.lines.length - 1) / 2) * lh + f.fs * .35)}">${esc(ln)}</tspan>`).join('') + `</text>`;
      return o;
    }
    function drawLift() {
      const g = G, f = bannerFit(g), xL = g.w / 2 - g.gx, xR = g.w / 2 + g.gx, small = f.fs < 11;
      // Words too small to read go on the shell's banner, in the same place.
      C.banner(small);
      // The banner waits out of sight until the goal, so its words never show through a dip in the big puff.
      E.liftIn.innerHTML = `<g id="banG">${small ? '' : bannerSvg(g, f)}</g><g class="bal">${balloon(xL, g, '#f0564a', '#ffd23f', 'bunny')}</g><g class="bal">${balloon(xR, g, '#3f8fe0', '#f4f7ff', 'puff')}</g>`;
      E.banG = E.liftIn.querySelector('#banG');
      // The two balloons' box, for tucking them inside the big puff. Their tops peek out one step before the goal.
      const x0 = xL - g.bw * .62, x1 = xR + g.bw * .62, y0 = g.envTop, y1 = g.bkBot;
      const b = g.big, sc = Math.min(b.w * .58 / (x1 - x0), b.h * .5 / (y1 - y0), 1);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const rest = [b.x - sc * cx, b.y + b.h * .12 - sc * cy];
      const peekTop = b.y - b.h * .5 - Math.max(b.h * .1, g.envH * sc * .4);
      g.tf = { rest: `translate(${n1(rest[0])}px, ${n1(rest[1])}px) scale(${sc.toFixed(4)})`, peek: `translate(${n1(rest[0])}px, ${n1(peekTop - sc * y0)}px) scale(${sc.toFixed(4)})`, up: 'translate(0px, 0px) scale(1)' };
      E.liftBob.style.setProperty('--bob', n1(-Math.max(2, g.bw * .05)) + 'px');
    }
    function setLift(at, anim) {
      const el = E.lift, from = el.style.transform || G.tf[liftAt];
      el.getAnimations().forEach(a => a.cancel());
      liftAt = at;
      el.style.transform = G.tf[at];
      el.style.visibility = at === 'rest' ? 'hidden' : '';
      E.banG.style.visibility = at === 'up' ? '' : 'hidden';
      E.liftBob.classList.toggle('bob', at !== 'rest');
      if (anim && !S.rm) return el.animate([{ transform: from, visibility: 'visible' }, { transform: G.tf[at], visibility: 'visible' }], anim);
      return null;
    }

    // ---- Building the picture ----
    function build() {
      const g = G, w = g.w, hh = g.h, R = g.R;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const farB = smooth(g.farB) + ` L${w + 5},${n1(g.fgTop + 5)} L-5,${n1(g.fgTop + 5)}Z`, farF = smooth(g.farF) + ` L${w + 5},${n1(g.fgTop + 5)} L-5,${n1(g.fgTop + 5)}Z`;
      let rays = '';
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 - Math.PI / 2, l = R * (i % 2 ? 1.58 : 1.95), wd = R * .2;
        const p = (rr, da) => `${n1(Math.cos(a + da) * rr)},${n1(Math.sin(a + da) * rr)}`;
        rays += `<path d="M${p(R * 1.12, -wd / R)} L${p(l, 0)} L${p(R * 1.12, wd / R)}Z"/>`;
      }
      const fgP = []; for (let i = 0; i <= 8; i++) fgP.push([lerp(-5, w + 5, i / 8), g.fgTop + (i % 2 ? g.bandH * .1 : -g.bandH * .04) + (i === 4 ? g.bandH * .04 : 0)]);
      const fgD = smooth(fgP) + ` L${w + 5},${hh + 5} L-5,${hh + 5}Z`;
      let tufts = '';
      const r = C.rng(VALLEY * 5 + 1), tk = Math.max(2, g.bandH * .12);
      for (let i = 0; i < 14; i++) {
        const x = r() * w, y = g.fgTop + g.bandH * (.18 + r() * .7);
        tufts += `<path d="M${n1(x - tk)},${n1(y)} q${n1(tk * .3)},${n1(-tk * 1.4)} ${n1(tk * .2)},${n1(-tk * 1.8)} q${n1(tk * .2)},${n1(tk * .9)} ${n1(tk * .4)},${n1(tk * .2)} q${n1(tk * .4)},${n1(-tk * 1.1)} ${n1(tk * .9)},${n1(-tk * 1.3)} q${n1(-tk * .2)},${n1(tk * 1)} ${n1(-tk * .1)},${n1(tk * 1.6)}Z" fill="var(--fg-2)"/>`;
        if (i % 3 === 0) tufts += `<circle cx="${n1(x + tk * 1.6)}" cy="${n1(y - tk * .9)}" r="${n1(tk * .45)}" fill="${i % 2 ? 'var(--flower)' : 'var(--flower-2)'}"/>`;
      }
      const mx = w * .13, my = g.hz * .2, mr = R * .5;
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n1(g.hz)}"><stop offset="0" id="sk0"/><stop offset=".6" id="sk1"/><stop offset="1" id="sk2"/></linearGradient>
          <radialGradient id="glowG"><stop offset="0" id="gl0" stop-opacity=".85"/><stop offset=".45" id="gl1" stop-opacity=".35"/><stop offset="1" id="gl2" stop-opacity="0"/></radialGradient>
          <linearGradient id="fogG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" id="fg0"/><stop offset=".55" id="fg1"/><stop offset="1" id="fg2"/></linearGradient>
          <linearGradient id="hazeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity=".35"/></linearGradient>
          <clipPath id="landClip"><path d="${farB}"/><path d="${farF}"/><rect x="-5" y="${n1(g.hz)}" width="${w + 10}" height="${n1(hh - g.hz + 5)}"/></clipPath>
        </defs>
        <rect width="${w}" height="${hh}" fill="url(#skyG)"/>
        <g id="stars">${stars(g)}</g>
        <path id="moon" d="M${n1(mx)},${n1(my - mr)} A${n1(mr)},${n1(mr)} 0 1,0 ${n1(mx)},${n1(my + mr)} A${n1(mr * .72)},${n1(mr)} 0 1,1 ${n1(mx)},${n1(my - mr)}Z" fill="var(--moon)"/>
        <g id="sun">
          <circle id="sunGlow" r="${n1(R * 3.2)}" fill="url(#glowG)"/>
          <g id="raysW" style="display:none"><g class="spin" id="raysIn">${rays}</g></g>
          <circle id="sunDisc" r="${n1(R)}"/>
          <circle r="${n1(R * .78)}" cx="${n1(-R * .08)}" cy="${n1(-R * .1)}" fill="#fff" opacity=".18"/>
          <g id="sunFace"></g>
          <g id="sunZ"></g>
        </g>
        <path d="${farB}" fill="var(--far-b)"/>
        <path d="${farF}" fill="var(--far-f)"/>
        <g id="land">${valley(g)}</g>
        <rect id="haze" x="-5" y="${n1(g.hz - g.fh * 1.3)}" width="${w + 10}" height="${n1(g.fgTop - g.hz + g.fh * 1.3)}" fill="url(#hazeG)" clip-path="url(#landClip)"/>
        <rect id="shade" x="-5" y="0" width="${w + 10}" height="${hh + 5}" fill="var(--shade-c)" clip-path="url(#landClip)"/>
        <g id="lift" class="lift"><g id="liftBob"><g id="liftIn" class="hop"></g></g></g>
        <g id="fog"></g>
        <g id="beams"></g>
        <g id="birds"></g>
        <path d="${fgD}" fill="var(--fg)"/>
        <g>${tufts}</g>
        <path id="fgShade" d="${fgD}" fill="var(--shade-c)"/>`;
      ['sk0', 'sk1', 'sk2', 'gl0', 'gl1', 'gl2', 'fg0', 'fg1', 'fg2', 'stars', 'moon', 'sun', 'sunGlow', 'raysW', 'raysIn', 'sunDisc', 'sunFace', 'sunZ', 'land', 'haze', 'shade', 'lift', 'liftBob', 'liftIn', 'fog', 'beams', 'birds', 'fgShade', 'sheep'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.raysIn.setAttribute('fill', 'var(--ray, #ffd84a)');
      buildFog();
      drawLift();
      sunMode = '';
    }
    function buildFog() {
      let o = '';
      puffs.forEach(p => {
        const d = cloudD(p.w, p.h, p.seed), ow = clamp(p.r0 * .05, 1, 5);
        o += `<g class="puff" data-o="${p.o}" transform="translate(${n1(p.x)} ${n1(p.y)})"><g class="pf"><g class="pw">
          <path d="${d}" transform="translate(0 ${n1(ow * .5)})" fill="var(--fog-sh)" stroke="var(--fog-sh)" stroke-width="${n1(ow * 2)}" stroke-linejoin="round"/>
          <path d="${d}" fill="url(#fogG)"/>
          <g class="face"></g>${p.big ? '<g class="snore"></g>' : ''}</g></g></g>`;
      });
      E.fog.innerHTML = o;
      E.fog.querySelectorAll('.puff').forEach(el => { const p = order[+el.dataset.o]; p.el = el; p.pf = el.firstElementChild; p.pw = p.pf.firstElementChild; p.face = p.pw.querySelector('.face'); p.snore = p.pw.querySelector('.snore'); p.mode = ''; });
    }
    function setPuffFace(p, mode) {
      if (p.mode === mode) return;
      p.mode = mode;
      p.face.innerHTML = puffFace(p, mode);
    }
    function setSnore(on) {
      const b = G.big;
      if (!b || !b.snore) return;
      const e = Math.max(9, b.r0 * .5), fy = -b.h / 2 + Math.max(b.r0 * 1.75, b.h * .44);
      b.snore.innerHTML = on && b.r0 >= 8 ? zzz(Math.min(b.w * .32, b.r0 * 2.4), fy - b.r0 * .25, e, b.r0 * .6, -b.r0 * 1.3, true) : '';
    }
    function setSun(mode) {
      if (sunMode === mode) return;
      sunMode = mode;
      E.sunFace.innerHTML = sunFace(G.R, mode);
      const R = G.R;
      E.sunZ.innerHTML = mode === 'sleep' ? zzz(R * .75, -R * .5, Math.max(10, R * .6), R * .6, -R * 1.1) : '';
    }
    const faceFor = n => n === 0 ? 'sleep' : n >= S.goal ? 'happy' : n / S.goal < .45 ? 'drowsy' : 'awake';

    // ---- Light: the sky, the sun, and the fog follow how far the sun has climbed ----
    function applyLight() {
      const P = PAL[C.dark() ? 'dark' : 'light'], k = clamp(sunK / S.goal, 0, 1), g = G;
      E.sk0.setAttribute('stop-color', tri(P.top, k)); E.sk1.setAttribute('stop-color', tri(P.mid, k)); E.sk2.setAttribute('stop-color', tri(P.hor, k));
      const sun = tri(P.sun, k), glow = tri(P.glow, k);
      E.sunDisc.setAttribute('fill', sun);
      [E.gl0, E.gl1, E.gl2].forEach(s => s.setAttribute('stop-color', glow));
      E.sunGlow.setAttribute('opacity', (.45 + .55 * k).toFixed(3));
      svg.style.setProperty('--ray', glow);
      E.stars.setAttribute('opacity', clamp(1 - k * 2.4, 0, 1).toFixed(3));
      E.moon.setAttribute('opacity', clamp(1 - k * 1.7, 0, 1).toFixed(3));
      E.moon.setAttribute('transform', `translate(0 ${n1(k * g.hz * .12)})`);
      E.fg0.setAttribute('stop-color', tri(P.rim, k)); E.fg1.setAttribute('stop-color', tri(P.fog, k)); E.fg2.setAttribute('stop-color', mix(tri(P.fog, k), tri(P.fogSh, k), .45));
      svg.style.setProperty('--fog-sh', tri(P.fogSh, k));
      E.shade.setAttribute('opacity', lerp(P.shade[0], P.shade[1], k).toFixed(3));
      E.haze.setAttribute('opacity', lerp(P.haze[0], P.haze[1], k).toFixed(3));
      E.fgShade.setAttribute('opacity', lerp(P.fgShade[0], P.fgShade[1], k).toFixed(3));
      E.sun.setAttribute('transform', `translate(${n1(g.sunX)} ${n1(sunY())})`);
    }
    const sunY = () => lerp(G.sunY0, G.sunY1, clamp(sunK / S.goal, 0, 1));
    function sunTo(n, dur = 650) {
      if (sunTw) { sunTw.cancel(); sunTw = null; }
      if (S.rm || dur <= 0) { sunK = n; applyLight(); return Promise.resolve(); }
      const from = sunK;
      sunTw = C.tween(dur, e => { sunK = from + (n - from) * e; applyLight(); }, C.ease.inOut);
      return sunTw;
    }

    // ---- Drawing a count at rest ----
    function stopAll() {
      if (sunTw) { sunTw.cancel(); sunTw = null; }
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      E.beams.innerHTML = ''; E.birds.innerHTML = '';
      clearTimeout(winkT);
      order.forEach(p => clearTimeout(p.ft));
    }
    function drawStatic() {
      turn++;
      stopAll();
      const n = S.count, N = S.goal;
      sunK = n; applyLight();
      order.forEach(p => { const gone = p.o < n; p.el.style.display = gone ? 'none' : ''; p.pf.style.opacity = ''; setPuffFace(p, 'sleep'); });
      setSnore(n === N - 1);
      setSun(faceFor(n));
      E.raysW.style.display = n === N ? '' : 'none';
      setLift(n === N ? 'up' : n === N - 1 ? 'peek' : 'rest');
      E.lift.style.opacity = '';
      syncCount();
      if (n === N) C.showAgain(0);
    }
    function syncCount() {
      const g = G, atGoal = S.count === S.goal;
      countEl.hidden = atGoal;
      if (atGoal) return;
      const side = g.btn + g.gap * 2, top = g.fgTop + g.bandH * .12, hh = g.bandH * .8;
      Object.assign(countEl.style, { left: side + 'px', right: side + 'px', top: n1(top) + 'px', height: n1(hh) + 'px' });
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      C.fit(countEl, Math.min(hh * .82, 70), 9);
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', n1(Math.max(G.gap * .5, (G.bandH - G.btn) / 2)) + 'px');
      layoutFog();
      build();
      drawStatic();
    }

    // ---- Sounds: soft air, warm notes, birdsong. No pops. ----
    const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const note = k => 523.25 * Math.pow(2, PENT[clamp(Math.round(k * (PENT.length - 1)), 0, PENT.length - 1)] / 12);
    function airSnd() { C.snd.noise({ type: 'bandpass', freq: 600, freq2: 1500, q: .6, dur: .8, vol: .022, attack: .3 }); }
    function stepSnd(n) { airSnd(); C.snd.bell(note(n / S.goal), { at: .28, vol: .045, dur: 1.3 }); }
    function backSnd() { C.snd.tone({ f: 620, f2: 470, dur: .3, vol: .035, attack: .03 }); }
    function chirps(at = 0) { [0, .14, .5, .62, 1.1].forEach((d, i) => C.snd.tone({ f: 2500 + i * 120, f2: 3400 + i * 90, dur: .07, vol: .02, at: at + d, attack: .01 })); }
    function chord() {
      [261.63, 329.63, 392, 523.25].forEach((f, i) => C.snd.tone({ f, type: 'triangle', attack: .35, dur: 2.6, vol: .03, lp: 1500, at: i * .05 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: .5 + i * .16, vol: .04, dur: 1.5 }));
    }
    function yawnSnd() { C.snd.tone({ f: 330, f2: 210, type: 'triangle', attack: .12, dur: .7, vol: .03, lp: 900 }); }

    // ---- One step ----
    function beam(p) {
      const g = G, sx = g.sunX, sy = lerp(g.sunY0, g.sunY1, S.count / S.goal), tx = p.x, ty = p.y, ww = p.w * .38, id = 'bm' + (Math.random() * 1e9 | 0);
      const el = C.s('g', {});
      el.innerHTML = `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n1(sx)}" y1="${n1(sy)}" x2="${n1(tx)}" y2="${n1(ty)}"><stop offset="0" stop-color="#fff6c8" stop-opacity=".3"/><stop offset=".72" stop-color="#ffefa0" stop-opacity=".95"/><stop offset="1" stop-color="#ffefa0" stop-opacity="0"/></linearGradient></defs>
        <path d="M${n1(sx - g.R * .5)},${n1(sy)} L${n1(sx + g.R * .5)},${n1(sy)} L${n1(tx + ww)},${n1(ty)} L${n1(tx - ww)},${n1(ty)}Z" fill="url(#${id})"/>`;
      E.beams.appendChild(el);
      el.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 1300, easing: 'ease-in-out' }).onfinish = () => el.remove();
    }
    function wake(p) {
      clearTimeout(p.ft);
      p.el.style.display = '';
      p.pf.getAnimations().forEach(a => a.cancel()); p.pw.getAnimations().forEach(a => a.cancel());
      if (S.rm) { p.pf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }); return; }
      beam(p);
      p.ft = setTimeout(() => setPuffFace(p, 'awake'), 260);
      p.pw.animate([{ transform: 'none' }, { transform: 'scale(1.07, .92)', offset: .4 }, { transform: 'scale(.97, 1.04)', offset: .75 }, { transform: 'none' }], { duration: 420, delay: 240, easing: 'ease-out' });
      const g = G, dx = p.side * (g.w * .16 + Math.abs(p.x - g.w / 2) * .45), dy = -(p.y + p.h * .7 + g.h * .08), rot = p.side * 9;
      p.pf.animate([
        { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${n1(dx * .15)}px, ${n1(dy * .22)}px) rotate(${n1(rot * .3)}deg)`, opacity: 1, offset: .3 },
        { transform: `translate(${n1(dx)}px, ${n1(dy)}px) rotate(${n1(rot)}deg) scale(.82)`, opacity: 0 }
      ], { duration: 1500, delay: 600, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
    }
    function unwake(p) {
      clearTimeout(p.ft);
      p.pf.getAnimations().forEach(a => a.cancel()); p.pw.getAnimations().forEach(a => a.cancel());
      p.el.style.display = ''; p.pf.style.opacity = '';
      setPuffFace(p, 'sleep');
      if (S.rm) { p.pf.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 }); return; }
      p.pf.animate([{ transform: `translate(${n1(p.side * G.w * .08)}px, ${n1(-G.h * .2)}px)`, opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'translate(0px, 0px)', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    function stepUp(n) {
      const N = S.goal, p = order[n - 1];
      sunTo(n);
      setSun(faceFor(n));
      syncCount();
      wake(p);
      stepSnd(n);
      if (n === N - 1) {
        setSnore(true);
        if (!S.rm) { const a = setLift('peek', { duration: 1100, delay: 1400, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }); if (a) E.lift.style.visibility = ''; }
        else setLift('peek');
      }
      C.busy(2150);
    }
    function stepDown(n) {
      const N = S.goal, p = order[n];
      sunTo(n, 500);
      setSun(faceFor(n));
      syncCount();
      unwake(p);
      if (n === N - 2) { setSnore(false); setLift('rest'); }
      backSnd();
      C.busy(750);
    }

    // ---- The goal ----
    async function finale() {
      const g = now(), N = S.goal, big = G.big;
      C.busy(3600);
      setSnore(false);
      if (S.rm) {
        sunTo(N, 0); setSun('happy');
        E.raysW.style.display = '';
        big.pf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' });
        setLift('up');
        E.lift.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
        chord();
        syncCount();
        C.showAgain(0);
        return;
      }
      syncCount();
      sunTo(N, 1200);
      setSun('awake');
      beam(big);
      await sleep(300);
      if (g !== now()) return;
      setPuffFace(big, 'yawn'); yawnSnd();
      big.pw.animate([{ transform: 'none' }, { transform: 'scale(1.1, .9)', offset: .5 }, { transform: 'scale(.96, 1.05)', offset: .8 }, { transform: 'none' }], { duration: 800, easing: 'ease-in-out' });
      await sleep(650);
      if (g !== now()) return;
      setPuffFace(big, 'awake'); setSun('happy');
      big.pf.animate([
        { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${n1(-G.w * .08)}px, ${n1(-G.h * .1)}px) rotate(-4deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${n1(-G.w * .7)}px, ${n1(-(big.y + big.h))}px) rotate(-12deg) scale(.75)`, opacity: 0 }
      ], { duration: 1800, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
      E.raysW.style.display = '';
      E.raysW.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)' });
      chord();
      await sleep(300);
      if (g !== now()) return;
      setLift('up', { duration: 1900, easing: 'cubic-bezier(.25,.8,.35,1)' });
      E.banG.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 250, easing: 'ease-out', fill: 'backwards' });
      await sleep(1100);
      if (g !== now()) return;
      birds(); hopSheep(); chirps();
      C.showAgain(700);
    }
    function birds() {
      const g = G, k = Math.max(4, g.s * .42), y0 = clamp(g.sunY1 + g.R * 1.7, g.pad + k, g.banTop - k * 2);
      let o = '';
      [[0, 0], [-1.6, -.9], [-1.6, .9], [-3.2, -1.6], [-3.2, 1.6]].forEach(([dx, dy], i) => {
        o += `<path class="bird" d="M${n1(dx * k * 1.4 - k)},${n1(y0 + dy * k)} q${n1(k * .5)},${n1(-k * .7)} ${n1(k)},0 q${n1(k * .5)},${n1(-k * .7)} ${n1(k)},0" fill="none" stroke="var(--bird)" stroke-width="${n1(Math.max(1.2, k * .2))}" stroke-linecap="round" stroke-linejoin="round"/>`;
      });
      E.birds.innerHTML = `<g>${o}</g>`;
      const grp = E.birds.firstElementChild;
      grp.animate([{ transform: `translate(${n1(-g.w * .05)}px, ${n1(k)}px)` }, { transform: `translate(${n1(g.w * .55)}px, ${n1(-k)}px)`, offset: .5 }, { transform: `translate(${n1(g.w * 1.15)}px, ${n1(k * .5)}px)` }], { duration: 5200, easing: 'linear', fill: 'forwards' }).onfinish = () => { E.birds.innerHTML = ''; };
      grp.querySelectorAll('.bird').forEach((b, i) => { b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center'; b.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(-.6)' }, { transform: 'scaleY(1)' }], { duration: 420, iterations: 12, delay: i * 60 }); });
    }
    function hopSheep() {
      E.sheep.querySelectorAll('.sheepG').forEach((el, i) => el.animate([{ transform: 'none' }, { transform: `translateY(${n1(-G.s * .35)}px)`, offset: .35 }, { transform: 'none', offset: .6 }, { transform: 'none' }], { duration: 700, delay: i * 150, iterations: 2, easing: 'ease-out' }));
    }

    // ---- New day: the balloons float away, the sun sinks, and the puffs drift back in to sleep ----
    function newDay() {
      const wasUp = liftAt === 'up';
      drawStatic();
      if (S.rm) return;
      sunK = S.goal; applyLight();
      sunTo(0, 1100);
      // The balloons get a head start, so they are mostly gone before the fog rolls in over them.
      const lead = wasUp ? 280 : 0;
      C.busy(1700 + lead);
      order.forEach((p, i) => {
        p.pf.animate([{ transform: `translate(${n1(p.side * G.w * .12)}px, ${n1(-(p.y + p.h))}px)`, opacity: 0 }, { transform: 'translate(0px, 0px)', opacity: 1 }],
          { duration: 900, delay: lead + (order.length - 1 - i) * Math.min(45, 700 / order.length), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
      });
      if (wasUp) {
        const away = { duration: 800, easing: 'cubic-bezier(.45,0,.8,.5)' };
        E.lift.animate([{ transform: G.tf.up, visibility: 'visible' }, { transform: `translate(0px, ${n1(-G.h * .4)}px) scale(1)`, visibility: 'visible' }], away);
        E.lift.animate([{ opacity: 1 }, { opacity: 0, offset: .6 }, { opacity: 0 }], { duration: 800 });
        E.banG.animate([{ visibility: 'visible' }, { visibility: 'visible' }], away);
      }
      C.snd.noise({ type: 'bandpass', freq: 1400, freq2: 500, q: .6, dur: 1, vol: .022, attack: .3 });
    }

    return {
      layout,
      rewardBox: (w, h) => ({ x: w * .05, y: G.banTop || h, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') { newDay(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); unwake(G.big); backSnd(); C.busy(750); return; }
        if (o.dir > 0) stepUp(o.to); else stepDown(o.to);
      },
      bump(dir) {
        if (dir <= 0 || S.count !== S.goal) return;
        clearTimeout(winkT);
        setSun('wink');
        winkT = setTimeout(() => setSun('happy'), 700);
        if (!S.rm) E.liftIn.animate([{ transform: 'none' }, { transform: `translateY(${n1(-G.bw * .14)}px)`, offset: .4 }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
        chirps();
      },
      theme() { applyLight(); },
      motion() { drawStatic(); },
      state() {
        const gone = order.filter(p => p.el && (p.el.style.display === 'none' || getComputedStyle(p.pf).opacity === '0')).length;
        return { sunY: Math.round(sunY()), puffs: order.length, gone, lift: liftAt, sun: sunMode };
      }
    };
  }
});
