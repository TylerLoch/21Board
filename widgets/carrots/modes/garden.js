/*
 * Garden.
 * A clay pot with a face sits on a windowsill. A seed sleeps in the soil. Each tap, a watering can tips in,
 * and the plant grows one big notch with one new leaf, so the stem climbs the whole window.
 * The first sprout wears its seed as a hat. Past halfway a bud forms and swells. One step before the goal,
 * its petals peek out and it wiggles.
 * At the goal the stem shoots up and the bud bursts into a giant flower. It faces the window first,
 * the way plants face the sun, then turns around to grin at the class. Every leaf pops a little flower,
 * bottom to top, each one a note higher, so every step the class took becomes a flower. Petals drift down,
 * and a bee buzzes in and lands on it. It never wilts. Back folds the last leaf away.
 * New seed sets the grown plant on the sill, where it stays in bloom, so the class keeps a garden all year.
 */
Carrots.mode({
  key: 'garden',
  again: 'garden.newSeed',
  css: `
    /* ---- Garden ---- */
    :root {
      --wall: #f4ecdd; --wall-2: #e9dcc6; --frame: #fffaf1; --frame-edge: #d8c9ae; --sky-1: #8fd0ff; --sky-2: #dff3ff;
      --sun: #ffd23f; --sun-halo: rgba(255, 255, 255, .55); --cloud: #ffffff;
      --sill-top: #e6b37a; --sill-front: #a46d3a; --sill-front-2: #8e5c2e; --sill-edge: #7a4d24; --grain: rgba(80, 45, 15, .2);
      --pot: #e07b4d; --pot-2: #c4603a; --rim: #ec8d5e; --pot-face: #5b2a16; --soil: #5a3a22; --soil-2: #74502f; --seed: #8a5a33; --seed-2: #c49a6c;
      --stem: #4f9f3a; --stem-edge: #2d6b21; --leaf: #5cba46; --leaf-2: #4aa337; --vein: #a8e07f; --cot: #92d36b; --bud: #6cc04f; --calyx: #4c9a39;
      --count-fg: #fff8ea; --zz: #7a4f2c; --ray: rgba(255, 253, 235, .55); --glow: #ffe15c; --shadow: rgba(60, 35, 10, .16);
    }
    :root[data-dark="1"] {
      --wall: #23262e; --wall-2: #1b1d24; --frame: #3c414d; --frame-edge: #2a2e37; --sky-1: #0e1830; --sky-2: #22365f;
      --sun: #f4edd0; --sun-halo: rgba(230, 230, 200, .14); --cloud: rgba(200, 212, 245, .14);
      --sill-top: #8e6643; --sill-front: #6b4627; --sill-front-2: #573719; --sill-edge: #43290f; --grain: rgba(0, 0, 0, .25);
      --pot: #b9603b; --pot-2: #964a2b; --rim: #c76c45; --pot-face: #2a1006; --soil: #3b2414; --soil-2: #50331d; --seed: #8a5a33; --seed-2: #c49a6c;
      --stem: #46963a; --stem-edge: #1d4c15; --leaf: #52ad3e; --leaf-2: #3f9230; --vein: #93d36c; --cot: #82c45d; --bud: #5cb046; --calyx: #458f33;
      --count-fg: #fdebd0; --zz: #efe2c4; --ray: rgba(255, 190, 60, .26); --glow: #ffcf6e; --shadow: rgba(0, 0, 0, .35);
    }
    #win { background: var(--wall); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      pointer-events: none; color: var(--count-fg); font-weight: 850; font-variant-numeric: tabular-nums; letter-spacing: -.01em;
      text-shadow: 0 .06em 0 rgba(0, 0, 0, .22); line-height: 1;
    }
    #count[hidden] { display: none; }
    #count.two { white-space: normal; text-align: center; line-height: 1.02; }
    #count.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    :root[data-dark="1"] .day, :root:not([data-dark="1"]) .night { display: none; }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    .blink.b2 { animation-duration: 6.4s; animation-delay: 1.7s; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .zz { transform-box: fill-box; transform-origin: center; animation: zz 2.8s ease-in-out infinite; }
    .zz.z2 { animation-delay: 1.4s; }
    @keyframes zz { 0% { transform: translate(0, 0) scale(.5); opacity: 0; } 30% { opacity: 1; } 100% { transform: translate(40%, -120%) scale(1); opacity: 0; } }
    .wing { transform-box: fill-box; transform-origin: 50% 100%; animation: flap .11s linear infinite alternate; }
    @keyframes flap { from { transform: scaleY(1); } to { transform: scaleY(.4); } }
    .spin { transform-box: fill-box; transform-origin: center; animation: spin 48s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .glow { transform-box: fill-box; transform-origin: center; animation: glow 1.8s ease-in-out infinite alternate; }
    @keyframes glow { from { transform: scale(.82); opacity: .6; } to { transform: scale(1.05); opacity: 1; } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 3s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
    body.rm .blink, body.rm .zz, body.rm .wing, body.rm .spin, body.rm .twinkle, body.rm .glow, body.rm #count.pop { animation: none; }
    body.rm .zz { opacity: .85; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: el, clamp, sleep, ease } = C;
    // Each flower: petal count, shape, colors, and the disk's size, as a share of the flower's radius.
    const KINDS = {
      sunflower: { n: 18, shape: 'point', petal: '#ffc21f', back: '#e8930b', under: '#f6dc8a', disk: '#6a3b18', disk2: '#4a2810', dr: .4, wid: .15, lip: '#ffd9b0', ink: '#fff0d6', dots: 1 },
      daisy: { n: 22, shape: 'round', petal: '#ffffff', back: '#b9c0ce', under: '#eef1ea', disk: '#ffc83a', disk2: '#e39a12', dr: .3, wid: .1 },
      cosmos: { n: 8, shape: 'notch', petal: '#ff7cb4', back: '#d9468a', under: '#fbbcd6', disk: '#ffd23f', disk2: '#e5a316', dr: .28, wid: .3 },
      cornflower: { n: 11, shape: 'frill', petal: '#5b84ff', back: '#3255d4', under: '#b3c4f6', disk: '#4a2a78', disk2: '#2f1752', dr: .3, wid: .23, lip: '#e6d6ff', ink: '#f1e8ff' },
      marigold: { n: 14, shape: 'ruffle', petal: '#ffa21f', back: '#f07000', under: '#ffd08f', disk: '#c95c00', disk2: '#9a4400', dr: .3, wid: .24, lip: '#ffe0b8', layers: 1 },
      poppy: { n: 5, shape: 'round', petal: '#ff4a3c', back: '#c4281b', under: '#ffa49a', disk: '#2b1919', disk2: '#100808', dr: .28, wid: .55, lip: '#ffcfc8', ink: '#ffe6e0' }
    };
    const ORDER = Object.keys(KINDS);
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32, 2637.02];
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;
    const RAD = Math.PI / 180;
    const SILL = 12;   // the most flowers kept
    let G = null, kind = 'sunflower', sill = [], naming = false;
    let live = [], bloomed = false, done = false, beeOn = false, wiggleT = 0, squintT = 0, canTw = null, E = {}, runN = 0;

    // ---- Where everything goes ----
    function stemPts(cx, y0, Hs, A, n, N = 120) {
      const pts = [], cum = [0];
      for (let i = 0; i <= N; i++) {
        const tt = i / N;
        // It rises straight out of the soil, then sways.
        const ramp = tt >= .24 ? 1 : (k => k * k * (3 - 2 * k))(tt / .24);
        pts.push([cx + A * Math.sin(Math.PI * n * tt) * ramp, y0 - Hs * tt]);
        if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      }
      return { pts, cum, L: cum[N] };
    }
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const front = Math.round(Math.max(btn + 6, hh * .105)), top = Math.round(clamp(hh * .025, 4, 22));
      const sillY = hh - front - top;
      const potW = Math.round(clamp(Math.min(w * .2, hh * .23), 30, 230)), potH = Math.round(potW * .8), rimH = potH * .24;
      const potY = sillY + top * .55, potTop = potY - potH, soilY = potTop + rimH * .2;
      const cx = Math.round(w / 2);
      const R = clamp(Math.min(w * .26, hh * .21), 24, 210);
      const fy = Math.max(4, R * .1) + R;
      const Hs = Math.max(20, soilY - fy);
      const goal = S.goal;
      const leafT = R * .72, neck = R * .62;
      let minLen = clamp(potH * .5, 9, R * .7);
      const minStep = Math.max(5, leafT * .34), need = minLen + (goal - 1) * minStep + neck;
      const halfAvail = w / 2 - leafT * .9 - 4;
      const Amax = Math.max(0, Math.min(halfAvail * .6, R * 1.6)), A0 = Math.min(R * .2, Amax);
      // The stem sways in an S. When the window is short, it sways wider, so each step still gets its own room.
      let best = null;
      for (const n of [2, 3]) {
        let A = A0, sp = stemPts(cx, soilY, Hs, A, n, 60);
        while (sp.L < need && A < Amax) { A = Math.min(Amax, A + Math.max(1, R * .03)); sp = stemPts(cx, soilY, Hs, A, n, 60); }
        if (!best || sp.L > best.L) best = { A, n, L: sp.L };
        if (sp.L >= need) break;
      }
      const st = stemPts(cx, soilY, Hs, best.A, best.n);
      const L = st.L, Ltop = L - neck;
      if (Ltop - minLen < (goal - 1) * 2) minLen = Math.max(4, Ltop * .25);
      const stepLen = Math.max(1, (Ltop - minLen) / (goal - 1));
      const leafL = Math.max(8, clamp(stepLen * 3.4, Math.min(leafT, R * .42), leafT));
      const budStart = goal <= 4 ? 2 : Math.max(2, Math.round(goal * .45));
      // The window behind the plant.
      const side = Math.round(clamp(w * .04, 5, 60)), wy0 = Math.round(clamp(hh * .04, 4, 34));
      const winH = sillY - wy0, winW = Math.round(Math.min(w - side * 2, Math.max(winH * 1.8, w * .62)));
      return {
        w, h: hh, btn, gap, front, top, sillY, potW, potH, rimH, potY, potTop, soilY, cx, R, fy, Hs, A: best.A, n: best.n,
        pts: st.pts, cum: st.cum, L, neck, minLen, Ltop, stepLen, leafL, ext: Math.min(stepLen * .55, R * .25), budStart, budMax: R * .52,
        sw: clamp(R * .085, 2.5, 16), cotL: clamp(R * .3, 6, leafL * .8), seedS: clamp(potW * .19, 6, 40),
        rb: clamp(leafL * .26, 4, R * .22), bee: clamp(R * .22, 7, 46),
        wx0: Math.round((w - winW) / 2), wy0, winW, winH, ft: clamp(Math.min(w, hh) * .022, 3, 16)
      };
    }
    // A point on the stem, a given length up from the soil, with the way it grows there (degrees; -90 is straight up).
    function pointAt(sl) {
      const { pts, cum, L } = G;
      sl = clamp(sl, 0, L);
      let lo = 0, hi = cum.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < sl) lo = m; else hi = m; }
      const seg = cum[hi] - cum[lo] || 1, k = (sl - cum[lo]) / seg;
      const a = pts[lo], b = pts[hi];
      return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD };
    }
    const node = j => G.minLen + G.stepLen * Math.max(0, j);
    function tipLen(k) {
      if (k <= 0) return 0;
      if (k === 1) return G.minLen;
      if (k >= S.goal) return G.L;
      return node(k - 1) + G.ext;
    }
    function budSize(k) {
      if (k < G.budStart || k >= S.goal) return 0;
      // One step before the goal, the bud swells a little more, so the class sees it coming.
      if (k === S.goal - 1) return G.budMax * 1.15;
      const span = S.goal - 1 - G.budStart;
      return G.budMax * (span <= 0 ? 1 : lerp(.45, .9, (k - G.budStart) / span));
    }

    // ---- Drawing ----
    function petalD(sh, r0, Rt, wd) {
      const L = Rt - r0, b = -r0 + 1;
      const f = v => n1(v);
      switch (sh) {
        case 'point': return `M0,${f(b)} C${f(wd)},${f(-r0 - L * .25)} ${f(wd * .7)},${f(-Rt + L * .22)} 0,${f(-Rt)} C${f(-wd * .7)},${f(-Rt + L * .22)} ${f(-wd)},${f(-r0 - L * .25)} 0,${f(b)}Z`;
        case 'notch': return `M0,${f(b)} C${f(wd * 1.2)},${f(-r0 - L * .15)} ${f(wd * 1.15)},${f(-Rt + L * .06)} ${f(wd * .55)},${f(-Rt)} L0,${f(-Rt + L * .14)} L${f(-wd * .55)},${f(-Rt)} C${f(-wd * 1.15)},${f(-Rt + L * .06)} ${f(-wd * 1.2)},${f(-r0 - L * .15)} 0,${f(b)}Z`;
        case 'frill': return `M0,${f(b)} C${f(wd * .5)},${f(-r0 - L * .3)} ${f(wd)},${f(-Rt + L * .32)} ${f(wd)},${f(-Rt + L * .1)} L${f(wd * .62)},${f(-Rt)} L${f(wd * .3)},${f(-Rt + L * .1)} L0,${f(-Rt - L * .03)} L${f(-wd * .3)},${f(-Rt + L * .1)} L${f(-wd * .62)},${f(-Rt)} L${f(-wd)},${f(-Rt + L * .1)} C${f(-wd)},${f(-Rt + L * .32)} ${f(-wd * .5)},${f(-r0 - L * .3)} 0,${f(b)}Z`;
        case 'ruffle': return `M0,${f(b)} C${f(wd * 1.25)},${f(-r0 - L * .1)} ${f(wd * 1.25)},${f(-Rt + L * .22)} ${f(wd * .72)},${f(-Rt + L * .06)} Q${f(wd * .36)},${f(-Rt - L * .07)} 0,${f(-Rt + L * .05)} Q${f(-wd * .36)},${f(-Rt - L * .07)} ${f(-wd * .72)},${f(-Rt + L * .06)} C${f(-wd * 1.25)},${f(-Rt + L * .22)} ${f(-wd * 1.25)},${f(-r0 - L * .1)} 0,${f(b)}Z`;
        default: return `M0,${f(b)} C${f(wd * 1.1)},${f(-r0 - L * .1)} ${f(wd * 1.15)},${f(-Rt)} 0,${f(-Rt)} C${f(-wd * 1.15)},${f(-Rt)} ${f(-wd * 1.1)},${f(-r0 - L * .1)} 0,${f(b)}Z`;
      }
    }
    function ring(kd, R, n, off, len, fill, stroke) {
      const d = petalD(kd.shape, R * kd.dr, R * len, R * kd.wid * (len < 1 ? .92 : 1));
      let o = '';
      for (let i = 0; i < n; i++) o += `<path d="${d}" transform="rotate(${n1(off + i * 360 / n)})" fill="${fill}" stroke="${stroke}" stroke-width="${n1(Math.max(.6, R * .014))}" stroke-linejoin="round"/>`;
      return o;
    }
    function faceSvg(r, mode, lip, light) {
      // Shut and happy eyes are lines, so they turn light on a dark disk.
      const ex = r * .36, ey = -r * .1, erx = r * .2, ery = r * .25, ink = '#1e1410', line = light || ink, sw = n1(Math.max(.8, r * .07));
      const open = (x, c) => `<g class="blink${c}"><ellipse cx="${n1(x)}" cy="${n1(ey)}" rx="${n1(erx)}" ry="${n1(ery)}" fill="#fff" stroke="${ink}" stroke-width="${n1(Math.max(.6, r * .04))}"/><circle cx="${n1(x)}" cy="${n1(ey + ery * .2)}" r="${n1(r * .12)}" fill="${ink}"/><circle cx="${n1(x + r * .045)}" cy="${n1(ey - ery * .05)}" r="${n1(r * .045)}" fill="#fff"/></g>`;
      const shut = x => `<path d="M${n1(x - erx)},${n1(ey)} Q${n1(x)},${n1(ey + ery * .9)} ${n1(x + erx)},${n1(ey)}" stroke="${line}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      const happy = x => `<path d="M${n1(x - erx)},${n1(ey + ery * .35)} Q${n1(x)},${n1(ey - ery)} ${n1(x + erx)},${n1(ey + ery * .35)}" stroke="${line}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      const cheeks = `<ellipse cx="${n1(-r * .6)}" cy="${n1(r * .22)}" rx="${n1(r * .14)}" ry="${n1(r * .09)}" fill="#ff6f8e" opacity=".55"/><ellipse cx="${n1(r * .6)}" cy="${n1(r * .22)}" rx="${n1(r * .14)}" ry="${n1(r * .09)}" fill="#ff6f8e" opacity=".55"/>`;
      const grin = `<path d="M${n1(-r * .34)},${n1(r * .2)} Q0,${n1(r * .8)} ${n1(r * .34)},${n1(r * .2)} Q0,${n1(r * .33)} ${n1(-r * .34)},${n1(r * .2)}Z" fill="#8a1c2b" stroke="${lip || '#5a1018'}" stroke-width="${n1(Math.max(.6, r * .035))}" stroke-linejoin="round"/><ellipse cx="0" cy="${n1(r * .46)}" rx="${n1(r * .13)}" ry="${n1(r * .07)}" fill="#ff8a98"/>`;
      const smile = `<path d="M${n1(-r * .2)},${n1(r * .3)} Q0,${n1(r * .46)} ${n1(r * .2)},${n1(r * .3)}" stroke="${lip || line}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      if (mode === 'happy') return cheeks + happy(-ex) + happy(ex) + grin;
      return cheeks + `<g id="fOpen">${open(-ex, '')}${open(ex, ' b2')}${grin}</g><g id="fSleep" style="display:none">${shut(-ex)}${shut(ex)}${smile}</g>`;
    }
    function diskSvg(kd, R) {
      const r0 = R * kd.dr;
      let o = `<circle r="${n1(r0)}" fill="${kd.disk}" stroke="${kd.disk2}" stroke-width="${n1(Math.max(1, r0 * .12))}"/>`;
      if (kd.dots) {
        let d = '';
        for (let i = 8; i < 90; i++) { const a = i * 137.5 * RAD, rr = r0 * .94 * Math.sqrt(i / 90); if (rr > r0 * .7) d += `<circle cx="${n1(Math.cos(a) * rr)}" cy="${n1(Math.sin(a) * rr)}" r="${n1(Math.max(.5, r0 * .045))}"/>`; }
        o += `<g fill="${kd.disk2}" opacity=".8">${d}</g>`;
      }
      return o;
    }
    // The flower, front and back. The front has the face.
    function flowerFront(kd, R, face) {
      let o = '';
      if (kd.shape === 'ruffle') o += ring(kd, R, kd.n, 0, 1, kd.back, kd.back) + ring(kd, R, kd.n, 180 / kd.n, .84, kd.petal, kd.back) + ring(kd, R, kd.n, 0, .66, '#ffc04d', kd.petal);
      else o += ring(kd, R, kd.n, 180 / kd.n, .9, kd.back, kd.back) + ring(kd, R, kd.n, 0, 1, kd.petal, kd.back);
      return o + diskSvg(kd, R) + faceSvg(R * kd.dr, face, kd.lip, kd.ink);
    }
    function flowerBack(kd, R) {
      const r0 = R * kd.dr;
      let sep = '';
      for (let i = 0; i < 10; i++) sep += `<path d="M${n1(-r0 * .28)},${n1(-r0 * .7)} L0,${n1(-r0 * 1.6)} L${n1(r0 * .28)},${n1(-r0 * .7)}Z" transform="rotate(${i * 36 + 18})" fill="var(--calyx)" stroke="var(--stem-edge)" stroke-width="${n1(Math.max(.6, R * .012))}" stroke-linejoin="round"/>`;
      return ring(kd, R, kd.n, 0, 1, kd.under, kd.back) + sep +
        `<circle r="${n1(r0 * 1.05)}" fill="var(--calyx)" stroke="var(--stem-edge)" stroke-width="${n1(Math.max(.8, R * .016))}"/><circle r="${n1(r0 * .32)}" fill="var(--stem)" stroke="var(--stem-edge)" stroke-width="${n1(Math.max(.6, R * .012))}"/>`;
    }
    function blossomSvg(kd, r) {
      let o = '';
      for (let i = 0; i < 5; i++) { const a = (i * 72 - 90) * RAD; o += `<circle cx="${n1(Math.cos(a) * r * .55)}" cy="${n1(Math.sin(a) * r * .55)}" r="${n1(r * .48)}" fill="${kd.petal}" stroke="${kd.back}" stroke-width="${n1(Math.max(.5, r * .07))}"/>`; }
      return o + `<circle r="${n1(r * .36)}" fill="${kd.disk}" stroke="${kd.disk2}" stroke-width="${n1(Math.max(.5, r * .06))}"/>`;
    }
    function leafD(L, round) {
      const W = L * (round ? .42 : .3), p = round ? 0 : L * .12;
      return `M0,0 L${n1(p)},0 C${n1(p + L * .18)},${n1(-W * 1.05)} ${n1(L * .72)},${n1(-W * .95)} ${n1(L)},0 C${n1(L * .72)},${n1(W * .95)} ${n1(p + L * .18)},${n1(W * 1.05)} ${n1(p)},0Z`;
    }
    function leafSvg(L, fill, round) {
      const ew = n1(Math.max(.6, L * .03));
      return `<path d="${leafD(L, round)}" fill="${fill}" stroke="var(--stem-edge)" stroke-width="${ew}" stroke-linejoin="round"/>` +
        `<path d="M${n1(round ? L * .08 : L * .12)},0 Q${n1(L * .55)},${n1(-L * .03)} ${n1(L * .9)},0" stroke="var(--vein)" stroke-width="${n1(Math.max(.6, L * .035))}" fill="none" stroke-linecap="round"/>`;
    }
    function seedShape(sz) { return `M${n1(-sz)},0 C${n1(-sz)},${n1(-sz * .75)} ${n1(-sz * .2)},${n1(-sz * .8)} ${n1(sz * .2)},${n1(-sz * .62)} C${n1(sz * .9)},${n1(-sz * .35)} ${n1(sz * 1.15)},${n1(sz * .1)} ${n1(sz * .8)},${n1(sz * .45)} C${n1(sz * .3)},${n1(sz * .75)} ${n1(-sz)},${n1(sz * .7)} ${n1(-sz)},0Z`; }
    function hatSvg(sz) {
      return `<path d="M${n1(-sz)},0 Q${n1(-sz * .95)},${n1(-sz * 1.25)} 0,${n1(-sz * 1.3)} Q${n1(sz * .95)},${n1(-sz * 1.25)} ${n1(sz)},0 Q0,${n1(sz * .25)} ${n1(-sz)},0Z" fill="var(--seed)" stroke="#5a3519" stroke-width="${n1(Math.max(.6, sz * .08))}"/>` +
        `<path d="M0,${n1(-sz * 1.2)} Q${n1(sz * .12)},${n1(-sz * .6)} 0,${n1(-sz * .05)}" stroke="var(--seed-2)" stroke-width="${n1(Math.max(.6, sz * .14))}" fill="none" stroke-linecap="round"/>`;
    }
    function potSvg() {
      const g = G, x = g.cx, w2 = g.potW / 2, bw = w2 * .76, y0 = g.potTop, y1 = g.potY, rh = g.rimH;
      const ey = y0 + rh + (y1 - y0 - rh) * .36, er = Math.max(1.6, g.potW * .052), ex = w2 * .32, sw = n1(Math.max(1, g.potW * .03));
      const happy = xx => `<path d="M${n1(xx - er * 1.1)},${n1(ey + er * .4)} Q${n1(xx)},${n1(ey - er * 1.2)} ${n1(xx + er * 1.1)},${n1(ey + er * .4)}" stroke="var(--pot-face)" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      const my = ey + g.potH * .2;
      return `<ellipse cx="${x}" cy="${n1(y1)}" rx="${n1(w2 * .95)}" ry="${n1(Math.max(1.5, g.potH * .06))}" fill="var(--shadow)"/>
        <path d="M${n1(x - w2 * .92)},${n1(y0 + rh * .8)} L${n1(x + w2 * .92)},${n1(y0 + rh * .8)} L${n1(x + bw)},${n1(y1 - 2)} Q${n1(x + bw)},${n1(y1)} ${n1(x + bw - 3)},${n1(y1)} L${n1(x - bw + 3)},${n1(y1)} Q${n1(x - bw)},${n1(y1)} ${n1(x - bw)},${n1(y1 - 2)}Z" fill="url(#potGr)"/>
        <rect x="${n1(x - w2)}" y="${n1(y0)}" width="${n1(g.potW)}" height="${n1(rh)}" rx="${n1(rh * .3)}" fill="var(--rim)" stroke="var(--pot-2)" stroke-width="${n1(Math.max(.8, g.potW * .012))}"/>
        <ellipse cx="${x}" cy="${n1(g.soilY)}" rx="${n1(w2 * .86)}" ry="${n1(Math.max(1.5, rh * .3))}" fill="var(--soil)"/>
        <g id="potOpen"><g class="blink"><circle cx="${n1(x - ex)}" cy="${n1(ey)}" r="${n1(er)}" fill="var(--pot-face)"/><circle id="pupL" cx="${n1(x - ex)}" cy="${n1(ey)}" r="${n1(er * .38)}" fill="#fff"/></g><g class="blink"><circle cx="${n1(x + ex)}" cy="${n1(ey)}" r="${n1(er)}" fill="var(--pot-face)"/><circle id="pupR" cx="${n1(x + ex)}" cy="${n1(ey)}" r="${n1(er * .38)}" fill="#fff"/></g></g>
        <g id="potHappy" style="display:none">${happy(x - ex)}${happy(x + ex)}</g>
        <path id="potSmile" d="M${n1(x - er * 1.4)},${n1(my)} Q${n1(x)},${n1(my + er * 1.5)} ${n1(x + er * 1.4)},${n1(my)}" stroke="var(--pot-face)" stroke-width="${sw}" fill="none" stroke-linecap="round"/>
        <path id="potCheer" style="display:none" d="M${n1(x - er * 1.6)},${n1(my - er * .3)} Q${n1(x)},${n1(my + er * 2.6)} ${n1(x + er * 1.6)},${n1(my - er * .3)}Z" fill="var(--pot-face)"/>
        <ellipse cx="${n1(x - ex - er * 1.4)}" cy="${n1(ey + er * 1.6)}" rx="${n1(er * .9)}" ry="${n1(er * .55)}" fill="#ff7b8e" opacity=".45"/><ellipse cx="${n1(x + ex + er * 1.4)}" cy="${n1(ey + er * 1.6)}" rx="${n1(er * .9)}" ry="${n1(er * .55)}" fill="#ff7b8e" opacity=".45"/>`;
    }
    function seedSvg() {
      const g = G, sz = g.seedS, x = g.cx, y = g.soilY - sz * .25, ink = '#3a2210', sw = n1(Math.max(.7, sz * .12));
      const z = (zx, zy, zs, c) => `<path class="zz${c}" d="M${n1(zx)},${n1(zy)} h${n1(zs)} l${n1(-zs)},${n1(zs)} h${n1(zs)}" stroke="var(--zz)" stroke-width="${n1(Math.max(1, zs * .22))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<path d="${seedShape(sz)}" transform="translate(${x} ${n1(y)}) rotate(-8)" fill="var(--seed)" stroke="#5a3519" stroke-width="${n1(Math.max(.6, sz * .08))}"/>
        <path d="M${n1(x - sz * .5)},${n1(y - sz * .1)} q${n1(sz * .15)},${n1(sz * .18)} ${n1(sz * .3)},0 M${n1(x + sz * .12)},${n1(y - sz * .16)} q${n1(sz * .15)},${n1(sz * .18)} ${n1(sz * .3)},0" stroke="${ink}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>
        <path d="M${n1(x - sz * .62)},${n1(y + sz * .32)} Q${n1(x)},${n1(y + sz * .05)} ${n1(x + sz * .9)},${n1(y + sz * .3)} L${n1(x + sz * .9)},${n1(g.soilY + sz * .2)} L${n1(x - sz * .62)},${n1(g.soilY + sz * .2)}Z" fill="var(--soil)"/>
        ${z(x + sz * 1.1, y - sz * 1.4, sz * .55, '')}${z(x + sz * 1.7, y - sz * 2.3, sz * .7, ' z2')}`;
    }
    function budSvg(kd) {
      // Drawn 100 tall, pointing up from (0, 0). The tips behind it peek out one step before the goal.
      let peek = '';
      [-26, 0, 26].forEach(a => { peek += `<path d="M-15,-70 Q-12,-118 0,-124 Q12,-118 15,-70Z" transform="rotate(${a} 0 -70)" fill="${kd.petal}" stroke="${kd.back}" stroke-width="4"/>`; });
      return `<g id="budPeek"><circle class="glow" cx="0" cy="-58" r="120" fill="url(#glowG)"/>${peek}</g>
        <path d="M0,4 C-46,-8 -42,-72 0,-100 C42,-72 46,-8 0,4Z" fill="var(--bud)" stroke="var(--stem-edge)" stroke-width="5" stroke-linejoin="round"/>
        <path d="M0,0 C-20,-30 -16,-70 0,-96 M0,0 C20,-30 16,-70 0,-96" stroke="var(--stem-edge)" stroke-width="4" fill="none" opacity=".55"/>
        <path d="M-16,-30 C-22,-50 -16,-70 -6,-82" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".28"/>`;
    }
    function beeSvg(b) {
      return `<g id="beeIn"><ellipse class="wing" cx="${n1(b * .1)}" cy="${n1(-b * .55)}" rx="${n1(b * .32)}" ry="${n1(b * .45)}" fill="#fff" fill-opacity=".85" stroke="#7aa6c9" stroke-width="${n1(Math.max(.5, b * .04))}"/>
        <ellipse class="wing" cx="${n1(b * .42)}" cy="${n1(-b * .48)}" rx="${n1(b * .26)}" ry="${n1(b * .38)}" fill="#fff" fill-opacity=".8" stroke="#7aa6c9" stroke-width="${n1(Math.max(.5, b * .04))}"/>
        <ellipse cx="${n1(b * .15)}" cy="0" rx="${n1(b * .62)}" ry="${n1(b * .42)}" fill="#ffd23a" stroke="#2a1f10" stroke-width="${n1(Math.max(.6, b * .06))}"/>
        <path d="M${n1(b * .02)},${n1(-b * .4)} Q${n1(-b * .08)},0 ${n1(b * .02)},${n1(b * .4)} M${n1(b * .34)},${n1(-b * .38)} Q${n1(b * .24)},0 ${n1(b * .34)},${n1(b * .38)}" stroke="#2a1f10" stroke-width="${n1(Math.max(1, b * .16))}" fill="none"/>
        <path d="M${n1(b * .76)},0 l${n1(b * .2)},${n1(b * .06)} l${n1(-b * .2)},${n1(b * .06)}Z" fill="#2a1f10"/>
        <circle cx="${n1(-b * .52)}" cy="${n1(-b * .02)}" r="${n1(b * .3)}" fill="#2a1f10"/>
        <circle cx="${n1(-b * .6)}" cy="${n1(-b * .08)}" r="${n1(b * .09)}" fill="#fff"/>
        <path d="M${n1(-b * .58)},${n1(-b * .28)} q${n1(-b * .1)},${n1(-b * .3)} ${n1(-b * .3)},${n1(-b * .32)} M${n1(-b * .44)},${n1(-b * .3)} q${n1(0)},${n1(-b * .32)} ${n1(-b * .16)},${n1(-b * .4)}" stroke="#2a1f10" stroke-width="${n1(Math.max(.6, b * .06))}" fill="none" stroke-linecap="round"/></g>`;
    }
    function canSvg(c) {
      const sw = n1(Math.max(.8, c * .04));
      return `<g id="canIn">
        <path d="M${n1(-c * .3)},${n1(c * .02)} L${n1(-c * .92)},${n1(-c * .36)}" stroke="#3f8fcf" stroke-width="${n1(c * .12)}" stroke-linecap="round"/>
        <ellipse cx="${n1(-c * .95)}" cy="${n1(-c * .38)}" rx="${n1(c * .1)}" ry="${n1(c * .14)}" transform="rotate(-30 ${n1(-c * .95)} ${n1(-c * .38)})" fill="#2f78b4"/>
        <path d="M${n1(c * .2)},${n1(-c * .3)} C${n1(c * .62)},${n1(-c * .42)} ${n1(c * .66)},${n1(c * .12)} ${n1(c * .34)},${n1(c * .14)}" stroke="#2f78b4" stroke-width="${n1(c * .09)}" fill="none" stroke-linecap="round"/>
        <rect x="${n1(-c * .38)}" y="${n1(-c * .3)}" width="${n1(c * .76)}" height="${n1(c * .62)}" rx="${n1(c * .12)}" fill="#55a8e6" stroke="#2f78b4" stroke-width="${sw}"/>
        <rect x="${n1(-c * .3)}" y="${n1(-c * .22)}" width="${n1(c * .12)}" height="${n1(c * .44)}" rx="${n1(c * .06)}" fill="#fff" opacity=".35"/>
        <circle cx="${n1(c * .08)}" cy="${n1(-c * .02)}" r="${n1(c * .07)}" fill="#1d3f5e"/><circle cx="${n1(c * .24)}" cy="${n1(-c * .02)}" r="${n1(c * .07)}" fill="#1d3f5e"/>
        <path d="M${n1(c * .06)},${n1(c * .12)} q${n1(c * .1)},${n1(c * .08)} ${n1(c * .2)},0" stroke="#1d3f5e" stroke-width="${sw}" fill="none" stroke-linecap="round"/></g>`;
    }
    // The bloom's rays go in behind the sun, the moon, the clouds, and the window's bars.
    function bgSvg(rays) {
      const g = G, x0 = g.wx0, y0 = g.wy0, W = g.winW, H = g.winH, ft = g.ft, r = C.rng(5);
      let o = `<rect width="${g.w}" height="${g.h}" fill="var(--wall)"/>
        <rect x="${n1(x0 - ft * 1.6)}" y="${n1(y0 - ft * 1.6)}" width="${n1(W + ft * 3.2)}" height="${n1(H + ft * 1.6)}" rx="${n1(ft * .6)}" fill="var(--frame)" stroke="var(--frame-edge)" stroke-width="${n1(Math.max(1, ft * .2))}"/>
        <rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="url(#skyG)"/>
        ${rays}
        <g clip-path="url(#skyClip)">`;
      const sr = Math.max(6, Math.min(W, H) * .08), sx = x0 + W * .82, sy = y0 + H * .24;
      o += `<g class="day"><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 1.8)}" fill="var(--sun-halo)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="var(--sun)"/>`;
      const cloud = (cx, cy, s) => `<g fill="var(--cloud)"><ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(s)}" ry="${n1(s * .42)}"/><circle cx="${n1(cx - s * .35)}" cy="${n1(cy - s * .2)}" r="${n1(s * .36)}"/><circle cx="${n1(cx + s * .2)}" cy="${n1(cy - s * .3)}" r="${n1(s * .46)}"/></g>`;
      o += cloud(x0 + W * .17, y0 + H * .2, Math.max(8, W * .08)) + cloud(x0 + W * .62, y0 + H * .1, Math.max(6, W * .05)) + '</g>';
      o += '<g class="night">';
      const nStars = Math.round(clamp(W * H / 20000, 5, 22));
      for (let i = 0; i < nStars; i++) {
        const x = x0 + r() * W, y = y0 + r() * H * .8, s = Math.max(1, Math.min(W, H) * (.005 + r() * .005));
        if (Math.hypot(x - sx, y - sy) < sr * 2.2) continue;
        o += `<path class="twinkle" style="animation-delay:${(r() * 3).toFixed(2)}s" d="M${n1(x)},${n1(y - s * 2)} L${n1(x + s * .5)},${n1(y - s * .5)} L${n1(x + s * 2)},${n1(y)} L${n1(x + s * .5)},${n1(y + s * .5)} L${n1(x)},${n1(y + s * 2)} L${n1(x - s * .5)},${n1(y + s * .5)} L${n1(x - s * 2)},${n1(y)} L${n1(x - s * .5)},${n1(y - s * .5)}Z" fill="#fff6d0"/>`;
      }
      o += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 1.7)}" fill="var(--sun-halo)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="var(--sun)"/><circle cx="${n1(sx + sr * .45)}" cy="${n1(sy - sr * .25)}" r="${n1(sr * .86)}" fill="var(--sky-1)"/>`;
      o += '</g></g>';
      // The window's bars: one across, and two up when the window is wide, so the stem never hides behind one.
      o += `<rect x="${x0}" y="${n1(y0 + H * .5 - ft * .4)}" width="${W}" height="${n1(ft * .8)}" fill="var(--frame)" stroke="var(--frame-edge)" stroke-width="${n1(Math.max(.6, ft * .12))}"/>`;
      if (W >= 260) [1 / 3, 2 / 3].forEach(f => { o += `<rect x="${n1(x0 + W * f - ft * .4)}" y="${y0}" width="${n1(ft * .8)}" height="${H}" fill="var(--frame)" stroke="var(--frame-edge)" stroke-width="${n1(Math.max(.6, ft * .12))}"/>`; });
      return o;
    }
    function sillSvg() {
      const g = G, y = g.sillY, tp = g.top, fr = g.front;
      let o = `<rect x="0" y="${y}" width="${g.w}" height="${tp}" fill="var(--sill-top)"/>
        <rect x="0" y="${y + tp}" width="${g.w}" height="${fr}" fill="url(#sillGr)"/>
        <rect x="0" y="${y + tp}" width="${g.w}" height="${n1(Math.max(1, tp * .35))}" fill="var(--sill-edge)" opacity=".45"/>`;
      for (let i = 0; i < 3; i++) { const yy = y + tp + fr * (.3 + i * .25); o += `<path d="M0,${n1(yy)} C${n1(g.w * .3)},${n1(yy - fr * .05)} ${n1(g.w * .62)},${n1(yy + fr * .06)} ${g.w},${n1(yy - fr * .02)}" stroke="var(--grain)" stroke-width="${n1(Math.max(1, fr * .025))}" fill="none"/>`; }
      return o;
    }
    // Small pots of the class's past flowers on the sill, outside the main plant. The newest are nearest.
    function drawMinis(popLast) {
      const g = G, box = E.minis;
      if (!box) return;
      const mw = Math.max(14, g.potW * .44), slot = mw * 1.5;
      const reach = Math.max(g.potW * .6, g.A * .6 + g.leafL * .95, g.cotL * 1.2) + mw * .25;
      const per = Math.max(0, Math.floor((g.w / 2 - reach - 4) / slot));
      const list = sill.slice(-per * 2);
      let o = '';
      list.forEach((k, i) => {
        const fromNew = list.length - 1 - i, sideR = fromNew % 2 === 0, idx = Math.floor(fromNew / 2);
        const x = sideR ? g.cx + reach + slot * (idx + .5) : g.cx - reach - slot * (idx + .5);
        o += `<g class="mini${popLast && fromNew === 0 ? ' pop' : ''}" data-x="${n1(x)}">${miniSvg(KINDS[k], x, g.potY, mw)}</g>`;
      });
      box.innerHTML = o;
      const pop = box.querySelector('.mini.pop');
      if (pop && !S.rm) {
        const x = +pop.dataset.x, y = g.potY;
        tw(620, e => pop.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${Math.max(0, e).toFixed(3)}) translate(${-n1(x)} ${-n1(y)})`), ease.back).then(() => pop.removeAttribute('transform'));
      }
    }
    function miniSvg(kd, x, y, mw) {
      const ph = mw * .8, top = y - ph, sh = mw * 1.2, fr = mw * .62, w2 = mw / 2, sw = n1(Math.max(1.2, mw * .07)), ll = mw * .6;
      return `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(w2 * .95)}" ry="${n1(Math.max(1, ph * .07))}" fill="var(--shadow)"/>
        <path d="M${n1(x)},${n1(top)} Q${n1(x + mw * .12)},${n1(top - sh * .5)} ${n1(x)},${n1(top - sh)}" stroke="var(--stem)" stroke-width="${sw}" fill="none" stroke-linecap="round"/>
        <g transform="translate(${n1(x + mw * .05)} ${n1(top - sh * .38)}) rotate(-30)">${leafSvg(ll, 'var(--leaf)')}</g>
        <g transform="translate(${n1(x + mw * .04)} ${n1(top - sh * .55)}) rotate(-150) scale(1 -1)">${leafSvg(ll * .85, 'var(--leaf-2)')}</g>
        <path d="M${n1(x - w2 * .92)},${n1(top + ph * .2)} L${n1(x + w2 * .92)},${n1(top + ph * .2)} L${n1(x + w2 * .74)},${n1(y)} L${n1(x - w2 * .74)},${n1(y)}Z" fill="url(#potGr)"/>
        <rect x="${n1(x - w2)}" y="${n1(top)}" width="${n1(mw)}" height="${n1(ph * .24)}" rx="${n1(ph * .07)}" fill="var(--rim)" stroke="var(--pot-2)" stroke-width="${n1(Math.max(.6, mw * .02))}"/>
        <g transform="translate(${n1(x)} ${n1(top - sh)})">${flowerFront(kd, fr, 'happy')}</g>`;
    }

    function build() {
      const g = G, kd = KINDS[kind];
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      let leaves = '', blooms = '';
      for (let j = 1; j < S.goal; j++) {
        leaves += `<g class="leaf" data-j="${j}" style="display:none">${leafSvg(g.leafL, j % 3 === 1 ? 'var(--leaf-2)' : 'var(--leaf)')}</g>`;
        // Each leaf's flower sits where the leaf meets the stem.
        const p = pointAt(node(j)), a = (p.ang + (j % 2 ? 1 : -1) * 58) * RAD, off = g.rb * .95;
        blooms += `<g class="bl" data-j="${j}" data-x="${n1(p.x + Math.cos(a) * off)}" data-y="${n1(p.y + Math.sin(a) * off)}" style="display:none">${blossomSvg(kd, g.rb)}</g>`;
      }
      const sd = `d="${g.pts.map((p, i) => (i ? 'L' : 'M') + n1(p[0]) + ',' + n1(p[1])).join(' ')}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
      const ow = Math.max(1, g.sw * .2), ray = (() => { let o = ''; for (let i = 0; i < 16; i++) o += `<path d="M0,0 L${n1(-g.R * .22)},${n1(-g.R * 2.4)} L${n1(g.R * .22)},${n1(-g.R * 2.4)}Z" transform="rotate(${i * 22.5})"/>`; return o; })();
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <linearGradient id="sillGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sill-front)"/><stop offset="1" style="stop-color:var(--sill-front-2)"/></linearGradient>
          <linearGradient id="potGr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--pot-2)"/><stop offset=".35" style="stop-color:var(--pot)"/><stop offset=".7" style="stop-color:var(--pot)"/><stop offset="1" style="stop-color:var(--pot-2)"/></linearGradient>
          <radialGradient id="glowG"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".85"/><stop offset=".55" style="stop-color:var(--glow)" stop-opacity=".45"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
          <clipPath id="skyClip"><rect x="${g.wx0}" y="${g.wy0}" width="${g.winW}" height="${g.winH}"/></clipPath>
        </defs>
        <g id="bg">${bgSvg(`<g id="rays" transform="translate(${g.cx} ${n1(g.fy)})" style="display:none"><g class="spin" fill="var(--ray)">${ray}</g></g>`)}</g>
        <g id="sillG">${sillSvg()}</g>
        <g id="minis"></g>
        <g id="plant">
          ${potSvg()}
          <g id="seed">${seedSvg()}</g>
          <path id="stemO" ${sd} stroke="var(--stem-edge)" stroke-width="${n1(g.sw + ow * 2)}"/>
          <path id="stemI" ${sd} stroke="var(--stem)" stroke-width="${n1(g.sw)}"/>
          <g id="cots"><g class="cot">${leafSvg(g.cotL, 'var(--cot)', true)}</g><g class="cot">${leafSvg(g.cotL, 'var(--cot)', true)}</g></g>
          <g id="leaves">${leaves}</g>
          <g id="tip"><g id="tipW"><g id="tipLeaf"><g transform="rotate(-62)">${leafSvg(g.leafL * .34, 'var(--cot)', true)}</g><g transform="rotate(-118) scale(1 -1)">${leafSvg(g.leafL * .3, 'var(--cot)', true)}</g></g><g id="bud">${budSvg(kd)}</g></g></g>
          <g id="blooms">${blooms}</g>
          <g id="hat">${hatSvg(g.seedS)}</g>
          <g id="flower" transform="translate(${g.cx} ${n1(g.fy)})" style="display:none"><g id="flIn"><g id="flBack">${flowerBack(kd, g.R)}</g><g id="flFront">${flowerFront(kd, g.R, 'face')}</g></g></g>
        </g>
        <g id="can" style="display:none">${canSvg(clamp(g.potW * .62, 16, 120))}</g>
        <g id="bee" style="display:none">${beeSvg(g.bee)}</g>
        <g id="fx"></g>`;
      E = {};
      ['rays', 'minis', 'plant', 'seed', 'stemO', 'stemI', 'cots', 'tip', 'tipW', 'tipLeaf', 'bud', 'budPeek', 'hat', 'flower', 'flIn', 'flBack', 'flFront', 'fOpen', 'fSleep', 'can', 'canIn', 'bee', 'beeIn', 'fx', 'potOpen', 'potHappy', 'potSmile', 'potCheer', 'pupL', 'pupR'].forEach(id => { E[id] = $(id); });
      E.leaves = [null, ...svg.querySelectorAll('#leaves .leaf')];
      E.blooms = [null, ...svg.querySelectorAll('#blooms .bl')];
      E.cotEls = [...svg.querySelectorAll('#cots .cot')];
      drawMinis(false);
    }

    // ---- Posing the plant between two counts (e from 0 to 1) ----
    const show = (e, on) => { if (e) e.style.display = on ? '' : 'none'; };
    function setStem(len) {
      const on = len > .5, da = `${n1(len)} ${n1(G.L + 100)}`;
      [E.stemO, E.stemI].forEach(p => { show(p, on); p.setAttribute('stroke-dasharray', da); });
    }
    function setLeaf(j, sc) {
      const e = E.leaves[j];
      if (!e) return;
      if (sc <= .002) { show(e, false); return; }
      show(e, true);
      const p = pointAt(node(j)), side = j % 2 ? 1 : -1, k = clamp(sc, 0, 1);
      const a = p.ang + side * (58 - (1 - k) * 42);
      e.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(a)}) scale(${sc.toFixed(3)} ${(sc * side).toFixed(3)})`);
    }
    function setCots(sc) {
      const p = pointAt(G.minLen);
      E.cotEls.forEach((e, i) => {
        const side = i ? 1 : -1;
        if (sc <= .002) { show(e, false); return; }
        show(e, true);
        e.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.ang + side * 62)}) scale(${sc.toFixed(3)} ${(sc * side).toFixed(3)})`);
      });
    }
    function hatAtTip(len) {
      const p = pointAt(len), d = G.cotL * .25;
      return { x: p.x + Math.cos(p.ang * RAD) * d, y: p.y + Math.sin(p.ang * RAD) * d, rot: p.ang + 90 + 14 };
    }
    const hatOnSoil = () => ({ x: G.cx + G.potW * .26, y: G.soilY - G.seedS * .1, rot: 98, sc: .72 });
    function setHat(a, b, e, len) {
      const ka = Math.min(a, 2), kb = Math.min(b, 2);
      let pos, sc = 1;
      if (ka === 0 && kb === 0) { show(E.hat, false); return; }
      if (ka === 2 && kb === 2) { pos = hatOnSoil(); sc = pos.sc; }
      else if (ka <= 1 && kb <= 1) { pos = hatAtTip(len); sc = lerp(ka, kb, e); }
      else {
        const A = ka === 1 ? hatAtTip(len) : hatOnSoil(), B = kb === 1 ? hatAtTip(len) : hatOnSoil(), k = clamp(e, 0, 1);
        pos = { x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k) - Math.sin(Math.PI * k) * G.R * .5, rot: lerp(A.rot, B.rot, k) };
        sc = lerp(A.sc || 1, B.sc || 1, k);
      }
      if (sc <= .01) { show(E.hat, false); return; }
      show(E.hat, true);
      E.hat.setAttribute('transform', `translate(${n1(pos.x)} ${n1(pos.y)}) rotate(${n1(pos.rot)}) scale(${sc.toFixed(3)})`);
    }
    function setTip(len, bud, peek, leafy) {
      const p = pointAt(len);
      show(E.tip, len > .5);
      E.tip.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.ang + 90)})`);
      show(E.bud, bud > .3);
      E.bud.setAttribute('transform', `scale(${(bud / 100).toFixed(4)})`);
      show(E.budPeek, peek);
      show(E.tipLeaf, leafy > .01);
      E.tipLeaf.setAttribute('transform', `scale(${clamp(leafy, 0, 1.2).toFixed(3)})`);
    }
    // Everything that depends on the count, drawn partway from count a to count b.
    function drawPose(a, b, e) {
      const len = lerp(tipLen(a), tipLen(b), e);
      setStem(len);
      for (let j = 1; j < S.goal; j++) setLeaf(j, lerp(j < a ? 1 : 0, j < b ? 1 : 0, e));
      setCots(lerp(a >= 1 ? 1 : 0, b >= 1 ? 1 : 0, e));
      const sv = lerp(a === 0 ? 1 : 0, b === 0 ? 1 : 0, e);
      show(E.seed, sv > .02);
      E.seed.setAttribute('opacity', clamp(sv, 0, 1).toFixed(2));
      setHat(a, b, e, len);
      const leafy = k => (k >= 2 && k < S.goal && budSize(k) === 0 ? 1 : 0);
      const peekAt = k => k === S.goal - 1 && k >= 2;
      setTip(len, lerp(budSize(a), budSize(b), e), e < .5 ? peekAt(a) : peekAt(b), lerp(leafy(a), leafy(b), e));
    }
    function setBloom(on) {
      bloomed = on;
      show(E.flower, on);
      E.flIn.removeAttribute('transform');
      show(E.flBack, false); show(E.flFront, true); show(E.fOpen, true); show(E.fSleep, false);
      for (let j = 1; j < S.goal; j++) { const b = E.blooms[j]; show(b, on); if (on) b.setAttribute('transform', `translate(${b.dataset.x} ${b.dataset.y})`); }
      show(E.rays, on); E.rays.removeAttribute('opacity');
      setBee(on);
    }
    const perch = () => ({ x: G.cx + G.R * .66, y: G.fy - G.R * .48 });
    function setBee(on, pos, flip) {
      beeOn = on;
      show(E.bee, on);
      if (!on) return;
      const p = pos || perch();
      E.bee.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})${flip ? ' scale(-1 1)' : ''}`);
    }
    // The pot watches the tip of its plant. At the goal it cheers.
    function syncFace(squint) {
      if (!E.pupL) return;
      const cheer = S.count === S.goal && done, happy = cheer || squint;
      show(E.potOpen, !happy); show(E.potHappy, happy);
      show(E.potSmile, !cheer); show(E.potCheer, cheer);
      const len = tipLen(S.count), p = S.count ? pointAt(len) : { x: G.cx, y: G.soilY - G.seedS };
      [E.pupL, E.pupR].forEach(pu => {
        const ex = +pu.previousElementSibling.getAttribute('cx'), ey = +pu.previousElementSibling.getAttribute('cy'), r = +pu.previousElementSibling.getAttribute('r');
        let dx = p.x - ex, dy = p.y - ey; const d = Math.hypot(dx, dy) || 1;
        pu.setAttribute('cx', n1(ex + dx / d * r * .42)); pu.setAttribute('cy', n1(ey + dy / d * r * .42));
      });
    }
    function squint() {
      clearTimeout(squintT);
      syncFace(true);
      squintT = setTimeout(() => syncFace(false), 520);
    }
    // The count. At the goal, what happened first (naming), and then the reward.
    function syncCount(popIn) {
      const g = G, atGoal = S.count === S.goal && done, side = g.btn + g.gap + 8;
      C.banner(false);
      const right = atGoal ? Math.max(side, C.againWidth() + g.gap + 10) : side;
      countEl.style.left = side + 'px';
      countEl.style.width = Math.max(0, g.w - side - right) + 'px';
      countEl.style.top = (g.sillY + g.top) + 'px';
      countEl.style.height = g.front + 'px';
      countEl.hidden = false;
      countEl.textContent = !atGoal ? t('of', { n: S.count, goal: S.goal }) : naming ? t('garden.bloomed') : C.reward();
      countEl.classList.remove('two');
      let fs = C.fit(countEl, g.front * .64, 9);
      // In a narrow window, long goal words take two lines on the sill when that makes them much bigger.
      if (atGoal && fs < g.front * .45 && /\s/.test(countEl.textContent.trim())) {
        countEl.classList.add('two');
        const fs2 = C.fit(countEl, g.front * .42, 9);
        if (fs2 > fs * 1.2 && fs2 >= 14) fs = fs2;
        else { countEl.classList.remove('two'); fs = C.fit(countEl, g.front * .64, 9); }
      }
      if (atGoal && fs < 11) { countEl.hidden = true; C.banner(!naming); }
      countEl.classList.remove('pop');
      if (popIn && !countEl.hidden && !S.rm) { void countEl.offsetWidth; countEl.classList.add('pop'); }
    }
    // One step before the goal, the bud wiggles now and then.
    function wiggle() {
      clearInterval(wiggleT);
      if (S.count !== S.goal - 1 || S.count === 0 || S.rm) return;
      wiggleT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1) { clearInterval(wiggleT); return; }
        if (!C.isBusy()) shake(E.tipW, 9, 620);
      }, 3400);
    }
    function shake(e, deg, dur) {
      if (!e || S.rm) return;
      tw(dur, (k, raw) => e.setAttribute('transform', `rotate(${n1(Math.sin(raw * Math.PI * 4) * deg * (1 - raw))})`), ease.lin).then(() => e.removeAttribute('transform'));
    }
    function drawStatic() {
      const k = S.count;
      done = k === S.goal;
      naming = false;
      drawPose(k, k, 1);
      setBloom(k === S.goal);
      syncFace(false);
      syncCount(false);
      wiggle();
      if (done) C.showAgain(0);
    }

    // ---- Motion ----
    function tw(dur, fn, e) {
      const p = C.tween(dur, fn, e);
      live.push(p);
      p.then(() => { live = live.filter(x => x !== p); });
      return p;
    }
    function stopAll() {
      runN++;
      live.slice().forEach(p => p.cancel());
      live = [];
      if (canTw) { canTw.cancel(); canTw = null; }
      if (E.fx) { E.fx.getAnimations && E.fx.querySelectorAll('*').forEach(n => n.getAnimations().forEach(a => a.cancel())); E.fx.innerHTML = ''; }
      if (E.can) show(E.can, false);
      if (E.plant) E.plant.removeAttribute('transform');
      if (E.tipW) E.tipW.removeAttribute('transform');
      clearTimeout(squintT);
    }
    // The watering can tips in, pours three drops, and leaves.
    function pour() {
      if (S.rm || !E.can) return;
      if (canTw) canTw.cancel();
      const g = G, c = clamp(g.potW * .62, 16, 120), x = g.cx + g.potW * .5 + c * .5, y = g.potTop - c * .55;
      show(E.can, true);
      let dropped = false;
      canTw = C.tween(900, (k, raw) => {
        const inK = clamp(raw / .22, 0, 1), outK = clamp((raw - .78) / .22, 0, 1);
        const tilt = raw < .22 ? 0 : raw < .7 ? -38 * ease.out(clamp((raw - .22) / .2, 0, 1)) : -38 * (1 - ease.out(clamp((raw - .7) / .2, 0, 1)));
        E.can.setAttribute('transform', `translate(${n1(x + (1 - ease.out(inK)) * c * .6 + outK * c * .5)} ${n1(y - (1 - inK) * c * .2)}) rotate(${n1(tilt)})`);
        E.can.setAttribute('opacity', (Math.min(inK, 1 - outK)).toFixed(2));
        if (!dropped && raw > .4) { dropped = true; drops(x, y, c); }
      }, ease.lin);
      canTw.then(ok => { if (ok) show(E.can, false); });
    }
    function drops(x, y, c) {
      const a = -38 * RAD, sx = x + (-c * .95) * Math.cos(a) - (-c * .38) * Math.sin(a), sy = y + (-c * .95) * Math.sin(a) + (-c * .38) * Math.cos(a);
      const ds = Math.max(2, c * .07);
      for (let i = 0; i < 3; i++) {
        const d = el('path', { d: `M0,${n1(-ds * 1.6)} Q${n1(ds)},0 0,${n1(ds)} Q${n1(-ds)},0 0,${n1(-ds * 1.6)}Z`, fill: '#5bb8ff', stroke: '#2f78b4', 'stroke-width': n1(Math.max(.5, ds * .2)) });
        E.fx.appendChild(d);
        const x0 = sx - i * ds * 1.2, fall = Math.max(4, G.soilY - sy - ds);
        d.animate([{ transform: `translate(${n1(x0)}px, ${n1(sy)}px)`, opacity: 1 }, { transform: `translate(${n1(x0 - ds)}px, ${n1(sy + fall)}px)`, opacity: .9, offset: .9 }, { transform: `translate(${n1(x0 - ds)}px, ${n1(sy + fall)}px) scale(1.6, .3)`, opacity: 0 }],
          { duration: 420, delay: i * 90, easing: 'cubic-bezier(.5,0,1,1)', fill: 'both' }).onfinish = () => d.remove();
      }
    }
    function stepAnim(a, b) {
      stopAll();
      done = false;
      setBloom(false);
      const fwd = b > a, g0 = C.gen();
      if (fwd) stepSound(b); else backSound();
      if (S.rm) { drawStatic(); return; }
      C.busy(fwd ? 560 : 380);
      drawPose(a, a, 1);
      syncCount(false);
      if (fwd) { pour(); squint(); } else syncFace(false);
      tw(fwd ? 520 : 320, k => drawPose(a, b, k), fwd ? ease.back : ease.out).then(ok => {
        if (!ok || g0 !== C.gen()) return;
        drawPose(b, b, 1); syncFace(false); wiggle();
      });
    }
    function unbloom() {
      stopAll();
      done = false;
      setBloom(false);
      backSound();
      const g0 = C.gen(), a = S.goal, b = S.goal - 1;
      if (S.rm) { drawStatic(); return; }
      C.busy(420);
      syncCount(false); syncFace(false);
      tw(380, k => drawPose(a, b, k), ease.out).then(ok => { if (ok && g0 === C.gen()) drawStatic(); });
    }
    // The payoff: the bud bursts, the flower turns to face the class, every leaf blooms, and a bee lands.
    async function bloom() {
      stopAll();
      clearInterval(wiggleT);
      const g0 = C.gen(), r0 = runN, ok = () => g0 === C.gen() && r0 === runN, a = S.goal - 1, goal = S.goal, kd = KINDS[kind];
      // Busy through the whole bloom: the burst, the turn, the little flowers, and the bee.
      const n = goal - 1, dt = Math.min(85, 1300 / Math.max(1, n)), each = 320, total = (n - 1) * dt + each;
      C.busy(4900 + total);
      done = S.rm;
      if (S.rm) { drawStatic(); chime(); return; }
      setBloom(false);
      syncCount(false);
      pour(); squint(); stepSound(goal);
      // The last leaf opens. The stem shoots up, carrying a swelling bud.
      const b0 = budSize(a) || G.budMax * .5;
      if (!await tw(620, k => { drawPose(a, goal, k); setTip(lerp(tipLen(a), tipLen(goal), k), lerp(b0, G.budMax * 1.3, k), true, 0); }, ease.inOut) || !ok()) return;
      await tw(170, k => E.bud.setAttribute('transform', `scale(${(G.budMax * 1.3 / 100).toFixed(4)}) scale(${(1 + .2 * k).toFixed(3)} ${(1 - .16 * k).toFixed(3)})`), ease.out);
      if (!ok()) return;
      // Pop. It faces the window, the way plants face the sun.
      setTip(G.L, 0, false, 0);
      bloomed = true;
      show(E.flower, true); show(E.flBack, true); show(E.flFront, false);
      popSound();
      if (!await tw(560, k => E.flIn.setAttribute('transform', `rotate(${n1((1 - k) * -50)}) scale(${lerp(.18, 1, k).toFixed(3)})`), ease.back) || !ok()) return;
      await sleep(380);
      if (!ok()) return;
      // It turns around.
      C.snd.tone({ f: 380, f2: 760, dur: .22, vol: .05, type: 'sine' });
      if (!await tw(190, k => E.flIn.setAttribute('transform', `scale(${(1 - k).toFixed(3)} 1)`), ease.inOut) || !ok()) return;
      show(E.flBack, false); show(E.flFront, true); show(E.fOpen, false); show(E.fSleep, true);
      if (!await tw(280, k => E.flIn.setAttribute('transform', `scale(${k.toFixed(3)} 1)`), ease.back) || !ok()) return;
      await sleep(240);
      if (!ok()) return;
      // It opens its eyes and grins. Every leaf blooms, a note higher each time.
      show(E.fOpen, true); show(E.fSleep, false);
      done = true;
      syncFace(false);
      chime();
      tw(380, k => E.flIn.setAttribute('transform', `scale(${(1 + Math.sin(k * Math.PI) * .1).toFixed(3)})`), ease.lin);
      show(E.rays, true);
      tw(700, k => E.rays.setAttribute('opacity', k.toFixed(2)), ease.out);
      let rung = 0;
      tw(total, (k, raw) => {
        const ms = raw * total;
        for (let j = 1; j <= n; j++) {
          const b = E.blooms[j], lk = clamp((ms - (j - 1) * dt) / each, 0, 1);
          if (lk <= 0) { show(b, false); continue; }
          show(b, true);
          b.setAttribute('transform', `translate(${b.dataset.x} ${b.dataset.y}) scale(${ease.back(lk).toFixed(3)}) rotate(${n1((1 - lk) * 90)})`);
          if (j > rung) { rung = j; if (n <= 14 || j % 2 === 1 || j === n) C.snd.bell(NOTES[Math.min(NOTES.length - 1, Math.round((j - 1) / Math.max(1, n - 1) * (NOTES.length - 1)))], { vol: .035, dur: .7 }); }
        }
      }, ease.lin);
      petalRain(kd);
      await sleep(total + 200);
      if (!ok()) return;
      // A bee buzzes in and lands.
      C.busy(2200);
      await beeIn();
      if (!ok()) return;
      // It bloomed! Then the reward.
      C.busy(2200);
      naming = true; syncCount(true);
      await sleep(1500);
      if (!ok()) return;
      naming = false; syncCount(true);
      C.showAgain(150);
    }
    async function beeIn() {
      const g = G, P = perch(), S0 = { x: g.w + g.bee * 2, y: g.fy - g.R * .2 }, c1 = { x: g.cx - g.R * .2, y: g.fy - g.R * 1.3 }, c2 = { x: g.cx - g.R * 1.4, y: g.fy + g.R * .2 };
      const bz = (u, a, b, c, d) => (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * d;
      buzz();
      let lastX = S0.x;
      return tw(1500, (k, raw) => {
        const u = ease.inOut(raw), x = bz(u, S0.x, c1.x, c2.x, P.x), y = bz(u, S0.y, c1.y, c2.y, P.y) + Math.sin(raw * Math.PI * 6) * g.bee * .3 * (1 - raw);
        setBee(true, { x, y }, x > lastX + .01);
        lastX = x;
      }, ease.lin).then(okk => { if (okk) setBee(true); return okk; });
    }
    function petalRain(kd) {
      const g = G, r = C.rng(S.goal * 31 + ORDER.indexOf(kind) * 7 + 5), n = Math.round(clamp(g.w * g.h / 26000, 10, 28));
      for (let i = 0; i < n; i++) {
        const sz = g.R * (.09 + r() * .06), x0 = g.cx + (r() - .5) * g.R * 1.8, y0 = g.fy + (r() - .5) * g.R * 1.2;
        const p = el('ellipse', { rx: n1(sz * .55), ry: n1(sz), fill: i % 3 ? kd.petal : kd.back, stroke: kd.back, 'stroke-width': n1(Math.max(.5, sz * .08)) });
        E.fx.appendChild(p);
        const dx = (r() - .5) * g.w * .6, dy = g.h - y0 + sz * 2, rot = (r() - .5) * 720, sway = (r() - .5) * g.R * .8;
        const an = p.animate([
          { transform: `translate(${n1(x0)}px, ${n1(y0)}px) rotate(0deg)`, opacity: 0 },
          { transform: `translate(${n1(x0 + dx * .3 + sway)}px, ${n1(y0 + dy * .3)}px) rotate(${n1(rot * .3)}deg)`, opacity: 1, offset: .2 },
          { transform: `translate(${n1(x0 + dx * .7 - sway)}px, ${n1(y0 + dy * .7)}px) rotate(${n1(rot * .7)}deg)`, opacity: 1, offset: .75 },
          { transform: `translate(${n1(x0 + dx)}px, ${n1(y0 + dy)}px) rotate(${n1(rot)}deg)`, opacity: 0 }
        ], { duration: 2400 + r() * 1400, delay: r() * 500, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' });
        an.onfinish = () => p.remove();
      }
    }

    // ---- Sounds: a drip and a rising note, a pop, a chime, a buzz ----
    function stepSound(k) {
      C.snd.tone({ f: 900, f2: 1700, dur: .08, vol: .05 });
      C.snd.tone({ f: NOTES[Math.min(NOTES.length - 1, Math.round(k / Math.max(1, S.goal) * (NOTES.length - 3)))], type: 'triangle', dur: .35, vol: .06, at: .06 });
    }
    function backSound() { C.snd.tone({ f: 620, f2: 420, dur: .14, vol: .05, type: 'triangle' }); }
    function popSound() { C.snd.noise({ freq: 1600, q: .8, dur: .12, vol: .07 }); C.snd.tone({ f: 300, f2: 900, dur: .16, vol: .07 }); }
    function chime() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .055, dur: 1.6 })); }
    function buzz() {
      const t0 = C.snd.tone({ f: 180, type: 'sawtooth', dur: 1.3, vol: .025, attack: .1, lp: 900 });
      C.snd.tone({ f: 186, type: 'sawtooth', dur: 1.3, vol: .02, attack: .1, lp: 800 });
      return t0;
    }

    // ---- The sill, and this round's seed: a flower that isn't there yet, or once each has been, not one of the last three ----
    function readKept() {
      const l = C.kept().sill;
      sill = (Array.isArray(l) ? l : []).filter(k => ORDER.includes(k)).slice(-SILL);
    }
    function layout(w, hh) {
      stopAll();
      G = geometry(w, hh);
      build();
      win.style.setProperty('--btn-bottom', Math.max(2, (G.front - G.btn) / 2) + 'px');
      drawStatic();
    }

    return {
      round() {
        readKept();
        kind = C.pick('flower', ORDER, sill.length < ORDER.length ? sill : sill.slice(-3));
      },
      layout,
      render(o) {
        if (o.reason === 'again') {
          layout(G.w, G.h);
          drawMinis(true);
          if (!S.rm) {
            C.busy(800);
            const dy = G.h * .5;
            tw(700, k => E.plant.setAttribute('transform', `translate(0 ${n1(-dy * (1 - k))})`), ease.back).then(() => E.plant.removeAttribute('transform'));
            C.snd.tone({ f: 500, f2: 260, dur: .25, vol: .05 });
          }
          return;
        }
        if (o.instant || o.dir === 0) { stopAll(); drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { bloom(); return; }
        if (o.dir < 0 && o.from === S.goal) { unbloom(); return; }
        stepAnim(o.from, o.to);
      },
      bump(dir) {
        if (dir > 0 && bloomed && !S.rm && !C.isBusy()) {
          C.busy(500);
          tw(480, (k, raw) => E.flIn.setAttribute('transform', `rotate(${n1(Math.sin(raw * Math.PI * 3) * 8 * (1 - raw))})`), ease.lin).then(() => E.flIn.removeAttribute('transform'));
          if (beeOn) { const p = perch(); tw(480, (k, raw) => setBee(true, { x: p.x, y: p.y - Math.sin(raw * Math.PI) * G.bee * 1.6 }), ease.lin); }
          [1318.5, 1568, 1760].forEach((f, i) => C.snd.tone({ f, dur: .1, vol: .04, at: i * .07, type: 'triangle' }));
        }
      },
      again() { C.keep({ sill: sill.concat(kind).slice(-SILL) }); },
      kept() { readKept(); drawMinis(false); },
      motion() { stopAll(); drawStatic(); },
      // (The face is at the top, so a long reward goes over the pot.)
      rewardBox(w, h) { return { x: w * .05, y: h, w: w * .9, h: 0 }; },
      state() {
        const vis = list => list.filter(e => e && e.style.display !== 'none').length;
        return { kind, bloomed, bee: beeOn, leaves: vis(E.leaves || []), blooms: vis(E.blooms || []), sill: sill.slice() };
      }
    };
  }
});
