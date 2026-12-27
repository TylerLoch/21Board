/*
 * Marble jar.
 * Each tap rolls one glass marble down a wooden run. It drops into the jar with a clink and settles into a real,
 * jumbled heap that climbs toward a gold ribbon. One step before the goal, a gold marble waits at the top of the run.
 * The gold marble lands, the ribbon's bow pops, and the jar comes up close and turns into a kaleidoscope made of
 * the class's own marbles, slowly turning inside the gold ribbon.
 * The heap is worked out from the goal alone with plain math, in jar units, so every device and every window size
 * shows the same heap, marble for marble. Again starts a new jar with a new heap.
 */
Carrots.mode({
  key: 'marble-jar',
  canvas: true,
  css: `
    /* ---- Marble jar ---- */
    :root {
      --wall-1: #f3fafb; --wall-2: #d3e6ec; --beam: rgba(255, 247, 222, .6);
      --wood-top: #dcae74; --wood-1: #9a6738; --wood-2: #74471f; --grain: rgba(50, 25, 5, .16);
      --count: #fff8ea; --count-sh: rgba(45, 22, 4, .55); --side: #22404c;
      --glass: rgba(205, 233, 245, .34); --glass-wall: rgba(140, 188, 208, .4); --glass-edge: #719bad; --glass-hi: rgba(255, 255, 255, .92); --glass-lip: rgba(225, 242, 249, .7);
      --shadow: rgba(20, 45, 55, .2); --track: #d39150; --track-2: #a46830; --track-back: #8a5525; --track-hi: #f5c995; --screw: #6f4119;
      --gold-dk: #976600; --kal-1: #fffdf6; --kal-2: #d9ecf2;
    }
    :root[data-dark="1"] {
      --wall-1: #23324b; --wall-2: #111726; --beam: rgba(255, 220, 160, .055);
      --wood-top: #8e633a; --wood-1: #5f3e20; --wood-2: #40260d; --grain: rgba(0, 0, 0, .25);
      --count: #ffe8c4; --count-sh: rgba(0, 0, 0, .6); --side: #f4ead6;
      --glass: rgba(150, 196, 228, .1); --glass-wall: rgba(150, 196, 228, .24); --glass-edge: #8fb5ca; --glass-hi: rgba(255, 255, 255, .55); --glass-lip: rgba(150, 196, 228, .22);
      --shadow: rgba(0, 0, 0, .45); --track: #a46d38; --track-2: #7a4b21; --track-back: #573414; --track-hi: #d6a36c; --screw: #3f250c;
      --gold-dk: #8a5d00; --kal-1: #2a3654; --kal-2: #0d1220;
    }
    #win {
      background: linear-gradient(116deg, transparent 0 30%, var(--beam) 30% 43%, transparent 43% 49%, var(--beam) 49% 54%, transparent 54%),
        radial-gradient(130% 110% at 50% 18%, var(--wall-1), var(--wall-2));
    }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #kal { position: absolute; display: none; pointer-events: none; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: safe center; justify-content: safe center; text-align: center;
      white-space: nowrap; overflow: hidden; color: var(--count); font-weight: 850; font-variant-numeric: tabular-nums; line-height: 1.1;
      pointer-events: none; text-shadow: 0 .06em 0 var(--count-sh);
    }
    #count.side { color: var(--side); text-shadow: none; line-height: 1.04; letter-spacing: -.01em; }
    #count.side.words { white-space: normal; text-wrap: balance; }
    #count.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    .twk { transform-box: fill-box; transform-origin: center; animation: twk 1.6s ease-in-out infinite; }
    @keyframes twk { 0%, 100% { transform: scale(.5); opacity: .5; } 50% { transform: scale(1); opacity: 1; } }
    body.rm .twk, body.rm #count.pop { animation: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <canvas id="kal" aria-hidden="true"></canvas>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    // Six glass colors. Color 6 is the gold marble, always the last one.
    const RAINBOW = ['#e63946', '#ff8c1a', '#ffd60a', '#2ec27e', '#3584e4', '#9b4dca'], GOLD = '#f2b705', TAU = Math.PI * 2;
    // The jar, in jar units: the inside is 100 wide, the floor is y = 0, y goes up.
    const JW = 50, BODY = 120, NECK = 34, SH = 141, LIP0 = 149, LIP1 = 156, LIPW = 38, WALL = 3, FILL = 100, JWU = 140, BOW0 = .8, BOW1 = 1.35;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), cvs = $('kal'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const hexRgb = x => { const v = parseInt(x.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
    const mix = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const colorOf = c => c === 6 ? GOLD : RAINBOW[c];
    const star4 = (x, y, s) => `M${n1(x)},${n1(y - s)} Q${n1(x + s * .16)},${n1(y - s * .16)} ${n1(x + s)},${n1(y)} Q${n1(x + s * .16)},${n1(y + s * .16)} ${n1(x)},${n1(y + s)} Q${n1(x - s * .16)},${n1(y + s * .16)} ${n1(x - s)},${n1(y)} Q${n1(x - s * .16)},${n1(y - s * .16)} ${n1(x)},${n1(y - s)}Z`;
    const STAR5 = (() => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10.5 : 25; d += (i ? 'L' : 'M') + n1(Math.cos(a) * r) + ',' + n1(Math.sin(a) * r); } return d + 'Z'; })();
    // A cat's-eye swirl: three light petals and three dark ones.
    const PL = 'M0,0 C10,-12 30,-15 43,-5 C30,-2 14,4 0,0Z', PD = 'M0,0 C8,-9 22,-11 33,-4 C22,-1 10,3 0,0Z';
    const BOW = ['M-1,1 C-3,5 -4.5,8.5 -6.5,13 L-3.6,11.6 L-2.6,14.6 C-1.2,9.5 -.2,5.5 .8,1.2Z', 'M1,1 C3,5 4,8.5 5.8,12.6 L3.2,11.8 L2.4,14.4 C1.2,9.5 .4,5.5 -.6,1.2Z',
      'M0,0 C-4,-8 -12.5,-9 -12.5,-3 C-12.5,2 -5,2.2 0,0Z', 'M0,0 C4,-8 12.5,-9 12.5,-3 C12.5,2 5,2.2 0,0Z'];
    const BOW_ART = `<g stroke="var(--gold-dk)" stroke-width=".6" stroke-linejoin="round">${BOW.map(d => `<path d="${d}" fill="url(#bowG)"/>`).join('')}
      <path d="M-2,-1 C-5,-5 -9.5,-5.5 -10,-3 M2,-1 C5,-5 9.5,-5.5 10,-3" fill="none" stroke-width=".7" opacity=".55"/><ellipse rx="2.6" ry="3.1" fill="#f2b416"/></g>`;
    let G = null, E = {}, mar = [], waiting = false, epoch = 0;
    const X = u => G.cx + u * G.k, Y = v => G.jy - (v + WALL) * G.k;

    // ---- The heap ----
    // Marbles drop in one at a time and roll to the lowest spot they can reach: the floor, a wall, or a cradle of two
    // marbles. Only + - * / and square roots, and a seeded random, so every device works out the same heap.
    function deposit(N, r, sd) {
      const R = C.rng(sd), P = [], d2 = 4 * r * r, e = 1e-7, xl = -JW + r, xr = JW - r;
      const free = (x, y) => {
        for (let j = 0; j < P.length; j++) {
          const q = P[j], dx = q.x - x, dy = q.y - y;
          if (dx * dx + dy * dy < d2 - 1e-6) return false;
          if (q.y > y + r * .5 && Math.abs(dx) < r) return false;   // no hiding under another marble
        }
        return true;
      };
      for (let i = 0; i < N; i++) {
        const tx = xl + R() * (xr - xl);
        let best = null, bs = Infinity;
        const tryAt = (x, y) => {
          if (x < xl - e || x > xr + e || y < r - e) return;
          if (x < xl) x = xl;
          if (x > xr) x = xr;
          if (!free(x, y)) return;
          const sc = y + Math.abs(x - tx) * .35;
          if (sc < bs - 1e-9) { bs = sc; best = { x, y }; }
        };
        tryAt(tx, r); tryAt(xl, r); tryAt(xr, r);
        for (let a = 0; a < P.length; a++) {
          const p = P[a], fy = r - p.y;
          if (fy * fy < d2) { const dx = Math.sqrt(d2 - fy * fy); tryAt(p.x - dx, r); tryAt(p.x + dx, r); }
          // Against a wall, it rests on a marble only when that marble sits inward, so the wall holds it.
          let wx = p.x - xl; if (wx > r * .3 && wx * wx < d2) tryAt(xl, p.y + Math.sqrt(d2 - wx * wx));
          wx = xr - p.x; if (wx > r * .3 && wx * wx < d2) tryAt(xr, p.y + Math.sqrt(d2 - wx * wx));
          for (let b = a + 1; b < P.length; b++) {
            const q = P[b], ux = q.x - p.x, uy = q.y - p.y, dd = ux * ux + uy * uy;
            if (dd >= 4 * d2 || dd < 1e-9) continue;
            const hh = Math.sqrt(d2 / dd - .25), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2;
            let cx = mx - uy * hh, cy = my + ux * hh;
            if (my - ux * hh > cy) { cx = mx + uy * hh; cy = my - ux * hh; }
            // It rests on both when it sits between them and not far below either: a cradle, or wedged in a gap.
            if (cy < Math.max(p.y, q.y) - r * .5 || cx < Math.min(p.x, q.x) - e || cx > Math.max(p.x, q.x) + e) continue;
            tryAt(cx, cy);
          }
        }
        // Nowhere to roll: it drops straight down onto whatever is below.
        if (!best) { let y = r; P.forEach(p => { const dx = p.x - tx; if (dx * dx < d2) y = Math.max(y, p.y + Math.sqrt(d2 - dx * dx)); }); best = { x: tx, y }; }
        P.push(best);
      }
      let top = 0; P.forEach(p => { top = Math.max(top, p.y + r); });
      return { r, P, top };
    }
    const heapCache = new Map();
    function heap(N, sd) {
      const key = N + ':' + sd;
      if (heapCache.has(key)) return heapCache.get(key);
      // Marbles sized so the full heap comes up to about the same place in every jar. A heap's height jumps a little
      // with marble size, so a few sizes are tried and the closest one wins.
      let best = null;
      const tryR = rr => { const h = deposit(N, Math.min(19, rr), sd); if (!best || Math.abs(h.top - FILL) < Math.abs(best.top - FILL)) best = h; return h; };
      let r = Math.min(19, Math.sqrt(2 * JW * FILL * .8 / (N * Math.PI))), h = tryR(r);
      for (let it = 0; it < 4 && Math.abs(h.top - FILL) > 3 && !(r >= 19 && h.top < FILL); it++) { r = Math.min(19, r * Math.sqrt(FILL / h.top)); h = tryR(r); }
      for (const k of [.97, 1.03, .94, .91, .88, .85, .8]) { if (Math.abs(best.top - FILL) <= 4 || (best.r >= 19 && best.top < FILL)) break; tryR(best.r * k); }
      const H = best;
      // About the same number of each color, shuffled. The last marble is gold.
      const R = C.rng((sd ^ 0x5bd1e995) >>> 0), m = N - 1, c = Math.min(6, m), cols = [];
      for (let i = 0; i < m; i++) cols.push(c <= 1 ? 0 : Math.round((i % c) * 5 / (c - 1)));
      for (let i = m - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), tmp = cols[i]; cols[i] = cols[j]; cols[j] = tmp; }
      cols.push(6);
      H.cols = cols;
      H.rot = H.P.map(() => Math.floor(R() * 360));
      // The ribbon sits just above the full heap, so the marbles fill up to it and none hide behind it.
      H.ribbon = H.top + 2.2;
      heapCache.set(key, H);
      return H;
    }

    // ---- Fitting the scene to the window ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const H0 = heap(S.goal, C.seed());
      const side = Math.round(clamp(w * .025, 6, 40)), top = Math.round(clamp(hh * .03, 4, 26));
      const plan = wide => {
        const fh = Math.round(Math.max(btn + 8, wide ? 0 : clamp(hh * .1, 22, 84))), s = Math.round(clamp(fh * .17, 3, 12));
        const base = hh - fh - s, jy = base + s * .6, availH = jy - top, availW = w - side * 2;
        const ramp = w >= 300 && availH >= 150;
        const k = Math.max(.1, Math.min(availH / (LIP1 + WALL + (ramp ? 2 * H0.r + 30 : 8)), availW / JWU));
        return { fh, s, base, jy, availH, availW, ramp, k, jw: JWU * k, wide: availW >= JWU * k * 2.6 };
      };
      let P = plan(false);
      if (P.wide) { const Q = plan(true); if (Q.wide) P = Q; }
      G = { W: w, H: hh, btn, gap, side, top, heap: H0, rU: H0.r, ...P };
      // A wide window: the run on the left, the jar, then big words on the right.
      G.cx = G.wide ? side + G.jw * .8 + (G.availW - G.jw * 2.6) * .3 + G.jw / 2 : w / 2;
      G.r = H0.r * G.k;
      G.rowTop = G.base + G.s;
      win.style.setProperty('--btn-bottom', n1((G.fh - btn) / 2) + 'px');
      if (G.wide) {
        const l = Math.round(G.cx + G.jw / 2 + gap), hgt = Math.round(clamp(110 * G.k, 40, G.availH));
        G.cb = { l, r: w - side, h: hgt, t: Math.round(clamp(Y(76) - hgt / 2, top, G.jy - hgt)) };
      }
      // The kaleidoscope: as big as the room above the shelf, left of the words on a wide window.
      {
        const ax0 = side, ax1 = G.wide ? G.cb.l - gap : w - side, ay0 = top, ay1 = G.jy, aw = ax1 - ax0, ah = ay1 - ay0;
        const R0 = Math.max(12, Math.min(aw / 2, ah / 2.16)), ring = clamp(R0 * .07, 3, 26), bowS = R0 * .013, pad = bowS * 10;
        const cx = clamp(G.cx, ax0 + R0, ax1 - R0), cy = ay0 + (ah - 2 * R0 - pad) / 2 + pad + R0;
        G.kd = { cx, cy, R: R0 - ring, R0, ring, bowS, x0: Math.round(cx - R0 - 2), y0: Math.round(cy - R0 - pad - 2), w: Math.round(2 * R0 + 4), h: Math.round(2 * R0 + pad + 4) };
      }
      build();
      drawStatic();
    }

    // ---- Drawing ----
    function defs() {
      const sym = (id, c) => {
        const lt = mix(c, '#ffffff', .62), dk = mix(c, '#000000', .32);
        return `<symbol id="${id}" viewBox="-50 -50 100 100" overflow="visible"><circle r="48" fill="${c}"/>${[0, 120, 240].map(a => `<path d="${PL}" fill="${lt}" opacity=".85" transform="rotate(${a})"/>`).join('')}${[60, 180, 300].map(a => `<path d="${PD}" fill="${dk}" opacity=".6" transform="rotate(${a})"/>`).join('')}</symbol>`;
      };
      return `<defs>${RAINBOW.map((c, i) => sym('mb' + i, c)).join('')}
        <radialGradient id="goldB" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff2a8"/><stop offset=".55" stop-color="#f2b705"/><stop offset="1" stop-color="#a86f00"/></radialGradient>
        <symbol id="mb6" viewBox="-50 -50 100 100" overflow="visible"><circle r="48" fill="url(#goldB)"/><path d="${STAR5}" fill="#fff6c4" opacity=".85"/></symbol>
        <radialGradient id="mshG" cx="36%" cy="32%" r="72%"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".32" stop-color="#fff" stop-opacity=".08"/><stop offset=".72" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
        <symbol id="msh" viewBox="-50 -50 100 100" overflow="visible"><circle r="48" fill="url(#mshG)"/><path d="M-30,25 Q0,50 30,25 Q0,38 -30,25Z" fill="#fff" opacity=".3"/>
          <ellipse cx="-17" cy="-22" rx="14" ry="8" transform="rotate(-35 -17 -22)" fill="#fff" opacity=".92"/><circle cx="-3" cy="-34" r="3.4" fill="#fff" opacity=".8"/>
          <circle r="48" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="2.4"/></symbol>
        <linearGradient id="woodG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wood-1)"/><stop offset="1" style="stop-color:var(--wood-2)"/></linearGradient>
        <linearGradient id="ribG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe385"/><stop offset=".45" stop-color="#f2b416"/><stop offset="1" stop-color="#c58800"/></linearGradient>
        <linearGradient id="bowG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe385"/><stop offset=".5" stop-color="#f2b416"/><stop offset="1" stop-color="#b87d00"/></linearGradient>
        <radialGradient id="flashG"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".4" stop-color="#fff6c8" stop-opacity=".6"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
      </defs>`;
    }
    function shelfSvg() {
      const { W, H, base, s, k, cx } = G;
      let grain = '';
      for (let i = 0; i < 3; i++) { const y = base + s + (H - base - s) * (.3 + i * .22); grain += `<path d="M0,${n1(y)} C${n1(W * .3)},${n1(y - 3)} ${n1(W * .6)},${n1(y + 3)} ${W},${n1(y - 1)}" stroke="var(--grain)" stroke-width="1.4" fill="none"/>`; }
      return `<g id="shelf"><rect x="0" y="${n1(base + s)}" width="${W}" height="${n1(H - base - s + 1)}" fill="url(#woodG)"/>${grain}
        <rect x="0" y="${n1(base)}" width="${W}" height="${s}" fill="var(--wood-top)"/><rect x="0" y="${n1(base + s - 1)}" width="${W}" height="1.5" fill="rgba(0,0,0,.15)"/>
        <ellipse id="jarShadow" cx="${n1(cx)}" cy="${n1(G.jy)}" rx="${n1(56 * k)}" ry="${n1(Math.max(1.5, s * .38))}" fill="var(--shadow)"/></g>`;
    }
    // The jar's outline, pushed out by o jar units: neck, shoulders, straight sides, a round-cornered floor.
    function jarD(o) {
      const w = JW + o, n = NECK + o, rc = Math.min(G.rU, 14) + o, b = -o, P = (u, v) => n1(X(u)) + ',' + n1(Y(v));
      return `M${P(-n, LIP0)} L${P(-n, SH)} C${P(-n, SH - 9)} ${P(-w, BODY + 11)} ${P(-w, BODY)} L${P(-w, b + rc)} Q${P(-w, b)} ${P(-w + rc, b)} L${P(w - rc, b)} Q${P(w, b)} ${P(w, b + rc)} L${P(w, BODY)} C${P(w, BODY + 11)} ${P(n, SH - 9)} ${P(n, SH)} L${P(n, LIP0)}`;
    }
    function frontSvg() {
      const k = G.k, P = (u, v) => n1(X(u)) + ',' + n1(Y(v));
      const L = (x1, y1, x2, y2, wd, op) => `<path d="M${P(x1, y1)} L${P(x2, y2)}" stroke="var(--glass-hi)" stroke-width="${n1(Math.max(1, wd * k))}" opacity="${op}"/>`;
      return `<g id="front" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${jarD(WALL / 2)}" stroke="var(--glass-wall)" stroke-width="${n1(WALL * k)}"/>
        <path d="${jarD(WALL)}" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(1.2, .75 * k))}"/>
        <path d="${jarD(0)}" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(.6, .3 * k))}" opacity=".5"/>
        <rect x="${n1(X(-LIPW))}" y="${n1(Y(LIP1))}" width="${n1(2 * LIPW * k)}" height="${n1((LIP1 - LIP0 + 1) * k)}" rx="${n1(2.5 * k)}" fill="var(--glass-lip)" stroke="var(--glass-edge)" stroke-width="${n1(Math.max(1.2, .75 * k))}"/>
        ${L(-42, 14, -42, 104, 4.2, .75)}${L(-34.5, 22, -34.5, 50, 1.6, .6)}${L(43.5, 66, 43.5, 108, 2.2, .45)}
        <path d="M${P(-44, 124)} Q${P(-40, 134)} ${P(-30, 138)}" stroke="var(--glass-hi)" stroke-width="${n1(Math.max(1, 2 * k))}" opacity=".6"/>
        <path d="M${P(-40, 2.5)} Q${P(0, -.5)} ${P(40, 2.5)}" stroke="var(--glass-hi)" stroke-width="${n1(Math.max(1, 1.2 * k))}" opacity=".4"/></g>`;
    }
    const bowTf = sc => `translate(${n1(G.bowAt[0])} ${n1(G.bowAt[1])}) scale(${(G.k * sc).toFixed(4)})`;
    const bowCss = sc => `translate(${n1(G.bowAt[0])}px, ${n1(G.bowAt[1])}px) scale(${(G.k * sc).toFixed(4)})`;
    // The gold ribbon tied around the jar marks the goal. Its front sags a little, like a band seen from above.
    function ribbonSvg() {
      const k = G.k, v = G.heap.ribbon, xa = -(JW + WALL + .5), xb = -xa, hw = 3.3, sg = 5, P = (u, vv) => n1(X(u)) + ',' + n1(Y(vv));
      const curve = dy => `M${P(xa, v + dy)} Q${P(0, v + dy - sg)} ${P(xb, v + dy)}`;
      const band = `M${P(xa, v + hw)} Q${P(0, v + hw - sg)} ${P(xb, v + hw)} L${P(xb, v - hw)} Q${P(0, v - hw - sg)} ${P(xa, v - hw)}Z`;
      G.bowAt = [X(JW + 1), Y(v - .4)];
      return `<g id="ribbon"><path d="${band}" fill="url(#ribG)" stroke="var(--gold-dk)" stroke-width="${n1(Math.max(.8, .35 * k))}"/>
        <path d="${curve(1.4)}" fill="none" stroke="#fff4c4" stroke-width="${n1(Math.max(.8, .9 * k))}" stroke-linecap="round" opacity=".7"/>
        <path id="sweep" d="${curve(0)}" fill="none" stroke="#fffdf0" stroke-width="${n1(Math.max(1.5, 4.5 * k))}" stroke-linecap="round" pathLength="100" stroke-dasharray="14 200" stroke-dashoffset="14" opacity="0"/>
        <g id="bow" transform="${bowTf(BOW0)}">${BOW_ART}<g id="bowStar" style="display:none"><path class="twk" d="${star4(9, -10, 5.5)}" fill="#fffbe6"/></g></g></g>`;
    }
    function marblesSvg() {
      const r = G.r, H0 = G.heap, u = `x="${n1(-r)}" y="${n1(-r)}" width="${n1(2 * r)}" height="${n1(2 * r)}"`;
      return G.P.map((p, i) => {
        const c = H0.cols[i], glint = c === 6 ? `<path class="twk" d="${star4(r * .5, -r * .6, r * .45)}" fill="#fffbe6"/>` : '';
        return `<g class="mb${c === 6 ? ' gold' : ''}" data-i="${i}" transform="translate(${n1(p[0])} ${n1(p[1])})" style="display:none"><g class="spin" transform="rotate(${H0.rot[i]})"><use href="#mb${c}" ${u}/></g><use href="#msh" ${u}/>${glint}</g>`;
      }).join('');
    }
    // The marble run: a wooden channel from the top left down to just above the jar's mouth.
    function rampGeom() {
      if (!G.ramp) return null;
      const k = G.k, r = G.r, tt = Math.max(3, r * .45), bw = Math.max(3, r * .4);
      const ex = X(-12), xe = ex + r * .9, xs0 = G.side;
      const ys1 = Y(LIP1) - 3.5 * k - tt;
      const s = clamp((ys1 - 2.2 * r - G.top) / (xe - xs0), .04, .32);
      const ys = x => ys1 - s * (xe - x);
      const nl = Math.hypot(1, s), nx = s / nl, ny = -1 / nl;
      const at = x => [x + nx * r, ys(x) + ny * r];
      const A = at(xs0 + bw + r), Ep = at(ex), len = Math.hypot(Ep[0] - A[0], Ep[1] - A[1]);
      return { tt, bw, xe, xs0, ys, A, E: Ep, dur: Math.round(clamp(Math.sqrt(len) * 26, 320, 780)) };
    }
    function rampBackSvg() {
      const R = G.R; if (!R) return '';
      const r = G.r, x0 = R.xs0, x1 = R.xe, y0 = R.ys(x0), y1 = R.ys(x1), back = r * .55, tt = R.tt, lim = Math.min(x1 - r * 2, X(-JWU / 2));
      // Small shelf brackets hold the run on the wall.
      let br = '';
      const bs = Math.max(6, tt * 1.7), n = Math.max(1, Math.round((lim - x0) / Math.max(160, r * 9)));
      for (let i = 0; i < n; i++) {
        const bx = x0 + R.bw + (lim - x0 - R.bw) * (n === 1 ? .35 : (i + .3) / n), by = R.ys(bx) + tt;
        br += `<path d="M${n1(bx)},${n1(by - 1)} L${n1(bx)},${n1(by + bs)} L${n1(bx + bs * .8)},${n1(R.ys(bx + bs * .8) + tt - 1)}Z" fill="var(--track-back)"/><circle cx="${n1(bx + bs * .2)}" cy="${n1(by + bs * .45)}" r="${n1(Math.max(1, bs * .07))}" fill="var(--screw)"/>`;
      }
      return `<g id="rampB">${br}<path d="M${n1(x0)},${n1(y0 - back)} L${n1(x1)},${n1(y1 - back)} L${n1(x1)},${n1(y1)} L${n1(x0)},${n1(y0)}Z" fill="var(--track-back)"/></g>`;
    }
    function rampFrontSvg() {
      const R = G.R; if (!R) return '';
      const r = G.r, x0 = R.xs0, x1 = R.xe, y0 = R.ys(x0), y1 = R.ys(x1), lip = r * .3, tt = R.tt, step = Math.max(50, r * 5);
      let screws = '';
      for (let x = x0 + step * .6; x < x1 - r; x += step) screws += `<circle cx="${n1(x)}" cy="${n1(R.ys(x) + tt * .45)}" r="${n1(Math.max(1.2, tt * .14))}" fill="var(--screw)"/>`;
      return `<g id="ramp"><path d="M${n1(x0)},${n1(y0 - lip)} L${n1(x1)},${n1(y1 - lip)} L${n1(x1)},${n1(y1 + tt)} L${n1(x0)},${n1(y0 + tt)}Z" fill="var(--track)"/>
        <path d="M${n1(x0)},${n1(y0 - lip)} L${n1(x1)},${n1(y1 - lip)}" stroke="var(--track-hi)" stroke-width="${n1(Math.max(1, tt * .16))}" stroke-linecap="round"/>
        <path d="M${n1(x0)},${n1(y0 + tt * .8)} L${n1(x1)},${n1(y1 + tt * .8)}" stroke="var(--track-2)" stroke-width="${n1(Math.max(1, tt * .12))}"/>${screws}
        <rect x="${n1(x0)}" y="${n1(y0 - r * 1.25)}" width="${n1(R.bw)}" height="${n1(r * 1.25 + tt)}" rx="${n1(R.bw * .3)}" fill="var(--track-2)"/></g>`;
    }
    function build() {
      epoch++;
      const g = G, H0 = g.heap;
      svg.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
      g.P = H0.P.map(p => [X(p.x), Y(p.y)]);
      g.R = rampGeom();
      svg.innerHTML = defs() + shelfSvg() + rampBackSvg() +
        `<g id="jarAll"><g id="glass"><path d="${jarD(0)}Z" fill="var(--glass)"/></g><g id="marbles">${marblesSvg()}</g>${frontSvg()}${ribbonSvg()}</g>` +
        rampFrontSvg() + '<g id="fx"></g>';
      E = {};
      ['jarAll', 'marbles', 'ribbon', 'bow', 'bowStar', 'sweep', 'rampB', 'ramp', 'fx', 'jarShadow'].forEach(id => { E[id] = svg.querySelector('#' + id); });
      mar = [...E.marbles.querySelectorAll('.mb')].map((el, i) => ({ el, spin: el.firstElementChild, rot: H0.rot[i], i }));
      mar.forEach(m => { m.el.style.transformBox = 'view-box'; m.el.style.transformOrigin = '0 0'; m.spin.style.transformBox = 'fill-box'; m.spin.style.transformOrigin = 'center'; });
      E.jarAll.style.transformBox = 'view-box';
      E.jarAll.style.transformOrigin = `${n1(g.cx)}px ${n1(Y(70))}px`;
      E.bow.style.transformBox = 'view-box'; E.bow.style.transformOrigin = '0 0';
      sizeCanvas();
    }

    // ---- The kaleidoscope: the class's own marbles, mirrored twelve ways inside the gold ribbon ----
    const kal = { on: false, raf: 0, src: null, key: '', old: null, t0: 0, ph: 0, ph0: 0, bloom: 0, shrink: 0, shrinkT0: 0, kicks: [] };
    const P2 = { pl: null, pd: null, star: null, bow: null };
    function paths() { if (!P2.pl) { P2.pl = new Path2D(PL); P2.pd = new Path2D(PD); P2.star = new Path2D(STAR5); P2.bow = BOW.map(d => new Path2D(d)); } return P2; }
    function drawMarble(x, cx, cy, r, c, rot) {
      const col = colorOf(c), P = paths();
      x.save(); x.translate(cx, cy);
      x.beginPath(); x.arc(0, 0, r, 0, TAU);
      if (c === 6) { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fff2a8'); g.addColorStop(.55, GOLD); g.addColorStop(1, '#a86f00'); x.fillStyle = g; } else x.fillStyle = col;
      x.fill();
      x.save(); x.rotate(rot); x.scale(r / 50, r / 50);
      if (c === 6) { x.globalAlpha *= .85; x.fillStyle = '#fff6c4'; x.fill(P.star); }
      else {
        const a = x.globalAlpha;
        x.fillStyle = mix(col, '#ffffff', .62); x.globalAlpha = a * .85;
        for (let i = 0; i < 3; i++) { x.fill(P.pl); x.rotate(TAU / 3); }
        x.rotate(TAU / 6); x.fillStyle = mix(col, '#000000', .32); x.globalAlpha = a * .6;
        for (let i = 0; i < 3; i++) { x.fill(P.pd); x.rotate(TAU / 3); }
      }
      x.restore();
      const g = x.createRadialGradient(-r * .3, -r * .34, r * .04, 0, 0, r);
      g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(.32, 'rgba(255,255,255,.08)'); g.addColorStop(.72, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
      x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fillStyle = g; x.fill();
      x.save(); x.translate(-r * .34, -r * .44); x.rotate(-.6); x.scale(1, .56); x.beginPath(); x.arc(0, 0, r * .29, 0, TAU); x.fillStyle = 'rgba(255,255,255,.9)'; x.fill(); x.restore();
      x.restore();
    }
    function sizeCanvas() {
      const d = G.kd, dpr = Math.min(2, C.dpr() || 1);
      Object.assign(cvs.style, { left: d.x0 + 'px', top: d.y0 + 'px', width: d.w + 'px', height: d.h + 'px' });
      cvs.width = Math.round(d.w * dpr); cvs.height = Math.round(d.h * dpr);
      d.dpr = dpr;
    }
    const kalKey = () => [C.seed(), S.goal, G.kd.R, G.kd.dpr, C.dark()].join('|');
    // The disk behind the mirrors, drawn once: the jar's marbles scattered with bits of colored glass.
    function kalSource() {
      const d = G.kd, R = d.R, dpr = d.dpr, n = Math.max(2, Math.ceil(2 * R * dpr));
      const c = document.createElement('canvas'); c.width = c.height = n;
      const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(R, R);
      const cs = getComputedStyle(document.documentElement);
      const bg = x.createRadialGradient(0, 0, 0, 0, 0, R);
      bg.addColorStop(0, cs.getPropertyValue('--kal-1').trim() || '#fffdf6'); bg.addColorStop(1, cs.getPropertyValue('--kal-2').trim() || '#d9ecf2');
      x.fillStyle = bg; x.fillRect(-R, -R, 2 * R, 2 * R);
      // Every mirror shows a twelfth of the disk, so the disk is packed: the class's colors, with a little gold.
      const cols = G.heap.cols.slice(0, -1), N = cols.length, rnd = C.rng((C.seed() ^ 0x9e3779b9) >>> 0);
      const pick = i => i % 14 === 13 ? 6 : cols[i % N];
      for (let i = 0; i < 170; i++) {
        const u = rnd(), th = rnd() * TAU, rho = R * Math.sqrt(u), s = R * (.02 + rnd() * .035) * (.6 + .6 * Math.sqrt(u));
        x.save(); x.translate(Math.cos(th) * rho, Math.sin(th) * rho); x.rotate(rnd() * TAU);
        x.globalAlpha = .5; x.fillStyle = RAINBOW[i % 6];
        x.beginPath(); x.moveTo(0, -s * 1.6); x.lineTo(s * .8, 0); x.lineTo(0, s * 1.6); x.lineTo(-s * .8, 0); x.closePath(); x.fill();
        x.restore();
      }
      for (let i = 0; i < 230; i++) {
        const u = rnd(), th = rnd() * TAU, w = rnd(), rho = R * Math.sqrt(u) * 1.02, rr = R * (.035 + .06 * w) * (.5 + .75 * Math.sqrt(u));
        drawMarble(x, Math.cos(th) * rho, Math.sin(th) * rho, rr, pick(i), rnd() * TAU);
      }
      return c;
    }
    function kalDraw(ph, sc, al, src) {
      const d = G.kd, x = cvs.getContext('2d'), R = d.R, dpr = d.dpr, w = Math.PI / 6;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cvs.width, cvs.height);
      src = src || kal.src;
      if (!src || al <= 0) return;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.translate(d.cx - d.x0, d.cy - d.y0);
      x.globalAlpha = Math.min(1, al); x.scale(sc, sc);
      for (let j = 0; j < 6; j++) for (let mi = 0; mi < 2; mi++) {
        x.save();
        x.rotate(j * 2 * w + (mi ? 2 * w : 0)); if (mi) x.scale(1, -1);
        x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R + 1, -.006, w + .006); x.closePath(); x.clip();
        x.rotate(ph); x.drawImage(src, -R, -R, 2 * R, 2 * R);
        x.restore();
      }
      drawMarble(x, 0, 0, R * .13, 6, -ph * 2);
      // The gold ribbon, now a ring, with its bow on top.
      const rg = x.createLinearGradient(-R, -R, R, R);
      rg.addColorStop(0, '#ffe385'); rg.addColorStop(.5, '#f2b416'); rg.addColorStop(1, '#b07800');
      x.lineWidth = d.ring; x.strokeStyle = rg; x.beginPath(); x.arc(0, 0, R + d.ring / 2, 0, TAU); x.stroke();
      x.lineWidth = Math.max(1, d.ring * .1); x.strokeStyle = '#8a5d00';
      x.beginPath(); x.arc(0, 0, R + .5, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, R + d.ring - .5, 0, TAU); x.stroke();
      x.lineWidth = Math.max(1, d.ring * .22); x.strokeStyle = 'rgba(255,248,214,.7)'; x.lineCap = 'round';
      x.beginPath(); x.arc(0, 0, R + d.ring * .42, Math.PI * 1.08, Math.PI * 1.42); x.stroke();
      x.save(); x.translate(0, -(R + d.ring * .5)); x.scale(d.bowS, d.bowS);
      const bg = x.createLinearGradient(-12, -9, 12, 14); bg.addColorStop(0, '#ffe385'); bg.addColorStop(.5, '#f2b416'); bg.addColorStop(1, '#b87d00');
      x.fillStyle = bg; x.strokeStyle = '#8a5d00'; x.lineWidth = .6; x.lineJoin = 'round';
      paths().bow.forEach(p => { x.fill(p); x.stroke(p); });
      x.beginPath(); x.ellipse(0, 0, 2.6, 3.1, 0, 0, TAU); x.fillStyle = '#f2b416'; x.fill(); x.stroke();
      x.restore();
    }
    function kalShow(bloom) {
      kal.on = true; cvs.style.display = 'block';
      const key = kalKey();
      if (!kal.src || kal.key !== key) { kal.src = kalSource(); kal.key = key; }
      cancelAnimationFrame(kal.raf);
      kal.shrink = 0; kal.old = null; kal.kicks = [];
      if (S.rm) { kalDraw(kal.ph, 1, 1); return; }
      kal.t0 = performance.now(); kal.ph0 = kal.ph - (bloom ? 2.4 : 0); kal.bloom = bloom ? 1200 : 0;
      kalDraw(kal.ph0, bloom ? .12 : 1, bloom ? 0 : 1);
      kal.raf = requestAnimationFrame(kalTick);
    }
    function kalTick(now) {
      if (!kal.on) return;
      const el = now - kal.t0;
      // The slow turn redraws about 30 times a second, which is easy on a board's computer. The bloom runs at full speed.
      if (!kal.shrink && el > kal.bloom && now - (kal.last || 0) < 31) { kal.raf = requestAnimationFrame(kalTick); return; }
      kal.last = now;
      let sc = 1, al = 1, ph = kal.ph0 + el / 1000 * .16;
      if (kal.bloom && el < kal.bloom) { const u = el / kal.bloom; sc = .12 + .88 * C.ease.out(u); al = Math.min(1, u * 2.4); ph += C.ease.inOut(u) * 2.4 - 2.4 * u; }
      kal.kicks.forEach(t0 => { ph += .9 * C.ease.out(Math.min(1, (now - t0) / 800)); });
      if (kal.shrink) {
        const u = Math.min(1, (now - kal.shrinkT0) / kal.shrink);
        sc *= 1 - .9 * u * u; al *= 1 - u; ph += u * 1.6;
        if (u >= 1) { kalHide(); return; }
      } else kal.ph = ph;
      kalDraw(ph, sc, al, kal.shrink ? kal.old : null);
      kal.raf = requestAnimationFrame(kalTick);
    }
    function kalHide() { kal.on = false; kal.old = null; kal.shrink = 0; cancelAnimationFrame(kal.raf); cvs.style.display = 'none'; }

    // ---- The count, or the goal words ----
    function drawCount(pop, during) {
      const atGoal = S.count === S.goal && !during, g = G;
      if (g.wide) {
        countEl.classList.add('side');
        Object.assign(countEl.style, { left: g.cb.l + 'px', width: (g.cb.r - g.cb.l) + 'px', right: '', top: g.cb.t + 'px', height: g.cb.h + 'px' });
      } else {
        countEl.classList.remove('side');
        const right = Math.max(g.btn, atGoal ? C.againWidth() : 0) + g.gap * 2, left = g.btn + g.gap * 2;
        Object.assign(countEl.style, { left: left + 'px', right: right + 'px', width: '', top: g.rowTop + 'px', height: g.fh + 'px' });
      }
      const max = g.wide ? Math.min(g.cb.h * .62, 180) : Math.min(g.fh * .64, 64), least = g.wide ? 16 : Math.max(12, max * .6);
      countEl.classList.toggle('words', atGoal);
      countEl.textContent = atGoal ? C.reward() : t('of', { n: S.count, goal: S.goal });
      const small = C.fit(countEl, max, 9) < least && atGoal;
      // A reward that would come out much smaller than the count goes in the shell's banner, so it reads from the back.
      C.banner(small);
      if (small) { countEl.textContent = t('marbleJar.done'); C.fit(countEl, max, 9); }
      countEl.classList.remove('pop');
      if (pop && !S.rm) { void countEl.offsetWidth; countEl.classList.add('pop'); }
    }

    // ---- Showing a count without motion ----
    function place(m, p) { m.el.setAttribute('transform', `translate(${n1(p[0])} ${n1(p[1])})`); }
    function stop(m) { m.el.getAnimations().forEach(a => a.cancel()); m.spin.getAnimations().forEach(a => a.cancel()); m.el.style.opacity = ''; }
    function cancelAll() {
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      if (E.fx) E.fx.innerHTML = '';
    }
    function setJarHidden(on) {
      [E.jarAll, E.ramp, E.rampB, E.jarShadow].forEach(el => { if (!el) return; el.getAnimations().forEach(a => a.cancel()); el.style.display = on ? 'none' : ''; el.style.opacity = ''; });
    }
    // One step before the goal, the gold marble waits at the top of the run, and the bow twinkles.
    function setWaiting(on, delay = 0) {
      const m = mar[S.goal - 1]; if (!m) return;
      const show = !!on && !!G.R;
      waiting = show;
      E.bowStar.style.display = on ? '' : 'none';
      if (!show) {
        if (m.el.classList.contains('waiting')) { stop(m); m.el.classList.remove('waiting'); if (S.count < S.goal) m.el.style.display = 'none'; }
        return;
      }
      stop(m);
      m.el.classList.add('waiting');
      m.el.style.display = '';
      const A = G.R.A, r = G.r, tr = (x, y) => `translate(${n1(x)}px, ${n1(y)}px)`;
      place(m, A);
      if (delay && !S.rm) m.el.animate([{ transform: tr(A[0], A[1] - r * 3), opacity: 0 }, { transform: tr(A[0], A[1]), opacity: 1, offset: .65 }, { transform: tr(A[0], A[1] - r * .25), offset: .82 }, { transform: tr(A[0], A[1]) }],
        { duration: 520, delay, easing: 'ease-in', fill: 'backwards' });
    }
    function drawStatic() {
      epoch++;
      cancelAll();
      const atGoal = S.count === S.goal;
      mar.forEach((m, i) => { m.el.classList.remove('waiting'); m.el.style.display = i < S.count ? '' : 'none'; m.el.style.opacity = ''; place(m, G.P[i]); m.spin.setAttribute('transform', `rotate(${n1(m.rot)})`); });
      E.bow.setAttribute('transform', bowTf(BOW0));
      E.sweep.style.opacity = '0';
      setJarHidden(atGoal);
      setWaiting(!atGoal && S.count === S.goal - 1);
      if (atGoal) kalShow(false); else kalHide();
      drawCount(false);
      if (atGoal) C.showAgain(0);   // (a resize or Reduce motion can cut the ending short)
    }

    // ---- Sounds: a roll, a glass clink that climbs as the jar fills, a shimmer for the kaleidoscope ----
    const clink = (at = 0, k = 1, v = 1) => {
      C.snd.tone({ f: 2093 * k, dur: .24, vol: .055 * v, at, attack: .002 });
      C.snd.tone({ f: 3349 * k, dur: .14, vol: .028 * v, at: at + .003, attack: .002 });
      C.snd.tone({ f: 5440 * k, dur: .05, vol: .014 * v, at, attack: .001 });
    };
    const rollSnd = (dur, at = 0) => C.snd.noise({ type: 'bandpass', freq: 380, freq2: 900, q: 1.1, dur, vol: .028, at, attack: .08 });
    const sndBack = () => C.snd.tone({ f: 1500, f2: 950, dur: .12, vol: .035 });
    const zip = (at = 0) => C.snd.tone({ f: 520, f2: 1560, type: 'triangle', dur: .24, vol: .04, at });
    const whoosh = () => C.snd.noise({ type: 'bandpass', freq: 300, freq2: 2400, q: .7, dur: .7, vol: .05, attack: .25 });
    const shimmer = (at = 0) => [0, 4, 7, 11, 14, 16, 19, 23, 26].forEach((n, i) => C.snd.bell(1046.5 * Math.pow(2, n / 12), { at: at + i * .07, vol: .022, dur: 1.2 }));
    const fanfare = (at = 0) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: at + i * .11, vol: .045, dur: 1.5 }));
    const sndAgain = () => { for (let i = 0; i < 8; i++) clink(i * .055, .8 + (i % 4) * .12, .5); };

    // ---- Moving ----
    const lerp = (a, b) => u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const quad = (a, c, b) => u => { const v = 1 - u; return [v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], v * v * a[1] + 2 * u * v * c[1] + u * u * b[1]]; };
    // Play a path made of segments. The swirl inside the marble turns as far as it rolls.
    function play(m, segs) {
      const total = segs.reduce((a, s) => a + s.dur, 0), kf = [], sk = [];
      let T = 0, ang = m.rot, last = null;
      segs.forEach((sg, si) => {
        const n = Math.max(2, Math.ceil(sg.dur / 34));
        for (let j = si ? 1 : 0; j <= n; j++) {
          const u = j / n, p = sg.f(sg.ease ? sg.ease(u) : u), off = Math.min(1, (T + sg.dur * u) / total);
          if (last) { const dx = p[0] - last[0], dy = p[1] - last[1]; ang += (dx >= 0 ? 1 : -1) * Math.hypot(dx, dy) / G.r * 57.2958 * (sg.spin ?? 1); }
          last = p;
          kf.push({ transform: `translate(${n1(p[0])}px, ${n1(p[1])}px)`, offset: off });
          sk.push({ transform: `rotate(${n1(ang)}deg)`, offset: off });
        }
        T += sg.dur;
      });
      m.el.animate(kf, { duration: total, easing: 'linear' });
      m.spin.animate(sk, { duration: total, easing: 'linear' });
      m.rot = ((ang % 360) + 360) % 360;
      m.spin.setAttribute('transform', `rotate(${n1(m.rot)})`);
      return total;
    }
    function dropIn(i) {
      const m = mar[i]; if (!m) return 0;
      stop(m);
      m.el.classList.remove('waiting');
      m.el.style.display = '';
      const T = G.P[i], r = G.r, R = G.R;
      place(m, T);
      const pitch = Math.pow(2, (i / Math.max(1, S.goal - 1)) * .75);
      if (S.rm) { clink(0, pitch); return 0; }
      const segs = [], xn = clamp(T[0], X(-NECK + G.rU + 1), X(NECK - G.rU - 1));
      let from;
      if (R) { segs.push({ f: lerp(R.A, R.E), dur: R.dur, ease: u => Math.pow(u, 1.7) }); from = R.E; rollSnd(R.dur / 1000); }
      else from = [xn, -r * 1.4];
      const fall = Math.round(170 + Math.sqrt(Math.max(1, T[1] - from[1])) * 15);
      segs.push({ f: quad(from, R ? [Math.max(xn, from[0] + r * .8), from[1]] : [xn, Y(SH)], T), dur: fall, ease: R ? u => u * (.45 + .55 * u) : u => u * u, spin: .5 });
      const up = [T[0], T[1] - r * .32];
      segs.push({ f: lerp(T, up), dur: 95, ease: C.ease.out, spin: .3 }, { f: lerp(up, T), dur: 95, ease: u => u * u, spin: .3 });
      const land = (R ? R.dur : 0) + fall;
      play(m, segs);
      clink(land / 1000, pitch); clink((land + 190) / 1000, pitch * 1.06, .3);
      return land + 190;
    }
    function liftOut(i) {
      const m = mar[i]; if (!m) return;
      stop(m); sndBack();
      if (S.rm) { m.el.style.display = 'none'; return; }
      const p = G.P[i], q = [X(0), Y(LIP1 + 6)];
      const a = m.el.animate([{ transform: `translate(${n1(p[0])}px, ${n1(p[1])}px) scale(1)`, opacity: 1 }, { transform: `translate(${n1(q[0])}px, ${n1(q[1])}px) scale(.55)`, opacity: 0 }],
        { duration: 380, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      a.onfinish = () => { if (S.count <= i) m.el.style.display = 'none'; a.cancel(); };
    }
    function burst(p) {
      if (S.rm) return;
      const r = G.r;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU, el = C.s('path', { d: star4(0, 0, Math.max(3, r * .4)), fill: '#fff3b0' });
        el.style.transformBox = 'view-box'; el.style.transformOrigin = '0 0';
        E.fx.appendChild(el);
        el.animate([{ transform: `translate(${n1(p[0])}px, ${n1(p[1])}px) scale(.3)`, opacity: 1 }, { transform: `translate(${n1(p[0] + Math.cos(a) * r * 2.6)}px, ${n1(p[1] + Math.sin(a) * r * 2.6)}px) scale(1)`, opacity: 0 }],
          { duration: 600, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => el.remove();
      }
    }
    function flash(c) {
      const el = C.s('circle', { cx: 0, cy: 0, r: n1(Math.max(G.W, G.H) * .7), fill: 'url(#flashG)' });
      el.style.transformBox = 'view-box'; el.style.transformOrigin = '0 0';
      E.fx.appendChild(el);
      el.animate([{ transform: `translate(${n1(c[0])}px, ${n1(c[1])}px) scale(.05)`, opacity: .95 }, { transform: `translate(${n1(c[0])}px, ${n1(c[1])}px) scale(1)`, opacity: 0 }],
        { duration: 800, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.remove();
    }
    async function finale() {
      const g = C.gen(), ep = ++epoch, alive = () => g === C.gen() && ep === epoch;
      if (S.rm) { drawStatic(); fanfare(0); C.busy(100); return; }
      C.busy(3800);
      E.bowStar.style.display = 'none';
      waiting = false;
      const land = dropIn(S.goal - 1);
      drawCount(false, true);
      await sleep(Math.max(0, land - 150)); if (!alive()) return;
      // The gold marble lands: the ribbon shines and its bow pops.
      E.sweep.style.opacity = '1';
      E.sweep.animate([{ strokeDashoffset: 14 }, { strokeDashoffset: -100 }], { duration: 650, easing: 'ease-in-out' }).onfinish = () => { E.sweep.style.opacity = '0'; };
      E.bow.animate([{ transform: bowCss(BOW0) }, { transform: bowCss(BOW1 * 1.15), offset: .55 }, { transform: bowCss(BOW1) }], { duration: 480, easing: 'ease-out', fill: 'forwards' });
      burst(G.P[S.goal - 1]);
      zip(.1);
      await sleep(720); if (!alive()) return;
      // Look inside: the jar comes up close, and the marbles turn into a kaleidoscope.
      E.jarAll.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
      [E.ramp, E.rampB, E.jarShadow].forEach(el => el && el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
      whoosh();
      flash([G.cx, Y(70)]);
      await sleep(330); if (!alive()) return;
      kalShow(true);
      shimmer();
      await sleep(900); if (!alive()) return;
      setJarHidden(true);
      fanfare();
      drawCount(true);
      C.showAgain(350);
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') {
          // The kaleidoscope shrinks away, and a new, empty jar comes back.
          const old = kal.on && !S.rm ? kal.src : null;
          layout(G.W, G.H);
          if (S.rm) return;
          C.busy(1000);
          sndAgain();
          if (old) { kal.on = true; kal.old = old; cvs.style.display = 'block'; kal.shrink = 480; kal.shrinkT0 = performance.now(); cancelAnimationFrame(kal.raf); kal.raf = requestAnimationFrame(kalTick); }
          E.jarAll.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 650, delay: old ? 220 : 0, easing: 'ease-out', fill: 'backwards' });
          [E.ramp, E.rampB].forEach(el => el && el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 300, fill: 'backwards' }));
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); sndBack(); C.busy(150); return; }
        let busy = 80;
        if (o.dir > 0) busy = dropIn(o.to - 1);
        else { liftOut(o.from - 1); busy = 420; }
        if (S.count === S.goal - 1) setWaiting(true, o.dir > 0 && G.R ? Math.round(G.R.dur * .85) : 0);
        else if (waiting || E.bowStar.style.display !== 'none') setWaiting(false);
        drawCount(false);
        C.busy(Math.max(busy, 80));
      },
      bump(dir) {
        if (dir <= 0 || !kal.on) return;
        shimmer();
        if (!S.rm) kal.kicks.push(performance.now());
      },
      theme() { if (kal.on && !kal.shrink) kalShow(false); },
      motion() { drawStatic(); },
      state() {
        const H0 = G.heap, d = G.kd;
        return {
          seed: C.seed(), r: +H0.r.toFixed(4), ribbon: +H0.ribbon.toFixed(3), top: +H0.top.toFixed(3),
          heap: H0.P.map(p => [+p.x.toFixed(4), +p.y.toFixed(4)]), cols: H0.cols.slice(),
          inJar: mar.filter(m => m.el.style.display !== 'none' && !m.el.classList.contains('waiting')).length,
          waiting, ramp: !!G.R, wide: !!G.wide, kal: kal.on, k: +G.k.toFixed(3), text: countEl.textContent,
          kalCenter: [Math.round((d.cx - d.x0) * d.dpr), Math.round((d.cy - d.y0) * d.dpr), Math.round(d.R * d.dpr)]
        };
      }
    };
  }
});
