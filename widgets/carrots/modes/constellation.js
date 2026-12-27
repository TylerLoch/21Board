/*
 * Constellation.
 * A night sky over the hills. Each tap shoots a bright beam from a lit star to the next one, and that star rings a note.
 * The next star wears a ring, so the class sees where the line goes. The figure stays a mystery until the end.
 * On the goal step the stars play back their tune in order, the figure glows in as a sky creature, opens its eyes,
 * and comes alive. The moon wakes up, an aurora ripples, and shooting stars fly. New sky turns the sky to a new figure.
 * Any goal from 3 to 40 fits every figure: more steps add small stars along the long lines, fewer steps draw
 * several lines at once. The lines are thick, edged, and glowing, so they read from the back of the room.
 */
Carrots.mode({
  key: 'constellation',
  again: 'constellation.newSky',
  css: `
    /* ---- Constellation ---- */
    :root {
      --sky-1: #24357f; --sky-2: #4b52a8; --sky-3: #8c74bd; --sky-4: #e59aa2;
      --hill-back: #3a3274; --hill: #231d4c; --pine: #2b2560;
      --field: #ffffff; --hint: #e4e8ff; --target: #8ff3ff;
      --star: #ffe27a; --star-edge: #7a4f00; --halo: #fff2b0;
      --line: #fff1b8; --line-edge: #19195a; --line-glow: #fff6cf; --glow-op: .24; --edge-op: .55;
      --neb-1: #eef9ff; --neb-2: #b9ccff; --neb-op: .55;
      --face: #24205a; --eye-edge: #24205a;
      --count-ink: #fff3d6; --reveal: #fff7dc; --reveal-glow: rgba(255, 226, 122, .55);
      --moon: #fff1c2; --moon-ink: #5f4b1e; --moon-glow: #fff3c9;
      --aur-1: #8dffcf; --aur-2: #d6b3ff;
    }
    :root[data-dark="1"] {
      --sky-1: #02051a; --sky-2: #091233; --sky-3: #151b48; --sky-4: #2d2459;
      --hill-back: #12132e; --hill: #06070f; --pine: #0c0d22;
      --field: #ffffff; --hint: #cfd6ff; --target: #7deeff;
      --star: #ffe07a; --star-edge: #3b2700; --halo: #ffe8a3;
      --line: #ffeaa6; --line-edge: #000000; --line-glow: #ffe9a6; --glow-op: .2; --edge-op: .6;
      --neb-1: #d2f0ff; --neb-2: #9cb0ff; --neb-op: .5;
      --face: #14122e; --eye-edge: #14122e;
      --count-ink: #ffe9b8; --reveal: #fff3cf; --reveal-glow: rgba(255, 220, 110, .5);
      --moon: #fff0bf; --moon-ink: #4a3a12; --moon-glow: #fff0c0;
      --aur-1: #5dffb2; --aur-2: #b48cff;
    }
    #win { background: linear-gradient(to bottom, var(--sky-1) 0%, var(--sky-2) 46%, var(--sky-3) 80%, var(--sky-4) 100%); }
    #sky { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #count, #reveal {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; pointer-events: none; font-weight: 800; letter-spacing: -.01em; font-variant-numeric: tabular-nums;
    }
    #count { color: var(--count-ink); }
    #reveal { color: var(--reveal); text-shadow: 0 0 .35em var(--reveal-glow); }
    #count[hidden], #reveal[hidden] { display: none; }
    #reveal.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
  
    #sky .pop, #sky .burst, #sky .pulse, #sky .blink, #sky .ws, #sky .opened { transform-box: fill-box; transform-origin: center; }
    #alive { transform-box: fill-box; transform-origin: 50% 100%; }
    .tw { animation: tw 3.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
    .pulse { animation: pulse 1.6s ease-out infinite; }
    @keyframes pulse { from { transform: scale(1); opacity: .9; } to { transform: scale(1.9); opacity: 0; } }
    .lit .core { animation: shimmer 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes shimmer { 0%, 100% { transform: scale(.9) rotate(0deg); } 50% { transform: scale(1.06) rotate(8deg); } }
    #alive.on .blink { animation: blink 4.4s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    #alive.on.mv-sway { animation: sway 3.4s ease-in-out infinite; }
    @keyframes sway { 0%, 100% { transform: rotate(-1.4deg); } 50% { transform: rotate(1.4deg); } }
    #alive.on.mv-bob { animation: bob 2.8s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2.4%); } }
    #alive.on.mv-hop { animation: hop 2.2s ease-in-out infinite; }
    @keyframes hop { 0%, 55%, 100% { transform: none; } 66% { transform: scale(1.04, .95); } 78% { transform: translateY(-6%) scale(.97, 1.04); } 90% { transform: scale(1.03, .97); } }
    #alive.on.mv-flap { animation: flap 2.4s ease-in-out infinite; }
    @keyframes flap { 0%, 100% { transform: scale(1, 1); } 25% { transform: scale(1.05, .97); } 50% { transform: scale(.98, 1.02) translateY(-1.5%); } }
    #alive.on.mv-swim { animation: swim 3.6s ease-in-out infinite; }
    @keyframes swim { 0%, 100% { transform: translateX(-1.4%) rotate(-1deg); } 50% { transform: translateX(1.4%) rotate(1deg); } }
    #alive.on.mv-fly { animation: fly 2.6s ease-in-out infinite; }
    @keyframes fly { 0%, 100% { transform: translateY(1.5%) rotate(1.5deg); } 50% { transform: translateY(-3%) rotate(-1.5deg); } }
    .aurB { animation: aur 11s ease-in-out infinite alternate; }
    .aurB.b2 { animation-duration: 8s; animation-delay: -3s; }
    .aurB.b3 { animation-duration: 13s; animation-delay: -6s; }
    @keyframes aur { from { transform: translateX(-9%) skewX(-6deg); } to { transform: translateX(6%) skewX(6deg); } }
    .zz { animation: zz 3.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .zz.z2 { animation-delay: -1.7s; }
    @keyframes zz { 0% { transform: translate(0, 0) scale(.6); opacity: 0; } 30% { opacity: 1; } 100% { transform: translate(30%, -90%) scale(1.1); opacity: 0; } }
    body.rm #sky, body.rm #sky * { animation: none !important; }
    body.rm #reveal.pop { animation: none; }
  `,
  html: `
    <svg id="sky" aria-hidden="true"></svg>
    <div id="count"></div>
    <div id="reveal" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;

    // ---- The figures. Each is a set of stars in its own box, joined by strokes in drawing order.
    // Every stroke starts at a star that is already lit. polys and limbs draw the glowing creature at the goal.
    const FIGS = {
      bear: { box: [170, 100], move: 'sway', dir: 1,
        v: [[12, 34], [30, 30], [70, 22], [108, 24], [128, 18], [122, 5], [160, 33], [136, 47], [114, 54], [118, 92], [78, 60], [40, 58], [34, 92]],
        strokes: [[0, 1, 2, 3, 4, 6, 7, 8], [8, 9], [8, 10, 11, 12], [11, 1], [4, 5]],
        polys: [[1, 2, 3, 4, 6, 7, 8, 10, 11]], limbs: [[[8, 9], 15], [[11, 12], 15], [[0, 1], 8], [[4, 5], 12]],
        eyes: [[137, 28]], es: .9, mouth: 'M144,35.5 Q147.5,38.5 151,34.5', cheeks: [[133, 37]] },
      fox: { box: [132, 120], move: 'bob', dir: -1,
        v: [[6, 46], [22, 11], [37, 27], [53, 8], [58, 40], [80, 62], [98, 92], [30, 57], [42, 79], [42, 113], [76, 113], [122, 98], [127, 60], [108, 40]],
        strokes: [[0, 1, 2, 3, 4, 5, 6], [0, 7, 8, 9], [6, 10, 9], [6, 11, 12, 13]],
        polys: [[0, 1, 2, 3, 4, 5, 6, 10, 9, 8, 7]], limbs: [[[6, 11, 12, 13], 19]],
        eyes: [[30, 35]], es: 1, mouth: 'M15,45 Q19,48 24,46', cheeks: [[37, 45]] },
      owl: { box: [100, 120], move: 'flap', dir: 0,
        v: [[20, 7], [50, 28], [80, 7], [15, 46], [11, 83], [38, 114], [62, 114], [89, 83], [85, 46], [50, 52]],
        strokes: [[0, 1, 2], [0, 3, 4, 5, 6, 7, 8, 2], [1, 9]],
        polys: [[0, 1, 2, 8, 7, 6, 5, 4, 3]], limbs: [],
        eyes: [[33, 39], [67, 39]], es: 1, mouth: null, cheeks: [[25, 55], [75, 55]] },
      bunny: { box: [110, 120], move: 'hop', dir: 1,
        v: [[10, 94], [18, 64], [50, 42], [43, 6], [62, 34], [81, 6], [76, 40], [99, 56], [80, 68], [70, 84], [80, 113], [26, 113]],
        strokes: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]],
        polys: [[0, 1, 2, 6, 7, 8, 9, 10, 11]], limbs: [[[2, 3, 4], 12], [[4, 5, 6], 12]],
        eyes: [[81, 48]], es: .9, mouth: 'M86,56 Q89,58.5 92,55.5', cheeks: [[81, 59]] },
      turtle: { box: [162, 96], move: 'swim', dir: 1,
        v: [[5, 62], [28, 60], [50, 29], [98, 25], [122, 56], [138, 41], [158, 54], [138, 67], [118, 90], [38, 88]],
        strokes: [[0, 1, 2, 3, 4, 5, 6, 7, 4], [4, 1], [4, 8], [1, 9]],
        polys: [[1, 2, 3, 4]], heads: [[4, 5, 6, 7]], limbs: [[[0, 1], 9], [[4, 8], 14], [[1, 9], 14]],
        eyes: [[142, 50]], es: .8, mouth: 'M144,57.5 Q146.5,60 149,57', cheeks: [] },
      dragon: { box: [170, 110], move: 'fly', dir: 1,
        v: [[6, 40], [24, 74], [50, 66], [86, 58], [114, 42], [128, 22], [164, 30], [140, 47], [118, 68], [122, 102], [84, 82], [56, 102], [70, 5], [98, 28], [124, 4]],
        strokes: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [8, 10, 11], [11, 2], [3, 12, 13, 4], [5, 14]],
        polys: [[2, 3, 4, 8, 10], [3, 12, 13, 4]], heads: [[4, 5, 6, 7, 8]], limbs: [[[0, 1, 2], 10], [[8, 9], 12], [[10, 11], 12], [[5, 14], 7]],
        eyes: [[139, 32]], es: .85, mouth: 'M145,36.5 Q148.5,39 151.5,35', cheeks: [[137, 41]] }
    };
    const KINDS = Object.keys(FIGS);

    // ---- The plan: which lines each step draws. Any goal fits any figure. ----
    function makePlan(F, N) {
      const V = F.v, E = [];
      F.strokes.forEach(st => { for (let i = 1; i < st.length; i++) E.push([st[i - 1], st[i]]); });
      const L = E.map(([a, b]) => Math.hypot(V[b][0] - V[a][0], V[b][1] - V[a][1]));
      const tot = L.reduce((a, b) => a + b, 0);
      const stars = V.map(p => ({ x: p[0], y: p[1], key: true, at: Infinity }));
      stars[F.strokes[0][0]].at = 0;
      const segs = [], steps = [[]];
      if (N >= E.length) {
        // Every line gets at least one step. Extra steps go to the longest lines, as small stars along them.
        const extra = N - E.length, raw = L.map(l => extra * l / tot), n = raw.map(r => 1 + Math.floor(r));
        let left = N - n.reduce((a, b) => a + b, 0);
        raw.map((r, j) => [r - Math.floor(r), j]).sort((a, b) => b[0] - a[0]).forEach(([, j]) => { if (left > 0) { n[j]++; left--; } });
        E.forEach(([a, b], j) => {
          let prev = a;
          for (let k = 1; k <= n[j]; k++) {
            let to = b;
            if (k < n[j]) { to = stars.length; stars.push({ x: V[a][0] + (V[b][0] - V[a][0]) * k / n[j], y: V[a][1] + (V[b][1] - V[a][1]) * k / n[j], key: false, at: Infinity }); }
            segs.push({ a: prev, b: to, step: steps.length });
            steps.push([segs.length - 1]);
            prev = to;
          }
        });
      } else {
        // Fewer steps than lines: each step draws a run of lines of about the same length.
        let j = 0, cum = 0;
        for (let s = 1; s <= N; s++) {
          const run = [], target = tot * s / N;
          do { segs.push({ a: E[j][0], b: E[j][1], step: s }); run.push(segs.length - 1); cum += L[j]; j++; }
          while (j < E.length && (E.length - j) > (N - s) && Math.abs(cum + L[j] - target) <= Math.abs(cum - target));
          if (s === N) while (j < E.length) { segs.push({ a: E[j][0], b: E[j][1], step: s }); run.push(segs.length - 1); j++; }
          steps.push(run);
        }
      }
      segs.forEach(sg => { if (stars[sg.b].at > sg.step) stars[sg.b].at = sg.step; });
      return { steps, segs, stars };
    }

    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('sky'), countEl = $('count'), revealEl = $('reveal');
    const n1 = v => Math.round(v * 10) / 10;
    let fig = 'bear', seed = 1, rnd = C.rng(1), naming = false;
    let G = {}, P = null, E = {}, revealed = false, labelOn = false, anim = null;

    // ---- Geometry ----
    const cssNum = (name, d) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || d;
    function fitFig(ax0, ay0, ax1, ay1, F) {
      let pad = Math.min(ax1 - ax0, ay1 - ay0) * .05, r = null;
      for (let i = 0; i < 3; i++) {
        const aw = Math.max(10, ax1 - ax0 - pad * 2), ah = Math.max(10, ay1 - ay0 - pad * 2);
        const k = Math.min(aw / F.box[0], ah / F.box[1]), u = Math.min(F.box[0], F.box[1]) * k;
        const R = clamp(u * .036, 4.2, 24), lw = clamp(u * .017, 2.4, 12);
        r = { k, u, R, lw, fw: F.box[0] * k, fh: F.box[1] * k, x0: (ax0 + ax1) / 2 - F.box[0] * k / 2, y0: ay0 + pad + (ah - F.box[1] * k) * .45 };
        pad = Math.max(R * 2.2, lw * 2.4) + 2;
      }
      return r;
    }
    function layout(w, hh) {
      const F = FIGS[fig];
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      const rowH = Math.round(Math.max(clamp(hh * .13, 22, 92), btn + 2));
      const bumpH = Math.round(clamp(rowH * .48, 6, 44));
      win.style.setProperty('--btn-bottom', Math.max(0, (rowH - btn) / 2) + 'px');
      const skyB = hh - rowH - bumpH * .5;
      const mr = clamp(Math.min(w, hh) * .055, 9, 44), moonNeed = mr * 3.1 + 10;
      // The figure takes the biggest box it can. The moon sits top left if it costs the figure little.
      const bp = fitFig(0, 0, w, skyB, F), bm = [fitFig(0, moonNeed, w, skyB, F), fitFig(moonNeed, 0, w, skyB, F)].sort((p, q) => q.k - p.k)[0];
      const moon = mr >= 12 && bm.k >= bp.k * .88;
      G = { w, h: hh, btn, gap, rowH, bumpH, skyB, mr, moon, f: moon ? bm : bp };
      build();
      drawStatic();
    }

    // ---- Drawing ----
    function smooth(pts, closed, t = .17) {
      const n = pts.length, P2 = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
      let d = `M${n1(pts[0][0])},${n1(pts[0][1])}`;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const p0 = P2(i - 1), p1 = P2(i), p2 = P2(i + 1), p3 = P2(i + 2);
        d += ` C${n1(p1[0] + (p2[0] - p0[0]) * t)},${n1(p1[1] + (p2[1] - p0[1]) * t)} ${n1(p2[0] - (p3[0] - p1[0]) * t)},${n1(p2[1] - (p3[1] - p1[1]) * t)} ${n1(p2[0])},${n1(p2[1])}`;
      }
      return d + (closed ? 'Z' : '');
    }
    const sparkle = s => `M0,${n1(-s)} Q${n1(s * .17)},${n1(-s * .17)} ${n1(s)},0 Q${n1(s * .17)},${n1(s * .17)} 0,${n1(s)} Q${n1(-s * .17)},${n1(s * .17)} ${n1(-s)},0 Q${n1(-s * .17)},${n1(-s * .17)} 0,${n1(-s)}Z`;

    function field() {
      const w = G.w, top = G.h - G.rowH, r = C.rng(seed * 31 + 5), sc = clamp(Math.min(w, G.h) / 420, .7, 2.2);
      const n = Math.round(clamp(w * G.h / 3600, 18, 240));
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = Math.pow(r(), 1.25) * (top - G.bumpH * .3), rr = (.45 + r() * r() * 1.3) * sc, tw = r() < .3;
        o += `<circle${tw ? ` class="tw" style="animation-delay:${(-r() * 3.2).toFixed(2)}s"` : ''} cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="var(--field)" opacity="${(.35 + r() * .55).toFixed(2)}"/>`;
      }
      return o;
    }
    function hills() {
      const w = G.w, hh = G.h, top = hh - G.rowH, bh = G.bumpH, r = C.rng(seed * 7 + 3);
      const n = Math.max(3, Math.round(w / 150));
      const back = [], front = [];
      for (let i = -1; i <= n + 1; i++) back.push([w * i / n, top - bh * (.4 + .6 * r())]);
      for (let i = -1; i <= n + 1; i++) front.push([w * (i + .5) / n, top + bh * (.12 - .22 * r())]);
      const shape = pts => smooth(pts, false) + ` L${n1(w + 60)},${hh + 2} L-60,${hh + 2}Z`;
      let pines = '';
      for (let i = 1; i < n; i++) {
        if (r() < .35) continue;
        const x = back[i + 1][0] + (r() - .5) * w / n * .4, y = back[i + 1][1] + bh * .22, ph = bh * (.55 + r() * .4), pw = ph * .42;
        pines += `<path d="M${n1(x)},${n1(y - ph)} L${n1(x + pw)},${n1(y)} L${n1(x - pw)},${n1(y)}Z M${n1(x)},${n1(y - ph * .55)} L${n1(x + pw * 1.25)},${n1(y + ph * .25)} L${n1(x - pw * 1.25)},${n1(y + ph * .25)}Z" fill="var(--pine)"/>`;
      }
      return `<path d="${shape(back)}" fill="var(--hill-back)"/>${pines}<path d="${shape(front)}" fill="var(--hill)"/>`;
    }
    function moonSvg() {
      if (!G.moon) return '';
      const mr = G.mr, cx = 6 + mr * 1.45, cy = 6 + mr * 1.9, e = mr * .13, face = mr >= 16;
      const zz = (x, y, s, cls) => `<path class="zz ${cls}" d="M${n1(x)},${n1(y)} h${n1(s)} l${n1(-s)},${n1(s)} h${n1(s)}" fill="none" stroke="var(--moon)" stroke-width="${n1(Math.max(1.4, s * .22))}" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<g id="moon" transform="translate(${n1(cx)} ${n1(cy)})">
        <circle r="${n1(mr * 1.9)}" fill="url(#moonG)"/>
        <g id="moonBody" transform="rotate(-18)"><path d="M0,${n1(-mr)} A${n1(mr)},${n1(mr)} 0 0,0 0,${n1(mr)} A${n1(mr * .52)},${n1(mr)} 0 0,1 0,${n1(-mr)}Z" fill="var(--moon)"/>
        ${face ? `<g id="moonAsleep"><path d="M${n1(-mr * .86)},${n1(-mr * .16)} q${n1(e)},${n1(e * .9)} ${n1(e * 2)},0" fill="none" stroke="var(--moon-ink)" stroke-width="${n1(Math.max(1.2, mr * .055))}" stroke-linecap="round"/>
          <path d="M${n1(-mr * .84)},${n1(mr * .3)} q${n1(e * .8)},${n1(e * .5)} ${n1(e * 1.6)},0" fill="none" stroke="var(--moon-ink)" stroke-width="${n1(Math.max(1.2, mr * .05))}" stroke-linecap="round"/></g>
          <g id="moonAwake" style="display:none"><circle cx="${n1(-mr * .76)}" cy="${n1(-mr * .2)}" r="${n1(e * .85)}" fill="var(--moon-ink)"/><circle cx="${n1(-mr * .72)}" cy="${n1(-mr * .25)}" r="${n1(e * .3)}" fill="#fff"/>
          <path d="M${n1(-mr * .9)},${n1(mr * .22)} q${n1(e * 1.2)},${n1(e * 1.5)} ${n1(e * 2.4)},${n1(-e * .2)}" fill="none" stroke="var(--moon-ink)" stroke-width="${n1(Math.max(1.2, mr * .06))}" stroke-linecap="round"/>
          <ellipse cx="${n1(-mr * .6)}" cy="${n1(mr * .1)}" rx="${n1(e * .9)}" ry="${n1(e * .55)}" fill="#ff9fb4" opacity=".6"/></g>` : ''}</g>
        ${face ? `<g id="moonZ">${zz(mr * .35, -mr * 1.05, mr * .32, '')}${zz(mr * .8, -mr * 1.5, mr * .24, 'z2')}</g>` : ''}
      </g>`;
    }
    function aurora() {
      const w = G.w, top = G.skyB, bands = [[.08, .2, 'var(--aur-1)', 'b1'], [.2, .16, 'var(--aur-2)', 'b2'], [.02, .14, 'var(--aur-1)', 'b3']];
      return bands.map(([y, hk, col, cls], i) => {
        const y0 = top * y, bh = top * hk, A = bh * .35, lam = w * (.5 + i * .17), x0 = -w * .3, x1 = w * 1.3, pts1 = [], pts2 = [];
        for (let x = x0; x <= x1 + 1; x += (x1 - x0) / 16) {
          pts1.push([x, y0 + A * Math.sin(x / lam * Math.PI * 2 + i)]);
          pts2.push([x, y0 + bh + A * 1.3 * Math.sin(x / lam * Math.PI * 2 + i + .8)]);
        }
        return `<path class="aurB ${cls}" d="${smooth(pts1, false)} L${smooth(pts2.reverse(), false).slice(1)}Z" fill="url(#aurG${i % 2})"/>`;
      }).join('');
    }
    function build() {
      const F = FIGS[fig], g = G, f = g.f, w = g.w, hh = g.h;
      P = makePlan(F, S.goal);
      const X = x => f.x0 + x * f.k, Y = y => f.y0 + y * f.k, XY = p => [X(p[0]), Y(p[1])];
      P.stars.forEach(st => { st.px = X(st.x); st.py = Y(st.y); });
      P.stepSegs = P.steps;
      const R = f.R, lw = f.lw, fr = Math.max(2.6, R * .6), hr = Math.max(1.5, R * .24);
      const cx = f.x0 + f.fw / 2, cy = f.y0 + f.fh / 2;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      // The glowing creature: the body shapes, smoothed, plus fat strokes for legs, ears, and tails.
      let neb = '';
      const shapes = (F.polys || []).concat(F.heads || []);
      shapes.forEach(p => { neb += `<path d="${smooth(p.map(i => XY(F.v[i])), true)}" fill="url(#neb)" stroke="url(#neb)" stroke-width="${n1(lw * 3.2)}" stroke-linejoin="round"/>`; });
      (F.limbs || []).forEach(([p, wd]) => { const pts = p.map(i => XY(F.v[i])); neb += `<path d="${pts.length > 2 ? smooth(pts, false) : `M${n1(pts[0][0])},${n1(pts[0][1])} L${n1(pts[1][0])},${n1(pts[1][1])}`}" fill="none" stroke="url(#neb)" stroke-width="${n1(wd * f.k)}" stroke-linecap="round" stroke-linejoin="round"/>`; });
      const dr = C.rng(seed * 13 + 1);
      let dust = '';
      P.segs.forEach(sg => { const a = P.stars[sg.a], b = P.stars[sg.b]; for (let i = 0; i < 2; i++) { const k = dr(), nx = (dr() - .5) * lw * 4; dust += `<circle cx="${n1(a.px + (b.px - a.px) * k + nx)}" cy="${n1(a.py + (b.py - a.py) * k - nx)}" r="${n1(Math.max(.8, lw * (.15 + dr() * .2)))}" fill="#fff" opacity="${(.4 + dr() * .5).toFixed(2)}"/>`; } });
      // Lines: a soft glow, a dark edge, and a bright core. One path of each for every segment.
      const segPath = (sg, cls) => { const a = P.stars[sg.a], b = P.stars[sg.b]; return `<path class="${cls}" pathLength="1" stroke-dasharray="1 1" d="M${n1(a.px)},${n1(a.py)} L${n1(b.px)},${n1(b.py)}"/>`; };
      const lines = cls => P.segs.map(sg => segPath(sg, cls)).join('');
      const stars = P.stars.map((st, i) => {
        const lit = st.key
          ? `<circle r="${n1(R * 2.2)}" fill="url(#haloG)"/><path class="core" d="${sparkle(R * 1.45)}" fill="var(--star)" stroke="var(--star-edge)" stroke-width="${n1(Math.max(1, R * .1))}" stroke-linejoin="round"/><circle r="${n1(R * .42)}" fill="#fff"/>`
          : `<circle r="${n1(fr * 1.9)}" fill="url(#haloG)"/><circle class="core" r="${n1(fr * .72)}" fill="var(--star)" stroke="var(--star-edge)" stroke-width="${n1(Math.max(.8, fr * .14))}"/>`;
        return `<g class="st" data-i="${i}" transform="translate(${n1(st.px)} ${n1(st.py)})"><circle class="hg" r="${n1(hr)}" fill="var(--hint)" opacity=".85"/><g class="lg"><g class="pop">${lit}</g></g></g>`;
      }).join('');
      const re = clamp(f.u * .05 * (F.es || 1), 3.2, 30);
      const eyes = F.eyes.map(p => {
        const [ex, ey] = XY(p), dx = F.dir * re * .22;
        return `<g transform="translate(${n1(ex)} ${n1(ey)})"><circle class="eh" r="${n1(hr)}" fill="var(--hint)" opacity=".85"/>
          <g class="eo" style="display:none"><g class="opened"><g class="blink"><ellipse rx="${n1(re)}" ry="${n1(re * 1.15)}" fill="#fff" stroke="var(--eye-edge)" stroke-width="${n1(Math.max(1, re * .14))}"/>
          <circle cx="${n1(dx)}" cy="${n1(re * .12)}" r="${n1(re * .62)}" fill="#1b1838"/><circle cx="${n1(dx + re * .24)}" cy="${n1(-re * .14)}" r="${n1(re * .24)}" fill="#fff"/></g></g></g></g>`;
      }).join('');
      const mapPath = d => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (m, x, y) => `${n1(X(+x))},${n1(Y(+y))}`);
      const face = (F.mouth ? `<path d="${mapPath(F.mouth)}" fill="none" stroke="var(--face)" stroke-width="${n1(Math.max(1.4, re * .3))}" stroke-linecap="round"/>` : '') +
        F.cheeks.map(p => `<ellipse cx="${n1(X(p[0]))}" cy="${n1(Y(p[1]))}" rx="${n1(re * .85)}" ry="${n1(re * .5)}" fill="#ff8fb3" opacity=".6"/>`).join('');
      svg.innerHTML = `<defs>
          <radialGradient id="haloG"><stop offset="0" style="stop-color:var(--halo)" stop-opacity=".75"/><stop offset=".45" style="stop-color:var(--halo)" stop-opacity=".22"/><stop offset="1" style="stop-color:var(--halo)" stop-opacity="0"/></radialGradient>
          <radialGradient id="moonG"><stop offset="0" style="stop-color:var(--moon-glow)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--moon-glow)" stop-opacity="0"/></radialGradient>
          <radialGradient id="neb" gradientUnits="userSpaceOnUse" cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(Math.max(f.fw, f.fh) * .62)}"><stop offset="0" style="stop-color:var(--neb-1)"/><stop offset=".65" style="stop-color:var(--neb-2)"/><stop offset="1" style="stop-color:var(--neb-2)" stop-opacity=".7"/></radialGradient>
          <linearGradient id="aurG0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--aur-1)" stop-opacity="0"/><stop offset=".55" style="stop-color:var(--aur-1)" stop-opacity=".42"/><stop offset="1" style="stop-color:var(--aur-1)" stop-opacity="0"/></linearGradient>
          <linearGradient id="aurG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--aur-2)" stop-opacity="0"/><stop offset=".5" style="stop-color:var(--aur-2)" stop-opacity=".36"/><stop offset="1" style="stop-color:var(--aur-2)" stop-opacity="0"/></linearGradient>
          <linearGradient id="metG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n1(Math.max(1, lw * .7))}"/></filter>
        </defs>
        <g id="field">${field()}</g>
        <g id="aurora" style="display:none">${aurora()}</g>
        ${moonSvg()}
        <g id="hills">${hills()}</g>
        <g id="figWrap"><g id="alive" class="mv-${F.move}">
          <g id="glow" style="opacity:var(--neb-op)"><g id="glowIn" opacity="0"><g filter="url(#soft)">${neb}</g>${dust}</g></g>
          <g id="lgl" fill="none" stroke="var(--line-glow)" stroke-width="${n1(lw * 3.6)}" stroke-linecap="round" style="opacity:var(--glow-op)">${lines('l')}</g>
          <g id="lse" fill="none" stroke="var(--line-edge)" stroke-width="${n1(lw * 1.9)}" stroke-linecap="round" style="opacity:var(--edge-op)">${lines('l')}</g>
          <g id="lco" fill="none" stroke="var(--line)" stroke-width="${n1(lw)}" stroke-linecap="round">${lines('l')}</g>
          <g id="stars">${stars}</g>
          <g id="face" style="display:none">${face}</g>
          <g id="eyes">${eyes}</g>
          <g id="target" style="display:none"><circle r="${n1(R * 1.75)}" fill="none" stroke="var(--target)" stroke-width="${n1(Math.max(1.6, lw * .5))}"/><circle class="pulse" r="${n1(R * 1.75)}" fill="none" stroke="var(--target)" stroke-width="${n1(Math.max(1.4, lw * .4))}"/><circle class="tdot" r="${n1(hr * 1.3)}" fill="var(--hint)"/></g>
          <g id="spark" style="display:none"><circle r="${n1(lw * 2.6)}" fill="url(#haloG)"/><circle r="${n1(lw * .9)}" fill="#fff"/></g>
        </g></g>
        <g id="meteors"></g>`;
      E = {};
      ['field', 'aurora', 'moon', 'figWrap', 'alive', 'glowIn', 'stars', 'face', 'eyes', 'target', 'spark', 'meteors', 'moonAsleep', 'moonAwake', 'moonZ'].forEach(id => E[id] = svg.querySelector('#' + id));
      const groups = ['lgl', 'lse', 'lco'].map(id => [...svg.querySelectorAll(`#${id} path`)]);
      E.segEls = P.segs.map((sg, j) => groups.map(gr => gr[j]));
      E.starEls = [...E.stars.querySelectorAll('.st')].map(el => ({ g: el, hg: el.querySelector('.hg'), lg: el.querySelector('.lg'), pop: el.querySelector('.pop') }));
    }

    // ---- The window at a count ----
    const N = () => P.steps.length - 1;
    // The ring marks the newest star the next step lights, or where its last line ends if it lights none.
    function nextTarget(c) {
      const run = P.steps[c + 1];
      for (let k = run.length - 1; k >= 0; k--) { const b = P.segs[run[k]].b; if (P.stars[b].at === c + 1) return b; }
      return P.segs[run.at(-1)].b;
    }
    function setSeg(j, e) { E.segEls[j].forEach(el => { el.style.display = e > 0 ? '' : 'none'; el.setAttribute('stroke-dashoffset', String(+(1 - e).toFixed(4))); }); }
    function setStar(i, st) {
      const el = E.starEls[i];
      el.g.style.display = st === 'off' ? 'none' : '';
      el.hg.style.display = st === 'hint' ? '' : 'none';
      el.lg.style.display = st === 'lit' ? '' : 'none';
      el.g.classList.toggle('lit', st === 'lit');
    }
    function setTarget(i, c = S.count) {
      if (i < 0) { E.target.style.display = 'none'; return; }
      const st = P.stars[i];
      E.target.style.display = '';
      E.target.setAttribute('transform', `translate(${n1(st.px)} ${n1(st.py)})`);
      E.target.querySelector('.tdot').style.display = st.at <= c ? 'none' : '';
    }
    const cancelAll = el => el && el.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
    function setReveal(on) {
      revealed = on;
      [E.glowIn, E.eyes, E.face, E.aurora, E.moon].forEach(cancelAll);
      E.glowIn.setAttribute('opacity', on ? '1' : '0');
      E.face.style.display = on ? '' : 'none';
      E.eyes.querySelectorAll('.eh').forEach(el => el.style.display = on ? 'none' : '');
      E.eyes.querySelectorAll('.eo').forEach(el => el.style.display = on ? '' : 'none');
      E.alive.classList.toggle('on', on);
      E.aurora.style.display = on ? '' : 'none';
      if (!on) E.meteors.replaceChildren();
      if (E.moonAsleep) { E.moonAsleep.style.display = on ? 'none' : ''; E.moonAwake.style.display = on ? '' : 'none'; E.moonZ.style.display = on ? 'none' : ''; }
    }
    function stopAnim() { if (anim) { anim.cancel(); anim = null; } }
    function drawStatic(c = S.count, opts = {}) {
      stopAnim();
      const n = N();
      P.segs.forEach((sg, j) => setSeg(j, sg.step <= c ? 1 : 0));
      P.stars.forEach((st, i) => setStar(i, st.at <= c ? 'lit' : st.key ? 'hint' : 'off'));
      setTarget(c < n ? nextTarget(c) : -1, c);
      E.spark.style.display = 'none';
      const goal = c === n && n > 0 && !opts.noReveal;
      setReveal(goal);
      labelOn = goal;
      syncRow(c);
      if (goal) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    function syncRow(c = S.count) {
      const g = G, side = g.gap + g.btn + 8, top = g.h - g.rowH;
      Object.assign(countEl.style, { left: side + 'px', width: Math.max(20, g.w - side * 2) + 'px', top: top + 'px', height: g.rowH + 'px' });
      countEl.hidden = labelOn;
      if (!labelOn) { countEl.textContent = t('of', { n: c, goal: S.goal }); C.fit(countEl, g.rowH * .62, 9); }
      revealEl.hidden = !labelOn;
      if (labelOn) {
        const aw = C.againWidth(), sym = Math.max(g.btn, aw) + g.gap + 8;
        let L = sym, Rr = g.w - sym;
        // Tight rows give the name every spare pixel, so it stays readable beside the buttons.
        if (Rr - L < 120) { L = g.gap + g.btn + 3; Rr = g.w - (aw + g.gap + 3); }
        Object.assign(revealEl.style, { left: L + 'px', width: Math.max(20, Rr - L) + 'px', top: top + 'px', height: g.rowH + 'px' });
        // First what it is. Then the reward, unless it's too long for the row: the shell's banner has it then.
        const say = words => { revealEl.textContent = words; return C.fit(revealEl, g.rowH * .66, 9); };
        const small = !naming && say(C.reward()) < 11;
        C.banner(small);
        if ((naming || small) && say(t('constellation.say.' + fig)) < 11) revealEl.hidden = true;
      }
    }

    // ---- Sounds: one note for each star, climbing as the class gets closer ----
    const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
    const noteOf = c => PENTA[Math.round(clamp(c / Math.max(1, S.goal), 0, 1) * (PENTA.length - 1))];
    const ting = (f, at = 0, vol = .06) => C.snd.bell(f, { at, vol, dur: 1.3 });
    const whoosh = d => C.snd.noise({ type: 'bandpass', freq: 900, freq2: 2600, q: 1.1, dur: d, vol: .022, attack: .05 });
    const backSnd = () => C.snd.tone({ f: 700, f2: 420, dur: .22, vol: .045 });
    function chord() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => C.snd.bell(f, { at: i * .06, vol: .045, dur: 2.6 }));
      C.snd.noise({ type: 'highpass', freq: 5200, dur: 1.6, vol: .018, attack: .5 });
    }

    // ---- Motion ----
    function placeSpark(x, y) { E.spark.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`); }
    function ignite(i, c) {
      setStar(i, 'lit');
      ting(noteOf(c));
      if (S.rm) return;
      const el = E.starEls[i], st = P.stars[i];
      el.pop.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.55)', offset: .45 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
      const b = svgEl('circle', { class: 'burst', cx: n1(st.px), cy: n1(st.py), r: n1(G.f.R * 1.3), fill: 'none', stroke: 'var(--halo)', 'stroke-width': n1(Math.max(1.5, G.f.lw * .5)) });
      E.alive.appendChild(b);
      b.animate([{ transform: 'scale(1)', opacity: .95 }, { transform: 'scale(3.2)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => b.remove();
    }
    async function forward(c) {
      const g = C.gen(), run = P.steps[c], per = clamp(600 / run.length, 150, 600), tgt = nextTarget(c - 1);
      drawStatic(c - 1, { noReveal: true });
      syncRow(c);
      C.busy(S.rm ? 60 : per * run.length + 160);
      if (!S.rm) { E.spark.style.display = ''; whoosh(per * run.length / 1000); }
      for (let k = 0; k < run.length; k++) {
        const j = run[k], sg = P.segs[j], a = P.stars[sg.a], b = P.stars[sg.b];
        if (sg.b === tgt || k === run.length - 1) setTarget(-1);
        if (!S.rm) {
          placeSpark(a.px, a.py);
          anim = C.tween(per, e => { setSeg(j, e); placeSpark(a.px + (b.px - a.px) * e, a.py + (b.py - a.py) * e); }, run.length > 1 ? C.ease.lin : C.ease.inOut);
          const ok = await anim; anim = null;
          if (!ok || g !== C.gen()) return;
        } else setSeg(j, 1);
        if (P.stars[sg.b].at === c || k === run.length - 1) ignite(sg.b, c);
      }
      E.spark.style.display = 'none';
      if (c === N()) finale(); else drawStatic(c);
    }
    async function backward(c) {
      const g = C.gen(), run = P.steps[c + 1].slice().reverse(), per = clamp(380 / run.length, 110, 380);
      drawStatic(c + 1, { noReveal: true });
      labelOn = false; syncRow(c);
      setTarget(-1);
      P.stars.forEach((st, i) => { if (st.at === c + 1) setStar(i, st.key ? 'hint' : 'off'); });
      backSnd();
      C.busy(S.rm ? 60 : per * run.length + 120);
      if (!S.rm) {
        for (const j of run) {
          const sg = P.segs[j], a = P.stars[sg.a], b = P.stars[sg.b];
          E.spark.style.display = '';
          anim = C.tween(per, e => { setSeg(j, 1 - e); placeSpark(b.px + (a.px - b.px) * e, b.py + (a.py - b.py) * e); }, C.ease.inOut);
          const ok = await anim; anim = null;
          if (!ok || g !== C.gen()) return;
        }
      }
      drawStatic(c);
    }
    function meteor(delay) {
      const w = G.w, sky = G.skyB, f = G.f, L = clamp(Math.min(w, sky) * .22, 26, 260), th = Math.max(2, f.lw * .9);
      const x0 = w * (.08 + rnd() * .62), y0 = sky * (.04 + rnd() * .28), deg = 18 + rnd() * 24, dist = Math.min(w, sky) * (.4 + rnd() * .3);
      const m = svgEl('g', {});
      m.innerHTML = `<polygon points="${n1(-L)},0 0,${n1(-th / 2)} 0,${n1(th / 2)}" fill="url(#metG)"/><circle r="${n1(th * .8)}" fill="#fff"/>`;
      E.meteors.appendChild(m);
      const tf = d => `translate(${n1(x0)}px, ${n1(y0)}px) rotate(${n1(deg)}deg) translateX(${n1(d)}px)`;
      m.style.opacity = '0';
      m.animate([{ transform: tf(0), opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .7 }, { transform: tf(dist), opacity: 0 }],
        { duration: 950, delay, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = () => m.remove();
      C.snd.tone({ f: 2400, f2: 1300, dur: .5, vol: .015, at: delay / 1000 });
    }
    async function finale() {
      const g = C.gen(), n = N();
      C.busy(5400);
      if (S.rm) { drawStatic(n); chord(); C.showAgain(0); return; }
      drawStatic(n, { noReveal: true });
      setTarget(-1);
      // The stars play their tune again, in the order the class lit them.
      const order = P.stars.map((st, i) => [st.at, i]).filter(x => x[0] <= n).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
      const dt = clamp(1150 / order.length, 45, 120);
      const playEvery = order.length <= 16 ? 1 : Math.ceil(order.length / 16);
      order.forEach((i, k) => {
        E.starEls[i].pop.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.75)', offset: .4 }, { transform: 'scale(1)' }], { duration: 480, delay: k * dt, easing: 'ease-out' });
        if (k % playEvery === 0) ting(noteOf(Math.max(1, P.stars[i].at)), k * dt / 1000, .045);
      });
      ['#lco'].forEach(sel => svg.querySelector(sel).animate([{ stroke: 'var(--line)' }, { stroke: '#ffffff', offset: .5 }, { stroke: 'var(--line)' }], { duration: order.length * dt + 400 }));
      await sleep(order.length * dt + 250);
      if (g !== C.gen()) return;
      // The figure glows in, opens its eyes, and the sky celebrates.
      setReveal(true);
      E.glowIn.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
      E.glowIn.style.transformBox = 'fill-box'; E.glowIn.style.transformOrigin = 'center';
      E.eyes.querySelectorAll('.opened').forEach(el => el.animate([{ transform: 'scaleY(.05)' }, { transform: 'scaleY(.05)', offset: .5 }, { transform: 'scaleY(1.15)', offset: .8 }, { transform: 'scaleY(1)' }], { duration: 900, easing: 'ease-out' }));
      E.face.animate([{ opacity: 0 }, { opacity: 0, offset: .5 }, { opacity: 1 }], { duration: 900 });
      E.aurora.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, easing: 'ease-in-out' });
      chord();
      await sleep(700);
      if (g !== C.gen()) return;
      labelOn = naming = true;
      syncRow();
      revealEl.classList.remove('pop'); void revealEl.offsetWidth; revealEl.classList.add('pop');
      [0, 380, 900, 1500].forEach(d => meteor(d));
      await sleep(1800);
      if (g !== C.gen()) return;
      naming = false; syncRow();
      revealEl.classList.remove('pop'); void revealEl.offsetWidth; revealEl.classList.add('pop');
      C.showAgain(400);
    }
    async function newSky() {
      // The sky turns: the old figure wheels away and the new one rises in.
      const old = E.figWrap.cloneNode(true);
      old.removeAttribute('id'); old.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      layout(G.w, G.h);
      if (S.rm) return;
      C.busy(1100);
      const pivot = `${n1(G.w / 2)}px ${n1(G.h * 1.7)}px`;
      E.figWrap.parentNode.insertBefore(old, E.figWrap.nextSibling);
      [old, E.figWrap].forEach(el => { el.style.transformBox = 'view-box'; el.style.transformOrigin = pivot; });
      old.animate([{ transform: 'rotate(0deg)', opacity: 1 }, { transform: 'rotate(-38deg)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.5,0,.7,1)' }).onfinish = () => old.remove();
      E.figWrap.animate([{ transform: 'rotate(38deg)', opacity: 0 }, { transform: 'rotate(0deg)', opacity: 1 }], { duration: 1050, easing: 'cubic-bezier(.2,.6,.3,1)' });
      C.snd.noise({ type: 'lowpass', freq: 500, freq2: 1400, dur: .9, vol: .03, attack: .2 });
      ting(783.99, .7, .04);
    }

    return {
      round() { fig = C.pick('fig', KINDS); seed = C.seed() % 1e6; rnd = C.rng(seed); },
      layout,
      render(o) {
        revealEl.classList.remove('pop'); naming = false;
        if (o.reason === 'again') { newSky(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0) forward(o.to); else backward(o.to);
      },
      bump(dir) {
        if (dir > 0 && revealed && !S.rm) {
          meteor(0);
          E.figWrap.style.transformBox = 'fill-box'; E.figWrap.style.transformOrigin = 'center';
          E.figWrap.animate([{ transform: 'none' }, { transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
          ting(1567.98, 0, .04); ting(2093, .1, .035);
        }
      },
      motion() { drawStatic(); },
      state() {
        const drawn = E.segEls ? E.segEls.filter(els => els[2].style.display !== 'none' && +els[2].getAttribute('stroke-dashoffset') === 0).length : 0;
        const keys = P.stars.filter(s => s.key), lit = E.starEls.filter(el => el.g.classList.contains('lit')).length;
        // ringOk: the ring is on a star the next step lights, when it lights any, and gone at the goal.
        const c = S.count, run = c < N() ? P.steps[c + 1] : [], lightsNew = run.some(j => P.stars[P.segs[j].b].at === c + 1);
        const ti = E.target.style.display === 'none' ? -1 : P.stars.findIndex(s => E.target.getAttribute('transform') === `translate(${n1(s.px)} ${n1(s.py)})`);
        const ringOk = c >= N() ? ti === -1 : ti >= 0 && (!lightsNew || P.stars[ti].at === c + 1);
        return { ringOk, fig, revealed, label: labelOn, steps: N(), segs: P.segs.length, drawn, stars: P.stars.length, lit, keys: keys.length,
          litKeys: keys.filter((s, i) => E.starEls[P.stars.indexOf(s)].g.classList.contains('lit')).length,
          lw: G.f.lw, R: G.f.R, moon: G.moon, perStep: P.steps.map(r => r.length), eyesOpen: [...E.eyes.querySelectorAll('.eo')].every(el => el.style.display !== 'none') };
      }
    };
  }
});
